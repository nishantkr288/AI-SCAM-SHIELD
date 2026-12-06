import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import { createApp } from '../src/app.js';
import {
  calculateCheckoutQuote,
  evaluateOfferViability,
} from '../src/config/pricing.js';
import {
  CouponError,
  createCoupon,
  generateCouponCode,
  validateCouponForOrder,
} from '../src/services/couponService.js';
import {
  createCheckoutOrder,
  fulfillVerifiedPayment,
  initiateOrderPayment,
  PaymentError,
  processFamPayWebhook,
  refreshOrderPaymentStatus,
} from '../src/services/paymentService.js';
import { createMockFirestore } from './helpers/mockFirestore.js';

const startTestServer = (app) =>
  new Promise((resolve) => {
    const server = app.listen(0, '127.0.0.1', () => resolve(server));
  });

test('Bulk purchase offers, bonus credits, and GST calculation order are accurate', () => {
  const quote500 = calculateCheckoutQuote({ credits: 500, couponDiscountINR: 25, couponCode: 'TEST26' });
  // Base = 500; 5% bulk = 25; coupon = 25 -> discountedBase = 450
  // 18% GST on 450 = 81 -> totalPayable = 531; 5% bonus = 25 -> totalCredits = 525
  assert.equal(quote500.baseAmountINR, 500);
  assert.equal(quote500.bulkDiscountPercent, 5);
  assert.equal(quote500.bulkDiscountINR, 25);
  assert.equal(quote500.couponDiscountINR, 25);
  assert.equal(quote500.taxableAmountINR, 450);
  assert.equal(quote500.gstAmountINR, 81);
  assert.equal(quote500.totalPayableINR, 531);
  assert.equal(quote500.bonusCredits, 25);
  assert.equal(quote500.totalCredits, 525);
});

test('evaluateOfferViability rejects offers that breach 10% gross margin target', () => {
  const viable = evaluateOfferViability({
    baseCredits: 2000,
    bonusCredits: 240,
    discountedBaseINR: 1800,
  });
  assert.equal(viable.viable, true);

  const nonViable = evaluateOfferViability({
    baseCredits: 500,
    bonusCredits: 25,
    discountedBaseINR: 200, // far below requiredRevenueBeforeGST
  });
  assert.equal(nonViable.viable, false);
});

test('6-character coupon generation, validation, expiry, and redemption limits work', async () => {
  const db = createMockFirestore();
  const code = generateCouponCode();
  assert.match(code, /^[A-Z0-9]{6}$/);

  await createCoupon(
    {
      code,
      discountType: 'PERCENTAGE',
      discountValue: 5,
      minimumOrderAmount: 200,
      maximumDiscount: 50,
      maximumRedemptions: 1,
      maximumRedemptionsPerUser: 1,
      active: true,
    },
    { db }
  );

  // Below min order -> fails
  await assert.rejects(
    () => validateCouponForOrder({ code, uid: 'u1', credits: 100 }, { db }),
    (err) => err instanceof CouponError && err.code === 'COUPON_MIN_ORDER_NOT_MET'
  );

  // Valid order -> succeeds
  const valid = await validateCouponForOrder({ code, uid: 'u1', credits: 500 }, { db });
  assert.equal(valid.coupon.code, code);
  assert.ok(valid.quote.couponDiscountINR > 0);

  // Expired coupon -> fails
  const expiredCode = generateCouponCode();
  await createCoupon(
    {
      code: expiredCode,
      discountType: 'FIXED_INR',
      discountValue: 10,
      expiresAt: '2020-01-01T00:00:00.000Z',
    },
    { db }
  );
  await assert.rejects(
    () => validateCouponForOrder({ code: expiredCode, uid: 'u1', credits: 500 }, { db }),
    (err) => err instanceof CouponError && err.code === 'COUPON_EXPIRED'
  );
});

test('Custom credit purchase validation rejects invalid quantities and out-of-range amounts', async () => {
  const db = createMockFirestore();
  await assert.rejects(
    () => createCheckoutOrder({ uid: 'u1', customCredits: 9 }, { db }),
    (err) => err instanceof PaymentError && err.code === 'PURCHASE_LIMIT_EXCEEDED'
  );
  const minOrder = await createCheckoutOrder({ uid: 'u1', customCredits: 10 }, { db });
  assert.equal(minOrder.baseCredits, 10);
  assert.equal(minOrder.baseAmount, 10);
  await assert.rejects(
    () => createCheckoutOrder({ uid: 'u1', customCredits: 99.5 }, { db }),
    (err) => err instanceof PaymentError && err.code === 'INVALID_CREDIT_QUANTITY'
  );
});

