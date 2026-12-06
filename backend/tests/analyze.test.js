import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { GeminiServiceError } from '../src/services/geminiService.js';
import { analyzeContent, RISK_LEVELS } from '../src/services/riskEngine.js';
import { ensureUserAndClaimTrial } from '../src/services/walletService.js';
import { createMockFirestore } from './helpers/mockFirestore.js';

const startTestServer = (app) =>
  new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => resolve(server));
  });

const allowVerifiedUser = (uid = 'user-1', emailVerified = true) => (req, _res, next) => {
  req.user = {
    uid,
    email: `${uid}@example.com`,
    emailVerified,
    displayName: 'Test User',
  };
  next();
};

const passThroughVerified = (req, res, next) => {
  if (!req.user?.emailVerified) {
    return res.status(403).json({
      success: false,
      error: { code: 'EMAIL_VERIFICATION_REQUIRED', message: 'Verify email first.' },
    });
  }
  return next();
};

const mockHealthyGemini = async ({ type }) => ({
  model: 'gemini-2.5-flash',
  usageMetadata: {
    promptTokenCount: 800,
    candidatesTokenCount: 400,
    thoughtsTokenCount: 0,
  },
  analysis: {
    summary: `Mocked ${type} analysis detected suspicious urgency and OTP request.`,
    detectedScamType: 'OTP Scam',
    riskIndicators: [
      {
        description: 'Requests one-time password',
        evidence: 'share your OTP',
        reason: 'Legitimate banks never ask for OTPs.',
      },
    ],
    suspiciousPhrases: ['share your OTP', 'account suspended'],
    explanation: 'The submitted text combines urgency with an OTP request.',
    recommendedActions: ['Do not share your OTP with anyone.'],
    confidence: 'HIGH',
    evidenceLimitations: 'Text-only analysis cannot verify sender identity.',
  },
});

