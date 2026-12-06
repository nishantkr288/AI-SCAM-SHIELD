import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import {
  analyzeWithGemini,
  chatWithAssistantGemini,
  GeminiServiceError,
} from '../src/services/geminiService.js';
import {
  createCheckoutOrder,
  fulfillVerifiedPayment,
} from '../src/services/paymentService.js';
import { ensureUserAndClaimTrial } from '../src/services/walletService.js';
import { createMockFirestore } from './helpers/mockFirestore.js';

const startTestServer = (app) =>
  new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => resolve(server));
  });

const authAs = (uid, emailVerified = true) => (req, _res, next) => {
  req.user = { uid, email: `${uid}@example.com`, emailVerified, displayName: uid };
  next();
};

const passVerified = (req, res, next) => {
  if (!req.user?.emailVerified) {
    return res.status(403).json({
      success: false,
      error: { code: 'EMAIL_VERIFICATION_REQUIRED', message: 'Verify email first.' },
    });
  }
  return next();
};

const makePngBuffer = () =>
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0x00, 0x00, 0x00, 0x0d]);

test('Profile update persists displayName and preferredLanguage (hinglish/hi/en) and validates input', async () => {
  const db = createMockFirestore();
  let authUpdated = null;
  await ensureUserAndClaimTrial(
    { uid: 'prof-u1', email: 'p@example.com', emailVerified: true, displayName: 'Old Name' },
    { db }
  );

  const app = createApp({
    walletDeps: {
      requireAuth: authAs('prof-u1', true),
      walletDeps: {
        db,
        auth: {
          updateUser: async (uid, data) => {
            authUpdated = { uid, ...data };
          },
        },
      },
    },
  });
  const server = await startTestServer(app);
  try {
    const { port } = server.address();

    // Empty name -> 400
    const badRes = await fetch(`http://127.0.0.1:${port}/api/wallet/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: ' ' }),
    });
    assert.equal(badRes.status, 400);

    // Valid name + hinglish language -> 200
    const okRes = await fetch(`http://127.0.0.1:${port}/api/wallet/profile`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ displayName: 'Aarav Sharma', preferredLanguage: 'hinglish' }),
    });
    const okBody = await okRes.json();
    assert.equal(okRes.status, 200);
    assert.equal(okBody.data.displayName, 'Aarav Sharma');
    assert.equal(okBody.data.preferredLanguage, 'hinglish');
    assert.equal(authUpdated?.displayName, 'Aarav Sharma');
  } finally {
    await new Promise((r) => server.close(r));
  }
});

test('Gemini service injects selected response language (en/hi/hinglish) and maps quota/model errors', async () => {
  let capturedPrompt = '';
  await analyzeWithGemini(
    {
      type: 'message',
      content: 'Share your OTP immediately.',
      deterministicIndicators: [],
      language: 'hinglish',
    },
    {
      clientFactory: () => ({
        models: {
          generateContent: async ({ contents }) => {
            capturedPrompt = String(contents);
            return {
              text: JSON.stringify({
                summary: 'Yeh ek OTP scam lag raha hai.',
                detectedScamType: 'OTP Scam',
                riskIndicators: [],
                suspiciousPhrases: ['Share your OTP'],
                explanation: 'Apna OTP kisi ke saath share mat karo.',
                recommendedActions: ['OTP share mat karein.'],
                confidence: 'HIGH',
                evidenceLimitations: 'Text-only inspection.',
              }),
            };
          },
        },
      }),
    }
  );
  assert.ok(capturedPrompt.includes('RESPONSE LANGUAGE: HINGLISH'));

  // Quota error -> AI_QUOTA_EXCEEDED
  await assert.rejects(
    () =>
      chatWithAssistantGemini(
        { message: 'Help', language: 'en' },
        {
          clientFactory: () => ({
            models: {
              generateContent: async () => {
                const err = new Error('Quota exceeded');
                err.status = 429;
                throw err;
              },
            },
          }),
        }
      ),
    (err) => err instanceof GeminiServiceError && err.code === 'AI_QUOTA_EXCEEDED'
  );

  // Model 404 -> AI_MODEL_UNAVAILABLE
  await assert.rejects(
    () =>
      chatWithAssistantGemini(
        { message: 'Help', language: 'hi' },
        {
          clientFactory: () => ({
            models: {
              generateContent: async () => {
                const err = new Error('Model not found');
                err.status = 404;
                throw err;
              },
            },
          }),
        }
      ),
    (err) => err instanceof GeminiServiceError && err.code === 'AI_MODEL_UNAVAILABLE'
  );
});