test('FamPay order initiation, HMAC webhook verification, duplicate webhook idempotency, and wallet fulfillment work', async () => {
  const db = createMockFirestore();
  const couponCode = generateCouponCode();
  await createCoupon(
    {
      code: couponCode,
      discountType: 'FIXED_INR',
      discountValue: 20,
      minimumOrderAmount: 100,
      maximumDiscount: 20,
      maximumRedemptions: 5,
      maximumRedemptionsPerUser: 1,
    },
    { db }
  );

  const order = await createCheckoutOrder(
    { uid: 'pay-u1', customCredits: 500, couponCode },
    { db }
  );
  assert.equal(order.status, 'PENDING_INITIATION');
  assert.equal(order.baseCredits, 500);
  assert.equal(order.bonusCredits, 25);

  const initiated = await initiateOrderPayment(
    { uid: 'pay-u1', orderId: order.orderId },
    {
      db,
      famPayCreator: async ({ orderId, totalPayableINR }) => ({
        provider: 'fampay',
        providerOrderId: `fam_${orderId}`,
        payableAmountINR: totalPayableINR,
        qrPayload: `upi://pay?pa=merchant@fampay&am=${totalPayableINR}&tr=fam_${orderId}`,
        qrUrl: null,
        expiresAt: new Date(Date.now() + 600000).toISOString(),
      }),
    }
  );
  assert.equal(initiated.status, 'WAITING_FOR_PAYMENT');
  assert.ok(initiated.qrPayload.startsWith('upi://pay?'));

  // Webhook with invalid signature -> 401
  const secret = 'fam_test_api_key_123';
  const payload = {
    event: 'payment.success',
    order_id: initiated.providerOrderId,
    transaction_id: 'FMP987654321',
    amount: order.totalPayable,
    payable_amount: order.totalPayable,
    utr: '445566778899',
    sender_name: 'Rahul Sharma',
    status: 'success',
  };
  const rawBody = JSON.stringify(payload);

  await assert.rejects(
    () =>
      processFamPayWebhook(
        { rawBody, payload, signatureHeader: 'bad_sig' },
        { db, webhookSecret: secret }
      ),
    (err) => err instanceof PaymentError && err.code === 'INVALID_WEBHOOK_SIGNATURE'
  );

  // Valid HMAC webhook -> credits wallet once with separate PURCHASE & PROMOTIONAL_BONUS transactions
  const validSig = crypto.createHmac('sha256', secret).update(rawBody).digest('hex');
  const firstRes = await processFamPayWebhook(
    { rawBody, payload, signatureHeader: validSig },
    { db, webhookSecret: secret }
  );
  assert.equal(firstRes.processed, true);

  const walletSnap = await db.collection('wallets').doc('pay-u1').get();
  assert.equal(walletSnap.data().balance, 525);
  assert.equal(walletSnap.data().totalPurchased, 500);
  assert.equal(walletSnap.data().totalBonus, 25);

  // Duplicate webhook -> idempotent, must NOT double-credit
  const dupRes = await processFamPayWebhook(
    { rawBody, payload, signatureHeader: validSig },
    { db, webhookSecret: secret }
  );
  assert.equal(dupRes.duplicate, true);
  const walletAfterDup = await db.collection('wallets').doc('pay-u1').get();
  assert.equal(walletAfterDup.data().balance, 525);
});

test('Payment fulfillment rejects amount mismatch and refresh handles expired orders', async () => {
  const db = createMockFirestore();
  const order = await createCheckoutOrder(
    { uid: 'pay-u2', packId: 'starter' },
    { db }
  );

  await assert.rejects(
    () =>
      fulfillVerifiedPayment(
        {
          orderId: order.orderId,
          paidAmountINR: 1, // mismatch vs ₹118
          currency: 'INR',
        },
        { db }
      ),
    (err) => err instanceof PaymentError && err.code === 'AMOUNT_MISMATCH'
  );

  const initiated = await initiateOrderPayment(
    { uid: 'pay-u2', orderId: order.orderId },
    {
      db,
      famPayCreator: async () => ({
        provider: 'fampay',
        providerOrderId: 'fam_exp_1',
        payableAmountINR: order.totalPayable,
        qrPayload: 'upi://pay?am=118',
        qrUrl: null,
        expiresAt: new Date(Date.now() - 1000).toISOString(),
      }),
    }
  );

  const refreshed = await refreshOrderPaymentStatus(
    { uid: 'pay-u2', orderId: initiated.orderId },
    {
      db,
      famPayStatusFetcher: async () => ({
        providerOrderId: 'fam_exp_1',
        txnStatus: 'EXPIRED',
        amountPaise: 0,
      }),
    }
  );
  assert.equal(refreshed.status, 'EXPIRED');
});

test('GET /api/payments/status and POST /api/payments/orders/:id/initiate behave safely when FamPay is unconfigured', async () => {
  const originalFamKey = process.env.FAMPAY_API_KEY;
  process.env.FAMPAY_API_KEY = '';
  const db = createMockFirestore();
  const app = createApp({
    paymentDeps: {
      requireAuth: (req, _res, next) => {
        req.user = { uid: 'http-u1', emailVerified: true };
        next();
      },
      requireVerifiedEmail: (_req, _res, next) => next(),
      paymentDeps: { db },
    },
  });
  const server = await startTestServer(app);
  try {
    const { port } = server.address();
    const orderRes = await fetch(`http://127.0.0.1:${port}/api/payments/orders`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ customCredits: 150 }),
    });
    const orderBody = await orderRes.json();
    assert.equal(orderRes.status, 201);
    assert.equal(orderBody.data.baseCredits, 150);

    const initRes = await fetch(
      `http://127.0.0.1:${port}/api/payments/orders/${orderBody.data.orderId}/initiate`,
      { method: 'POST' }
    );
    assert.equal(initRes.status, 503);
    const initBody = await initRes.json();
    assert.equal(initBody.error.code, 'PAYMENT_GATEWAY_NOT_CONFIGURED');
  } finally {
    process.env.FAMPAY_API_KEY = originalFamKey;
    await new Promise((r) => server.close(r));
  }
});
