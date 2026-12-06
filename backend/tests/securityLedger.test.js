import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import { createAuthMiddleware } from '../src/middleware/auth.middleware.js';
import { createWalletRoutes } from '../src/routes/wallet.routes.js';
import { createScansRoutes } from '../src/routes/scans.routes.js';
import { createPaymentRoutes } from '../src/routes/payment.routes.js';
import { createAssistantRoutes } from '../src/routes/assistant.routes.js';
import { createApp } from '../src/app.js';
import { errorHandler } from '../src/middleware/error.middleware.js';
import { analyzeContent } from '../src/services/riskEngine.js';
import {
  ensureUserAndClaimTrial,
  getAssistantConversationById,
  getWalletTransactions,
  listAssistantConversations,
  saveAssistantConversationTurn,
  TRANSACTION_TYPES,
} from '../src/services/walletService.js';
import { calculateScanCreditCost } from '../src/services/creditCostService.js';
import { getPricingConfig } from '../src/config/pricing.js';
import { refreshOrderPaymentStatus } from '../src/services/paymentService.js';

const makeMockDb = (seed = {}) => {
  const store = {
    users: new Map(Object.entries(seed.users || {})),
    wallets: new Map(Object.entries(seed.wallets || {})),
    trialClaims: new Map(Object.entries(seed.trialClaims || {})),
    creditTransactions: new Map(Object.entries(seed.creditTransactions || {})),
    scanHistory: new Map(Object.entries(seed.scanHistory || {})),
    paymentOrders: new Map(Object.entries(seed.paymentOrders || {})),
    fulfillmentRecovery: new Map(Object.entries(seed.fulfillmentRecovery || {})),
  };

  const makeDocRef = (colName, id) => ({
    id,
    async get() {
      const col = store[colName] || new Map();
      const val = col.get(id);
      return { exists: val !== undefined, data: () => val };
    },
    async set(data, opts = {}) {
      if (!store[colName]) store[colName] = new Map();
      const prev = opts.merge ? store[colName].get(id) || {} : {};
      store[colName].set(id, { ...prev, ...data });
    },
  });

  const makeQuery = (colName, filters = [], orderField = null, orderDir = 'asc', limitVal = null) => ({
    where(field, op, value) {
      return makeQuery(colName, [...filters, { field, op, value }], orderField, orderDir, limitVal);
    },
    orderBy(field, dir = 'asc') {
      return makeQuery(colName, filters, field, dir, limitVal);
    },
    limit(n) {
      return makeQuery(colName, filters, orderField, orderDir, n);
    },
    async get() {
      const col = store[colName] || new Map();
      let docs = Array.from(col.values());
      for (const f of filters) {
        if (f.op === '==') docs = docs.filter((d) => d?.[f.field] === f.value);
      }
      if (orderField) {
        docs.sort((a, b) => {
          const av = a?.[orderField] || '';
          const bv = b?.[orderField] || '';
          return orderDir === 'desc' ? String(bv).localeCompare(String(av)) : String(av).localeCompare(String(bv));
        });
      }
      if (limitVal) docs = docs.slice(0, limitVal);
      return {
        docs: docs.map((d) => ({ data: () => d })),
      };
    },
  });

  return {
    store,
    collection(colName) {
      return {
        doc: (id) => makeDocRef(colName, id),
        where: (field, op, value) => makeQuery(colName, [{ field, op, value }]),
      };
    },
    async runTransaction(fn) {
      const tx = {
        get: (ref) => ref.get(),
        set: (ref, data, opts) => ref.set(data, opts),
      };
      return fn(tx);
    },
  };
};

