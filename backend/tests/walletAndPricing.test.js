import test from 'node:test';
import assert from 'node:assert/strict';
import { createApp } from '../src/app.js';
import { calculatePackPricing, FREE_TRIAL_CREDITS } from '../src/config/pricing.js';
import { calculateScanCreditCost } from '../src/services/creditCostService.js';
import {
  ensureUserAndClaimTrial,
  getDashboardAndWalletData,
  reserveCreditsForScan,
  WalletError,
} from '../src/services/walletService.js';
import { verifyFamPayWebhookSignature } from '../src/services/fampayAdapter.js';
import { createAuthMiddleware } from '../src/middleware/auth.middleware.js';
import { createMockFirestore } from './helpers/mockFirestore.js';

const startTestServer = (app) =>
  new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => resolve(server));
  });

test('calculatePackPricing computes bulk offers and 18% GST accurately without profit inflation', () => {
  const starter = calculatePackPricing(100);
  assert.equal(starter.baseAmountINR, 100);
  assert.equal(starter.bulkDiscountINR, 0);
  assert.equal(starter.gstAmountINR, 18);
  assert.equal(starter.totalPayableINR, 118);

  const popular = calculatePackPricing(250);
  assert.equal(popular.baseAmountINR, 250);
  assert.equal(popular.bulkDiscountPercent, 3);
  assert.equal(popular.bonusCredits, 5);
  assert.equal(popular.taxableAmountINR, 242.5);
  assert.equal(popular.gstAmountINR, 43.65);
  assert.equal(popular.totalPayableINR, 286.15);

  const pro = calculatePackPricing(500);
  assert.equal(pro.baseAmountINR, 500);
  assert.equal(pro.bulkDiscountPercent, 5);
  assert.equal(pro.bonusCredits, 25);
  assert.equal(pro.taxableAmountINR, 475);
  assert.equal(pro.gstAmountINR, 85.5);
  assert.equal(pro.totalPayableINR, 560.5);
});

test('calculateScanCreditCost applies 15% target gross margin formula (totalCost / 0.85)', () => {
  const cost = calculateScanCreditCost({
    scanType: 'message',
    model: 'gemini-2.5-flash',
    usageMetadata: {
      promptTokenCount: 1000,
      candidatesTokenCount: 500,
      thoughtsTokenCount: 0,
    },
  });

  assert.equal(cost.isEstimated, false);
  const expectedRequired = cost.totalCostINR / 0.85;
  assert.ok(Math.abs(cost.requiredPriceINR - expectedRequired) < 0.0001);
  assert.equal(cost.creditsToCharge, Math.max(1, Math.ceil(expectedRequired)));
  assert.equal(cost.revenueBeforeGSTINR, cost.creditsToCharge);
  assert.equal(cost.belowMinMargin, false);
});

test('calculateScanCreditCost applies Gemini 3.8 Flash token rates', () => {
  const cost = calculateScanCreditCost({
    scanType: 'message',
    model: 'gemini-3.8-flash',
    usageMetadata: {
      promptTokenCount: 1_000_000,
      candidatesTokenCount: 1_000_000,
      thoughtsTokenCount: 0,
    },
  });

  assert.equal(cost.apiCostUSD, 4.5);
});

test('ensureUserAndClaimTrial awards 10 credits once and prevents duplicate trial claims', async () => {
  const db = createMockFirestore();

  const first = await ensureUserAndClaimTrial(
    { uid: 'trial-user', email: 't@example.com', emailVerified: true },
    { db }
  );
  assert.equal(first.trialAwarded, true);
  assert.equal(first.wallet.balance, FREE_TRIAL_CREDITS);

  const second = await ensureUserAndClaimTrial(
    { uid: 'trial-user', email: 't@example.com', emailVerified: true },
    { db }
  );
  assert.equal(second.trialAwarded, false);
  assert.equal(second.wallet.balance, FREE_TRIAL_CREDITS);

  const dashboard = await getDashboardAndWalletData('trial-user', { db });
  assert.equal(dashboard.transactions.length, 1);
  assert.equal(dashboard.transactions[0].type, 'FREE_TRIAL');
});

test('reserveCreditsForScan prevents negative balance', async () => {
  const db = createMockFirestore();
  await ensureUserAndClaimTrial(
    { uid: 'spend-user', email: 's@example.com', emailVerified: true },
    { db }
  );

  await assert.rejects(
    () =>
      reserveCreditsForScan(
        {
          uid: 'spend-user',
          scanType: 'message',
          creditsToReserve: 15,
          idempotencyKey: 'too-much',
        },
        { db }
      ),
    (err) => err instanceof WalletError && err.code === 'INSUFFICIENT_CREDITS'
  );
});

test('Invalid Firebase token returns 401 INVALID_TOKEN', async () => {
  const { requireAuth } = createAuthMiddleware({
    getFirebaseAuth: () => ({
      verifyIdToken: async () => {
        throw new Error('Token expired');
      },
    }),
  });

  const app = createApp({
    walletDeps: { requireAuth },
  });
  const server = await startTestServer(app);
  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/api/wallet`, {
      headers: { Authorization: 'Bearer fake.invalid.token' },
    });
    const body = await res.json();
    assert.equal(res.status, 401);
    assert.equal(body.error.code, 'INVALID_TOKEN');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});

test('FamPay signature verification enforces HMAC', () => {
  assert.equal(
    verifyFamPayWebhookSignature({
      rawBody: '{"order_id":"ord_1"}',
      signatureHeader: 'bad',
      secret: 'sec',
    }),
    false
  );
});

test('GET /api/pricing returns packs with GST breakdown, bulk tiers, and tool estimates', async () => {
  const app = createApp();
  const server = await startTestServer(app);
  try {
    const { port } = server.address();
    const res = await fetch(`http://127.0.0.1:${port}/api/pricing`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.equal(body.data.packs.length, 3);
    assert.equal(body.data.gstRate, 0.18);
    assert.equal(body.data.freeTrialCredits, 10);
    assert.ok(Array.isArray(body.data.bulkOfferTiers));
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