test('Payment invoice PDF requires PAID status and owner authorization', async () => {
  const db = createMockFirestore();
  const order = await createCheckoutOrder(
    { uid: 'inv-u1', packId: 'starter' },
    { db }
  );

  const ownerApp = createApp({
    paymentDeps: {
      requireAuth: authAs('inv-u1', true),
      requireVerifiedEmail: passVerified,
      paymentDeps: { db },
    },
  });
  const ownerServer = await startTestServer(ownerApp);
  try {
    const { port } = ownerServer.address();

    // Unpaid order -> 400 INVOICE_UNAVAILABLE
    const unpaidRes = await fetch(
      `http://127.0.0.1:${port}/api/payments/orders/${order.orderId}/invoice`
    );
    assert.equal(unpaidRes.status, 400);
    const unpaidBody = await unpaidRes.json();
    assert.equal(unpaidBody.error.code, 'INVOICE_UNAVAILABLE');

    // Fulfill payment -> PAID -> 200 PDF
    await fulfillVerifiedPayment(
      { orderId: order.orderId, paidAmountINR: order.totalPayable, utr: '998877665544' },
      { db }
    );
    const paidRes = await fetch(
      `http://127.0.0.1:${port}/api/payments/orders/${order.orderId}/invoice`
    );
    assert.equal(paidRes.status, 200);
    assert.equal(paidRes.headers.get('content-type'), 'application/pdf');
    const pdfBuf = Buffer.from(await paidRes.arrayBuffer());
    assert.equal(pdfBuf.subarray(0, 5).toString('ascii'), '%PDF-');
  } finally {
    await new Promise((r) => ownerServer.close(r));
  }

  // Non-owner -> 403 FORBIDDEN
  const intruderApp = createApp({
    paymentDeps: {
      requireAuth: authAs('intruder-u2', true),
      paymentDeps: { db },
    },
  });
  const intruderServer = await startTestServer(intruderApp);
  try {
    const { port } = intruderServer.address();
    const res = await fetch(
      `http://127.0.0.1:${port}/api/payments/orders/${order.orderId}/invoice`
    );
    assert.equal(res.status, 403);
  } finally {
    await new Promise((r) => intruderServer.close(r));
  }
});

test('AI Assistant accepts valid multimodal image upload and rejects invalid MIME/magic bytes', async () => {
  const db = createMockFirestore();
  await ensureUserAndClaimTrial(
    { uid: 'ast-u1', email: 'ast@example.com', emailVerified: true },
    { db }
  );

  const app = createApp({
    assistantDeps: {
      requireAuth: authAs('ast-u1', true),
      requireVerifiedEmail: passVerified,
      walletDeps: { db },
      chatWithAssistantGemini: async ({ imageBuffer, language }) => ({
        reply: `Analyzed image (${imageBuffer?.length || 0} bytes) in ${language}.`,
        safetyReminders: ['Never share OTP.'],
        suggestedFollowUps: ['Check sender'],
        model: 'gemini-flash-latest',
        usageMetadata: { promptTokenCount: 500, candidatesTokenCount: 150, thoughtsTokenCount: 0 },
      }),
    },
  });
  const server = await startTestServer(app);
  try {
    const { port } = server.address();

    // Spoofed image -> 400
    const badForm = new FormData();
    badForm.append('message', 'Check this image');
    badForm.append('language', 'hinglish');
    badForm.append('image', new Blob(['NOT_PNG'], { type: 'image/png' }), 'bad.png');
    const badRes = await fetch(`http://127.0.0.1:${port}/api/assistant/chat`, {
      method: 'POST',
      body: badForm,
    });
    assert.equal(badRes.status, 400);

    // Valid PNG image -> 200
    const okForm = new FormData();
    okForm.append('message', 'Is this screenshot a scam?');
    okForm.append('language', 'hinglish');
    okForm.append('image', new Blob([makePngBuffer()], { type: 'image/png' }), 'ok.png');
    const okRes = await fetch(`http://127.0.0.1:${port}/api/assistant/chat`, {
      method: 'POST',
      body: okForm,
    });
    const okBody = await okRes.json();
    assert.equal(okRes.status, 200);
    assert.ok(okBody.data.reply.includes('hinglish'));
  } finally {
    await new Promise((r) => server.close(r));
  }
});