test('requireAuth and requireVerifiedEmail enforce EMAIL_VERIFICATION_REQUIRED across protected APIs', async () => {
  const mockDb = makeMockDb({
    wallets: { u_verified: { uid: 'u_verified', balance: 10 } },
    users: { u_verified: { uid: 'u_verified', emailVerified: true } },
  });

  const mockAuth = {
    async verifyIdToken(token) {
      if (token === 'unverified-token') {
        return { uid: 'u_unverified', email: 'unverified@example.com', email_verified: false };
      }
      if (token === 'verified-token') {
        return { uid: 'u_verified', email: 'verified@example.com', email_verified: true };
      }
      throw new Error('Bad token');
    },
  };

  const { requireAuth, requireVerifiedEmail } = createAuthMiddleware({
    getFirebaseAuth: () => mockAuth,
  });

  const app = express();
  app.use(express.json());
  app.use('/api', createWalletRoutes({ requireAuth, requireVerifiedEmail, walletDeps: { db: mockDb } }));
  app.use('/api', createScansRoutes({ requireAuth, requireVerifiedEmail, walletDeps: { db: mockDb } }));
  app.use('/api', createPaymentRoutes({ requireAuth, requireVerifiedEmail, paymentDeps: { db: mockDb } }));

  const server = app.listen(0);
  const { port } = server.address();

  try {
    // 1. Logged-out requests rejected with 401
    for (const path of ['/api/wallet', '/api/wallet/transactions', '/api/dashboard', '/api/scans/history', '/api/payments/orders']) {
      const res = await fetch(`http://127.0.0.1:${port}${path}`);
      assert.equal(res.status, 401, `Expected 401 for ${path}`);
    }

    // 2. Unverified email requests rejected with 403 EMAIL_VERIFICATION_REQUIRED
    for (const path of ['/api/wallet', '/api/wallet/transactions', '/api/dashboard', '/api/scans/history', '/api/payments/orders']) {
      const res = await fetch(`http://127.0.0.1:${port}${path}`, {
        headers: { Authorization: 'Bearer unverified-token' },
      });
      assert.equal(res.status, 403, `Expected 403 for ${path}`);
      const body = await res.json();
      assert.equal(body.error.code, 'EMAIL_VERIFICATION_REQUIRED');
    }

    // 3. Verified user succeeds
    const okRes = await fetch(`http://127.0.0.1:${port}/api/wallet/transactions`, {
      headers: { Authorization: 'Bearer verified-token' },
    });
    assert.equal(okRes.status, 200);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('Free trial awards exactly 10 credits once after verification and blocks duplicates', async () => {
  const db = makeMockDb();

  // Unverified attempt rejected
  await assert.rejects(
    () => ensureUserAndClaimTrial({ uid: 'u1', email: 'u1@test.com', emailVerified: false }, { db }),
    (err) => err.code === 'EMAIL_VERIFICATION_REQUIRED'
  );

  // First verified bootstrap awards 10 credits
  const first = await ensureUserAndClaimTrial(
    { uid: 'u1', email: 'u1@test.com', emailVerified: true, displayName: 'Alice' },
    { db }
  );
  assert.equal(first.trialAwarded, true);
  assert.equal(first.wallet.balance, 10);

  // Second verified bootstrap does NOT award again
  const second = await ensureUserAndClaimTrial(
    { uid: 'u1', email: 'u1@test.com', emailVerified: true, displayName: 'Alice' },
    { db }
  );
  assert.equal(second.trialAwarded, false);
  assert.equal(second.wallet.balance, 10);
});

test('getWalletTransactions filters by type, status, search, date range, pagination, and ownership', async () => {
  const db = makeMockDb({
    creditTransactions: {
      tx1: {
        transactionId: 'tx_trial_1',
        uid: 'u1',
        type: TRANSACTION_TYPES.FREE_TRIAL,
        credits: 10,
        balanceBefore: 0,
        balanceAfter: 10,
        status: 'SUCCESS',
        description: 'Free trial',
        createdAt: '2026-12-01T10:00:00.000Z',
      },
      tx2: {
        transactionId: 'tx_pur_1',
        uid: 'u1',
        type: TRANSACTION_TYPES.PURCHASE,
        credits: 100,
        balanceBefore: 10,
        balanceAfter: 110,
        status: 'SUCCESS',
        orderId: 'ord_123',
        description: 'Purchased 100 credits',
        createdAt: '2026-12-02T10:00:00.000Z',
      },
      tx3: {
        transactionId: 'tx_bon_1',
        uid: 'u1',
        type: TRANSACTION_TYPES.PROMOTIONAL_BONUS,
        credits: 5,
        balanceBefore: 110,
        balanceAfter: 115,
        status: 'SUCCESS',
        orderId: 'ord_123',
        description: 'Bulk bonus',
        createdAt: '2026-12-02T10:01:00.000Z',
      },
      tx4: {
        transactionId: 'tx_use_1',
        uid: 'u1',
        type: TRANSACTION_TYPES.SCAN_USAGE,
        credits: -1,
        balanceBefore: 115,
        balanceAfter: 114,
        status: 'SUCCESS',
        scanId: 'scan_99',
        description: 'URL scan',
        createdAt: '2026-12-03T10:00:00.000Z',
      },
      tx5: {
        transactionId: 'tx_ref_1',
        uid: 'u1',
        type: TRANSACTION_TYPES.REFUND,
        credits: 1,
        balanceBefore: 114,
        balanceAfter: 115,
        status: 'REFUNDED',
        description: 'Timeout refund',
        createdAt: '2026-12-04T10:00:00.000Z',
      },
      tx_other: {
        transactionId: 'tx_other_user',
        uid: 'u2',
        type: TRANSACTION_TYPES.PURCHASE,
        credits: 500,
        balanceAfter: 500,
        status: 'SUCCESS',
        createdAt: '2026-12-04T10:00:00.000Z',
      },
    },
  });

  const all = await getWalletTransactions({ uid: 'u1', filter: 'all', limit: 2, page: 1 }, { db });
  assert.equal(all.pagination.total, 5);
  assert.equal(all.pagination.totalPages, 3);
  assert.equal(all.items.length, 2);

  const purchases = await getWalletTransactions({ uid: 'u1', filter: 'purchases' }, { db });
  assert.equal(purchases.items.length, 1);
  assert.equal(purchases.items[0].transactionId, 'tx_pur_1');

  const bonus = await getWalletTransactions({ uid: 'u1', filter: 'bonus' }, { db });
  assert.equal(bonus.items.length, 1);
  assert.equal(bonus.items[0].transactionId, 'tx_bon_1');

  const refunds = await getWalletTransactions({ uid: 'u1', filter: 'refunds' }, { db });
  assert.equal(refunds.items.length, 1);
  assert.equal(refunds.items[0].transactionId, 'tx_ref_1');

  const searched = await getWalletTransactions({ uid: 'u1', search: 'scan_99' }, { db });
  assert.equal(searched.items.length, 1);
  assert.equal(searched.items[0].transactionId, 'tx_use_1');

  const dated = await getWalletTransactions(
    { uid: 'u1', dateFrom: '2026-12-03', dateTo: '2026-12-03' },
    { db }
  );
  assert.equal(dated.items.length, 1);
  assert.equal(dated.items[0].transactionId, 'tx_use_1');
});

test('refreshOrderPaymentStatus creates fulfillmentRecovery record when fulfillment fails on PAID gateway response', async () => {
  const db = makeMockDb({
    paymentOrders: {
      ord_rec: {
        orderId: 'ord_rec',
        uid: 'u1',
        status: 'WAITING_FOR_PAYMENT',
        providerOrderId: 'fg_rec_1',
        totalPayable: 118,
        currency: 'INR',
      },
    },
  });

  await assert.rejects(() =>
    refreshOrderPaymentStatus(
      { uid: 'u1', orderId: 'ord_rec' },
      {
        db,
        famPayStatusFetcher: async () => ({
          providerOrderId: 'fg_rec_1',
          txnStatus: 'PAID',
          amountINR: 999, // triggers AMOUNT_MISMATCH during fulfillment
          transactionId: 'txn_fg_1',
          utr: 'UTR123',
        }),
      }
    )
  );

  const recovery = db.store.fulfillmentRecovery.get('ord_rec');
  assert.ok(recovery);
  assert.equal(recovery.status, 'PENDING_RECOVERY');
  assert.equal(recovery.errorCode, 'AMOUNT_MISMATCH');
});

test('Payment order responses expose merchantName and qrPayload without exposing merchant upiId or checkoutUrl', async () => {
  const mockDb = makeMockDb({
    paymentOrders: {
      ord_safe: {
        orderId: 'ord_safe',
        uid: 'u_verified',
        packName: 'Custom Credits',
        baseCredits: 50,
        bonusCredits: 0,
        totalCredits: 50,
        totalPayable: 59,
        currency: 'INR',
        status: 'WAITING_FOR_PAYMENT',
        providerOrderId: 'fg_1',
        upiId: '6204914601@fam',
        checkoutUrl: 'https://famgateway.in/pay.php?order_id=fg_1',
        qrPayload: 'upi://pay?pa=6204914601@fam&pn=NISHANT%20KUMAR&am=59.00',
        qrUrl: 'https://famgateway.in/api/qr-image.php?order_id=fg_1',
        merchantName: 'NISHANT KUMAR',
      },
    },
  });

  const passAuth = (req, _res, next) => {
    req.user = { uid: 'u_verified', emailVerified: true };
    next();
  };

  const app = express();
  app.use(express.json());
  app.use('/api', createPaymentRoutes({ requireAuth: passAuth, requireVerifiedEmail: passAuth, paymentDeps: { db: mockDb } }));

  const server = app.listen(0);
  const { port } = server.address();
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/payments/orders/ord_safe`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.merchantName, 'NISHANT KUMAR');
    assert.ok(body.data.qrPayload.startsWith('upi://pay?'));
    assert.ok(body.data.qrUrl);
    assert.equal(body.data.upiId, undefined);
    assert.equal(body.data.checkoutUrl, undefined);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('calculateScanCreditCost supports 10%, 15%, 20% margins, image cost, high token rounding, and belowMinMargin flagging', () => {
  const baseCfg = getPricingConfig();

  for (const margin of [0.1, 0.15, 0.2]) {
    const res = calculateScanCreditCost(
      {
        scanType: 'assistant',
        model: 'gemini-flash-lite-latest',
        hasImage: true,
        usageMetadata: {
          promptTokenCount: 2200,
          candidatesTokenCount: 750,
          thoughtsTokenCount: 0,
        },
      },
      { ...baseCfg, targetGrossMargin: margin }
    );
    assert.ok(res.imageProcessingCostINR > 0);
    assert.ok(Math.abs(res.requiredPriceINR - res.totalCostINR / (1 - margin)) < 0.0001);
    assert.equal(res.creditsToCharge, Math.max(1, Math.ceil(res.requiredPriceINR)));
    assert.ok(res.grossProfitMarginPercent >= 10);
    assert.equal(res.belowMinMargin, false);
  }

  // High token usage scales credits dynamically (> 1 credit)
  const heavy = calculateScanCreditCost(
    {
      scanType: 'assistant',
      model: 'gemini-flash-latest',
      hasImage: true,
      usageMetadata: {
        promptTokenCount: 2500,
        candidatesTokenCount: 800,
        thoughtsTokenCount: 4000,
      },
    },
    baseCfg
  );
  assert.ok(heavy.creditsToCharge >= 2);
  assert.equal(heavy.revenueBeforeGSTINR, heavy.creditsToCharge);
  assert.ok(heavy.grossProfitMarginPercent >= 15);
});

test('getWalletTransactions falls back cleanly when Firestore composite index is missing (code 9 FAILED_PRECONDITION)', async () => {
  const rows = [
    { transactionId: 'tx_old', uid: 'u1', type: 'FREE_TRIAL', credits: 10, balanceAfter: 10, createdAt: '2026-12-01T10:00:00.000Z' },
    { transactionId: 'tx_new', uid: 'u1', type: 'SCAN_USAGE', credits: -1, balanceAfter: 9, createdAt: '2026-12-02T10:00:00.000Z' },
  ];

  const dbMissingIndex = {
    collection() {
      return {
        where() {
          return {
            orderBy() {
              return {
                limit() {
                  return {
                    async get() {
                      const err = new Error('9 FAILED_PRECONDITION: The query requires an index.');
                      err.code = 9;
                      throw err;
                    },
                  };
                },
              };
            },
            limit() {
              return {
                async get() {
                  return { docs: rows.map((r) => ({ data: () => r })) };
                },
              };
            },
          };
        },
      };
    },
  };

  const res = await getWalletTransactions({ uid: 'u1', filter: 'all' }, { db: dbMissingIndex });
  assert.equal(res.items.length, 2);
  assert.equal(res.items[0].transactionId, 'tx_new');
  assert.equal(res.items[1].transactionId, 'tx_old');
});

test('AI Safety Assistant conversations persist across turns and enforce strict owner-only access', async () => {
  const db = makeMockDb();

  const turn1 = await saveAssistantConversationTurn(
    {
      uid: 'u1',
      userMessage: 'Is this UPI collect request safe?',
      assistantReply: 'Never enter your UPI PIN to receive money.',
      safetyReminders: ['Do not share UPI PIN'],
      suggestedFollowUps: ['What if I already clicked?'],
      billing: { creditsCharged: 1, tokenUsage: { totalTokens: 320 } },
    },
    { db }
  );
  assert.ok(turn1.conversationId.startsWith('conv_'));
  assert.equal(turn1.messageCount, 2);

  const turn2 = await saveAssistantConversationTurn(
    {
      uid: 'u1',
      conversationId: turn1.conversationId,
      userMessage: 'What should I do next?',
      assistantReply: 'Decline the request and block the sender.',
      billing: { creditsCharged: 1, tokenUsage: { totalTokens: 280 } },
    },
    { db }
  );
  assert.equal(turn2.conversationId, turn1.conversationId);
  assert.equal(turn2.messageCount, 4);

  const list = await listAssistantConversations('u1', { db });
  assert.equal(list.length, 1);
  assert.equal(list[0].messageCount, 4);

  const fetched = await getAssistantConversationById(
    { uid: 'u1', conversationId: turn1.conversationId },
    { db }
  );
  assert.equal(fetched.messages.length, 4);

  await assert.rejects(
    () => getAssistantConversationById({ uid: 'u2', conversationId: turn1.conversationId }, { db }),
    (err) => err.code === 'FORBIDDEN'
  );
});

test('POST /api/assistant/chat enforces 2500 input token limit without charging credits', async () => {
  const passAuth = (req, _res, next) => {
    req.user = { uid: 'u1', emailVerified: true };
    next();
  };
  let reserveCalled = false;
  const app = express();
  app.use(express.json());
  app.use(
    '/api',
    createAssistantRoutes({
      requireAuth: passAuth,
      requireVerifiedEmail: passAuth,
      chatWithAssistantGemini: async () => ({ reply: 'mock', model: 'mock' }),
      reserveCreditsForScan: async () => {
        reserveCalled = true;
        return { alreadyCompleted: false, reservedCredits: 1 };
      },
    })
  );

  const server = app.listen(0);
  const { port } = server.address();
  try {
    const longHistory = Array.from({ length: 6 }, () => ({
      role: 'user',
      content: 'A'.repeat(2000),
    }));
    const res = await fetch(`http://127.0.0.1:${port}/api/assistant/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: 'B'.repeat(2000),
        history: longHistory,
      }),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.error.code, 'INPUT_TOKEN_LIMIT_EXCEEDED');
    assert.equal(reserveCalled, false);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('CORS rejects disallowed origins and errorHandler hides internal 500 messages in production', async () => {
  const app = createApp();
  const server = app.listen(0);
  const { port } = server.address();
  try {
    const res = await fetch(`http://127.0.0.1:${port}/api/health`, {
      headers: { Origin: 'https://evil-attacker.example' },
    });
    assert.equal(res.status, 403);
    const body = await res.json();
    assert.equal(body.error.code, 'CORS_FORBIDDEN');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }

  const prevEnv = process.env.NODE_ENV;
  process.env.NODE_ENV = 'production';
  let captured = null;
  const mockRes = {
    status(code) {
      return {
        json(payload) {
          captured = { code, payload };
        },
      };
    },
  };
  errorHandler(
    new Error('Sensitive DB connection string'),
    { method: 'GET', originalUrl: '/api/test' },
    mockRes,
    () => {}
  );
  process.env.NODE_ENV = prevEnv;
  assert.equal(captured.code, 500);
  assert.equal(captured.payload.error.message, 'An unexpected error occurred.');
});

test('Risk engine classifies safe, suspicious, high-risk, and insufficient-evidence inputs accurately without false certainty', async () => {
  // 1. Safe input (normal bank reminder with no phishing/OTP trap)
  const safeRes = await analyzeContent(
    { type: 'message', content: 'Hi, dinner is at 8 PM tonight. Let me know if you are coming.' },
    {
      geminiAnalyzer: async () => ({
        model: 'mock',
        usageMetadata: { promptTokenCount: 50, candidatesTokenCount: 40 },
        analysis: {
          aiRiskScore: 5,
          detectedScamType: 'None',
          summary: 'Normal personal dinner message.',
          indicators: [],
          suspiciousPhrases: [],
          explanation: 'No social engineering or scam indicators detected.',
          recommendedActions: ['No action required.'],
          evidenceLimitations: 'Text-only analysis.',
          confidence: 'HIGH',
        },
      }),
    }
  );
  assert.equal(safeRes.riskLevel, 'LOW');
  assert.ok(safeRes.riskScore <= 25);

  // 2. High-risk phishing / OTP social engineering
  const highRes = await analyzeContent(
    {
      type: 'email',
      sender: 'alert@paypal-security-verify.xyz',
      subject: 'Urgent KYC suspended',
      content: 'Your account is suspended. Share OTP immediately at http://bit.ly/3xFakeKyc to avoid block.',
    },
    {
      geminiAnalyzer: async () => ({
        model: 'mock',
        usageMetadata: { promptTokenCount: 120, candidatesTokenCount: 90 },
        analysis: {
          aiRiskScore: 92,
          detectedScamType: 'Credential Phishing',
          summary: 'Urgent account suspension trap requesting OTP via shortened link.',
          indicators: ['OTP solicitation', 'Shortened URL', 'Lookalike sender domain'],
          suspiciousPhrases: ['Share OTP immediately', 'Urgent KYC suspended'],
          explanation: 'Combines urgency, lookalike domain, and OTP theft.',
          recommendedActions: ['Do not click the link or share any OTP.'],
          evidenceLimitations: 'Static email inspection only.',
          confidence: 'HIGH',
        },
      }),
    }
  );
  assert.ok(['HIGH', 'CRITICAL'].includes(highRes.riskLevel));
  assert.ok(highRes.riskScore >= 70);

  // 3. Insufficient-evidence / upstream AI failure -> UNKNOWN (never fabricates certainty)
  const unknownRes = await analyzeContent(
    { type: 'url', content: 'https://example.com/offer' },
    {
      geminiAnalyzer: async () => {
        throw new Error('AI unavailable');
      },
    }
  );
  assert.equal(unknownRes.analysisStatus, 'INCONCLUSIVE');
  assert.equal(unknownRes.riskLevel, 'UNKNOWN');
});