test('Protected analyze endpoint rejects unauthenticated requests with 401', async () => {
  const app = createApp();
  const server = await startTestServer(app);
  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/api/analyze/message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: 'Valid length test message for auth check.' }),
    });
    assert.equal(res.status, 401);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('POST /api/analyze/message rejects unverified email with 403', async () => {
  const app = createApp({
    analyzeDeps: {
      requireAuth: allowVerifiedUser('unverified-1', false),
      requireVerifiedEmail: passThroughVerified,
    },
  });
  const server = await startTestServer(app);
  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/api/analyze/message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: 'Valid length test message for email check.' }),
    });
    assert.equal(res.status, 403);
    const body = await res.json();
    assert.equal(body.error.code, 'EMAIL_VERIFICATION_REQUIRED');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('POST /api/analyze/message deducts credits atomically and prevents duplicate scan charging', async () => {
  const db = createMockFirestore();
  await ensureUserAndClaimTrial(
    { uid: 'u1', email: 'u1@example.com', emailVerified: true },
    { db }
  );

  const app = createApp({
    analyzeDeps: {
      requireAuth: allowVerifiedUser('u1', true),
      requireVerifiedEmail: passThroughVerified,
      walletDeps: { db },
      analyzeContent: (payload) =>
        analyzeContent(payload, { geminiAnalyzer: mockHealthyGemini }),
    },
  });
  const server = await startTestServer(app);

  try {
    const { port } = server.address();
    const res1 = await fetch(`http://127.0.0.1:${port}/api/analyze/message`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Idempotency-Key': 'idem-scan-1',
      },
      body: JSON.stringify({
        content:
          'Urgent: Your bank account is suspended. Share your OTP immediately.',
      }),
    });
    const body1 = await res1.json();

    assert.equal(res1.status, 200);
    assert.equal(body1.success, true);
    assert.equal(body1.data.analysisStatus, 'COMPLETE');
    assert.ok([RISK_LEVELS.HIGH, RISK_LEVELS.CRITICAL].includes(body1.data.riskLevel));
    assert.equal(body1.data.billing.creditsCharged, 1);
    assert.equal(body1.data.billing.balanceAfter, 9);

    // Duplicate retry with same idempotency key must NOT charge again
    const res2 = await fetch(`http://127.0.0.1:${port}/api/analyze/message`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Idempotency-Key': 'idem-scan-1',
      },
      body: JSON.stringify({
        content:
          'Urgent: Your bank account is suspended. Share your OTP immediately.',
      }),
    });
    const body2 = await res2.json();
    assert.equal(res2.status, 200);
    assert.equal(body2.idempotentReplay, true);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('POST /api/analyze/message refunds reserved credits when Gemini fails or returns INCONCLUSIVE', async () => {
  const db = createMockFirestore();
  await ensureUserAndClaimTrial(
    { uid: 'u2', email: 'u2@example.com', emailVerified: true },
    { db }
  );

  const app = createApp({
    analyzeDeps: {
      requireAuth: allowVerifiedUser('u2', true),
      requireVerifiedEmail: passThroughVerified,
      walletDeps: { db },
      analyzeContent: (payload) =>
        analyzeContent(payload, {
          geminiAnalyzer: async () => {
            throw new GeminiServiceError('GEMINI_TIMEOUT', 'Timed out', 504);
          },
        }),
    },
  });
  const server = await startTestServer(app);

  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/api/analyze/message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: 'Urgent: Your bank account is suspended. Share your OTP.',
      }),
    });
    const body = await res.json();

    assert.equal(res.status, 200);
    assert.equal(body.data.analysisStatus, 'INCONCLUSIVE');
    assert.equal(body.data.billing.creditsCharged, 0);
    assert.equal(body.data.billing.refundedCredits, 1);
    assert.equal(body.data.billing.balanceAfter, 10);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('POST /api/analyze/email succeeds and rejects invalid/oversized inputs with 400', async () => {
  const db = createMockFirestore();
  await ensureUserAndClaimTrial(
    { uid: 'u3', email: 'u3@example.com', emailVerified: true },
    { db }
  );

  const app = createApp({
    analyzeDeps: {
      requireAuth: allowVerifiedUser('u3', true),
      requireVerifiedEmail: passThroughVerified,
      walletDeps: { db },
      analyzeContent: (payload) =>
        analyzeContent(payload, { geminiAnalyzer: mockHealthyGemini }),
    },
  });
  const server = await startTestServer(app);

  try {
    const { port } = server.address();
    const validRes = await fetch(`http://127.0.0.1:${port}/api/analyze/email`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        subject: 'Urgent: Account Suspended',
        sender: 'bank-support@gmail.com',
        body: 'Dear user, share your OTP immediately.',
      }),
    });
    const validBody = await validRes.json();
    assert.equal(validRes.status, 200);
    assert.equal(validBody.data.contentType, 'email');

    const emptyRes = await fetch(`http://127.0.0.1:${port}/api/analyze/message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: '   ' }),
    });
    assert.equal(emptyRes.status, 400);

    const oversizedRes = await fetch(`http://127.0.0.1:${port}/api/analyze/message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ content: 'a'.repeat(5001) }),
    });
    assert.equal(oversizedRes.status, 400);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('POST /api/analyze/message returns 402 when wallet balance is insufficient', async () => {
  const db = createMockFirestore();
  // Do NOT claim trial -> wallet has 0 balance

  const app = createApp({
    analyzeDeps: {
      requireAuth: allowVerifiedUser('broke-user', true),
      requireVerifiedEmail: passThroughVerified,
      walletDeps: { db },
      analyzeContent: (payload) =>
        analyzeContent(payload, { geminiAnalyzer: mockHealthyGemini }),
    },
  });
  const server = await startTestServer(app);

  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/api/analyze/message`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        content: 'Urgent: Your bank account is suspended. Share your OTP.',
      }),
    });
    const body = await res.json();
    assert.equal(res.status, 402);
    assert.equal(body.error.code, 'INSUFFICIENT_CREDITS');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
