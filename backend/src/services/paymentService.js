import crypto from 'node:crypto';
import { getFirestoreDb } from '../config/firebaseAdmin.js';
import {
  calculateCheckoutQuote,
  getPricingConfig,
} from '../config/pricing.js';
import { validateCouponForOrder } from './couponService.js';
import {
  createFamPayOrder,
  FamPayAdapterError,
  fetchFamPayOrderStatus,
  getFamPayCapabilityStatus,
  verifyFamPayWebhookSignature,
} from './fampayAdapter.js';
import { queryByUidOrdered, TRANSACTION_TYPES } from './walletService.js';

export class PaymentError extends Error {
  constructor(code, message, statusCode = 400) {
    super(message);
    this.name = 'PaymentError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

const getDbOrThrow = (dbOverride) => {
  const db = dbOverride || getFirestoreDb();
  if (!db) {
    throw new PaymentError(
      'DATABASE_UNAVAILABLE',
      'Firestore database is not configured on the server.',
      503
    );
  }
  return db;
};

export const getPaymentStatus = () => getFamPayCapabilityStatus();

/**
 * Resolves and validates requested credit quantity (from packId or customCredits)
 * and optionally applies a 6-character coupon server-side.
 */
export const buildCheckoutQuote = async (
  { uid, packId = '', customCredits = null, couponCode = '' },
  { db: dbOverride } = {}
) => {
  const config = getPricingConfig();
  let credits = 0;
  let isPack = false;
  let packName = 'Custom Credits';

  if (packId) {
    const pack = config.creditPacks.find((p) => p.id === packId);
    if (!pack) {
      throw new PaymentError('INVALID_CREDIT_PACK', 'Selected credit pack does not exist.');
    }
    credits = pack.credits;
    isPack = true;
    packName = pack.name;
  } else {
    const num = Number(customCredits);
    if (!Number.isInteger(num)) {
      throw new PaymentError(
        'INVALID_CREDIT_QUANTITY',
        'Credit quantity must be a whole integer.'
      );
    }
    if (num < config.minPurchaseCredits || num > config.maxPurchaseCredits) {
      throw new PaymentError(
        'PURCHASE_LIMIT_EXCEEDED',
        `Custom purchases must be between ${config.minPurchaseCredits} and ${config.maxPurchaseCredits} credits.`
      );
    }
    credits = num;
  }

  let quote;
  if (couponCode && String(couponCode).trim()) {
    const validated = await validateCouponForOrder(
      { code: couponCode, uid, credits, isPack },
      { db: dbOverride }
    );
    quote = validated.quote;
  } else {
    quote = calculateCheckoutQuote({ credits }, config);
  }

  if (!quote.marginViable) {
    throw new PaymentError(
      'OFFER_NOT_VIABLE',
      'This offer configuration cannot be applied under current margin thresholds.'
    );
  }

  return {
    packId: packId || null,
    packName,
    isPack,
    ...quote,
  };
};

/**
 * Creates an immutable pending payment order snapshot in Firestore.
 */
export const createCheckoutOrder = async (
  { uid, packId = '', customCredits = null, couponCode = '' },
  { db: dbOverride } = {}
) => {
  const quote = await buildCheckoutQuote(
    { uid, packId, customCredits, couponCode },
    { db: dbOverride }
  );

  const db = getDbOrThrow(dbOverride);
  const now = new Date().toISOString();
  const orderId = `ord_${crypto.randomUUID()}`;
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

  const orderDoc = {
    orderId,
    uid,
    packId: quote.packId,
    packName: quote.packName,
    baseAmount: quote.baseAmountINR,
    bulkDiscount: quote.bulkDiscountINR,
    bulkDiscountPercent: quote.bulkDiscountPercent,
    couponDiscount: quote.couponDiscountINR,
    taxableAmount: quote.taxableAmountINR,
    gstRate: quote.gstRate,
    gstAmount: quote.gstAmountINR,
    totalPayable: quote.totalPayableINR,
    currency: quote.currency,
    baseCredits: quote.baseCredits,
    bonusCredits: quote.bonusCredits,
    bonusPercent: quote.bonusPercent,
    totalCredits: quote.totalCredits,
    couponCode: quote.couponCode,
    pricingVersion: quote.pricingVersion,
    status: 'PENDING_INITIATION',
    provider: 'fampay',
    providerOrderId: null,
    providerPaymentId: null,
    qrPayload: null,
    qrUrl: null,
    expiresAt,
    createdAt: now,
    updatedAt: now,
  };

  await db.collection('paymentOrders').doc(orderId).set(orderDoc);
  return orderDoc;
};

export const getOrderForUser = async ({ uid, orderId }, { db: dbOverride } = {}) => {
  const db = getDbOrThrow(dbOverride);
  const snap = await db.collection('paymentOrders').doc(orderId).get();
  if (!snap.exists) {
    throw new PaymentError('ORDER_NOT_FOUND', 'Payment order not found.', 404);
  }
  const order = snap.data();
  if (order.uid !== uid) {
    throw new PaymentError('FORBIDDEN', 'You do not have access to this order.', 403);
  }
  return order;
};

export const getPaymentOrdersForUser = async (uid, { db: dbOverride } = {}) => {
  const db = getDbOrThrow(dbOverride);
  return queryByUidOrdered(db, 'paymentOrders', uid, 25);
};

/**
 * Initiates a FamPay UPI payment order for an immutable pending order.
 * Never alters order amount or simulates payment when gateway is unconfigured.
 */
export const initiateOrderPayment = async (
  { uid, orderId },
  { db: dbOverride, famPayCreator = createFamPayOrder } = {}
) => {
  const db = getDbOrThrow(dbOverride);
  const order = await getOrderForUser({ uid, orderId }, { db });

  if (order.status === 'PAID') {
    throw new PaymentError('ORDER_ALREADY_PAID', 'This order has already been paid.', 409);
  }
  if (order.status === 'WAITING_FOR_PAYMENT' && order.providerOrderId) {
    return order;
  }

  const famOrder = await famPayCreator({
    orderId: order.orderId,
    totalPayableINR: order.totalPayable,
  });

  const now = new Date().toISOString();
  const updates = {
    status: 'WAITING_FOR_PAYMENT',
    provider: famOrder.provider,
    providerOrderId: famOrder.providerOrderId,
    merchantName: famOrder.merchantName || 'NISHANT KUMAR',
    payableAmountINR: famOrder.payableAmountINR ?? order.totalPayable,
    qrPayload: famOrder.qrPayload,
    qrUrl: famOrder.qrUrl,
    expiresAt: famOrder.expiresAt,
    updatedAt: now,
  };

  await db.collection('paymentOrders').doc(order.orderId).set(updates, { merge: true });
  return { ...order, ...updates };
};

/**
 * Atomically fulfills a verified paid order:
 * - Validates amount & currency
 * - Prevents duplicate crediting
 * - Credits purchased & bonus credits separately in creditTransactions
 * - Records coupon redemption atomically
 */
export const fulfillVerifiedPayment = async (
  {
    orderId,
    providerOrderId = null,
    providerPaymentId = null,
    paidAmountINR = null,
    currency = 'INR',
    utr = null,
    senderName = null,
  },
  { db: dbOverride } = {}
) => {
  const db = getDbOrThrow(dbOverride);
  const now = new Date().toISOString();

  return db.runTransaction(async (tx) => {
    const orderRef = db.collection('paymentOrders').doc(orderId);
    const orderSnap = await tx.get(orderRef);

    if (!orderSnap.exists) {
      throw new PaymentError('ORDER_NOT_FOUND', 'Payment order not found.', 404);
    }

    const order = orderSnap.data();

    if (order.status === 'PAID') {
      return { alreadyProcessed: true, order };
    }

    if (String(currency).toUpperCase() !== String(order.currency || 'INR').toUpperCase()) {
      tx.set(
        orderRef,
        { status: 'CURRENCY_MISMATCH', updatedAt: now },
        { merge: true }
      );
      throw new PaymentError('CURRENCY_MISMATCH', 'Payment currency mismatch.', 400);
    }

    const expectedINR = Number(order.payableAmountINR ?? order.totalPayable);
    if (typeof paidAmountINR === 'number' && paidAmountINR > 0) {
      const diff = Number((paidAmountINR - expectedINR).toFixed(2));
      // Allow 0 to +₹0.02 tolerance for FamGateway ACE 2.0 micro-paisa collision isolation
      if (diff < -0.01 || diff > 0.02) {
        tx.set(
          orderRef,
          { status: 'AMOUNT_MISMATCH', paidAmountINR, updatedAt: now },
          { merge: true }
        );
        throw new PaymentError(
          'AMOUNT_MISMATCH',
          'Verified payment amount does not match order total.',
          400
        );
      }
    }

    const walletRef = db.collection('wallets').doc(order.uid);
    const walletSnap = await tx.get(walletRef);
    const wallet = walletSnap.exists
      ? walletSnap.data()
      : { uid: order.uid, balance: 0, totalPurchased: 0, totalUsed: 0, totalBonus: 0 };

    const baseCredits = Number(order.baseCredits || 0);
    const bonusCredits = Number(order.bonusCredits || 0);
    let runningBalance = Number(wallet.balance || 0);

    // 1. Purchased credits ledger entry
    const purchaseBalanceBefore = runningBalance;
    runningBalance += baseCredits;
    const purchaseTxId = `pur_${order.orderId}`;
    tx.set(db.collection('creditTransactions').doc(purchaseTxId), {
      transactionId: purchaseTxId,
      uid: order.uid,
      type: TRANSACTION_TYPES.PURCHASE,
      credits: baseCredits,
      balanceBefore: purchaseBalanceBefore,
      balanceAfter: runningBalance,
      status: 'SUCCESS',
      orderId: order.orderId,
      description: `Purchased ${baseCredits} credits (${order.packName || 'Custom'})`,
      referenceId: order.orderId,
      createdAt: now,
    });

    // 2. Promotional bonus credits ledger entry (separate)
    if (bonusCredits > 0) {
      const bonusBalanceBefore = runningBalance;
      runningBalance += bonusCredits;
      const bonusTxId = `bon_${order.orderId}`;
      tx.set(db.collection('creditTransactions').doc(bonusTxId), {
        transactionId: bonusTxId,
        uid: order.uid,
        type: 'PROMOTIONAL_BONUS',
        credits: bonusCredits,
        balanceBefore: bonusBalanceBefore,
        balanceAfter: runningBalance,
        status: 'SUCCESS',
        orderId: order.orderId,
        description: `Bulk bonus credits (${order.bonusPercent || 0}%)`,
        referenceId: order.orderId,
        createdAt: now,
      });
    }

    // 3. Update wallet atomically
    tx.set(
      walletRef,
      {
        uid: order.uid,
        balance: runningBalance,
        totalPurchased: Number(wallet.totalPurchased || 0) + baseCredits,
        totalBonus: Number(wallet.totalBonus || 0) + bonusCredits,
        totalUsed: Number(wallet.totalUsed || 0),
        updatedAt: now,
      },
      { merge: true }
    );

    // 4. Record coupon redemption atomically if coupon was applied
    if (order.couponCode) {
      const couponRef = db.collection('coupons').doc(order.couponCode);
      const couponSnap = await tx.get(couponRef);
      if (couponSnap.exists) {
        const currentCount = Number(couponSnap.data().redemptionCount || 0);
        tx.set(couponRef, { redemptionCount: currentCount + 1 }, { merge: true });
      }
      tx.set(db.collection('couponRedemptions').doc(order.orderId), {
        couponCode: order.couponCode,
        uid: order.uid,
        orderId: order.orderId,
        discountAmount: Number(order.couponDiscount || 0),
        redeemedAt: now,
      });
    }

    // 5. Mark order PAID
    const updatedOrder = {
      ...order,
      status: 'PAID',
      providerOrderId: providerOrderId || order.providerOrderId,
      providerPaymentId: providerPaymentId || utr || order.providerPaymentId,
      utr: utr || null,
      senderName: senderName || null,
      paidAt: now,
      updatedAt: now,
    };
    tx.set(orderRef, updatedOrder, { merge: true });

    return { alreadyProcessed: false, order: updatedOrder, balanceAfter: runningBalance };
  });
};

/**
 * Queries FamPay status API and reconciles order state.
 */
export const refreshOrderPaymentStatus = async (
  { uid, orderId },
  { db: dbOverride, famPayStatusFetcher = fetchFamPayOrderStatus } = {}
) => {
  const db = getDbOrThrow(dbOverride);
  const order = await getOrderForUser({ uid, orderId }, { db });

  if (order.status === 'PAID') {
    return order;
  }
  if (!order.providerOrderId) {
    return order;
  }

  const remote = await famPayStatusFetcher(order.providerOrderId);

  if (remote.txnStatus === 'PAID') {
    try {
      const fulfilled = await fulfillVerifiedPayment(
        {
          orderId: order.orderId,
          providerOrderId: remote.providerOrderId,
          providerPaymentId: remote.transactionId || remote.utr,
          paidAmountINR: remote.amountINR,
          currency: 'INR',
          utr: remote.utr,
          senderName: remote.senderName,
        },
        { db }
      );
      return fulfilled.order;
    } catch (err) {
      await db
        .collection('fulfillmentRecovery')
        .doc(order.orderId)
        .set(
          {
            orderId: order.orderId,
            uid: order.uid,
            providerOrderId: remote.providerOrderId,
            providerPaymentId: remote.transactionId || remote.utr || null,
            paidAmountINR: remote.amountINR,
            status: 'PENDING_RECOVERY',
            errorCode: err?.code || 'FULFILLMENT_FAILED',
            errorMessage: err?.message || 'Fulfillment failed after verified payment.',
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
      throw err;
    }
  }

  if (remote.txnStatus === 'EXPIRED' || remote.txnStatus === 'FAILED') {
    const now = new Date().toISOString();
    await db
      .collection('paymentOrders')
      .doc(order.orderId)
      .set({ status: remote.txnStatus, updatedAt: now }, { merge: true });
    return { ...order, status: remote.txnStatus, updatedAt: now };
  }

  return order;
};

/**
 * Processes FamPay webhook with HMAC verification, replay/idempotency protection,
 * and audit logging in `paymentEvents`.
 */
export const processFamPayWebhook = async (
  { rawBody, payload, signatureHeader },
  { db: dbOverride, webhookSecret } = {}
) => {
  const signatureVerified = verifyFamPayWebhookSignature({
    rawBody,
    payload,
    signatureHeader,
    secret: webhookSecret,
  });

  if (!signatureVerified) {
    throw new PaymentError('INVALID_WEBHOOK_SIGNATURE', 'Invalid webhook signature.', 401);
  }

  const db = getDbOrThrow(dbOverride);
  const providerOrderId = payload?.order_id;
  const providerEventId =
    payload?.transaction_id || payload?.utr || `${providerOrderId}_${payload?.event || 'evt'}`;
  const now = new Date().toISOString();

  // Check duplicate webhook event
  const eventRef = db.collection('paymentEvents').doc(providerEventId);
  const existingEvent = await eventRef.get();
  if (existingEvent.exists && existingEvent.data()?.processingStatus === 'PROCESSED') {
    return { acknowledged: true, duplicate: true };
  }

  // Locate internal order by providerOrderId
  const orderSnap = await db
    .collection('paymentOrders')
    .where('providerOrderId', '==', providerOrderId)
    .limit(1)
    .get();

  const orderDoc = orderSnap.docs[0]?.data() || null;

  await eventRef.set({
    eventId: providerEventId,
    orderId: orderDoc?.orderId || null,
    providerEventId,
    eventType: payload?.event || 'unknown',
    signatureVerified: true,
    processingStatus: 'RECEIVED',
    receivedAt: now,
  });

  if (!orderDoc) {
    await eventRef.set(
      { processingStatus: 'ORDER_NOT_FOUND', processedAt: new Date().toISOString() },
      { merge: true }
    );
    return { acknowledged: true, orderFound: false };
  }

  const statusLower = String(payload?.status || '').toLowerCase();
  if (statusLower === 'success' || statusLower === 'paid' || payload?.event === 'payment.success') {
    try {
      await fulfillVerifiedPayment(
        {
          orderId: orderDoc.orderId,
          providerOrderId,
          providerPaymentId: payload?.transaction_id || payload?.utr,
          paidAmountINR: Number(payload?.payable_amount ?? payload?.amount ?? 0),
          currency: 'INR',
          utr: payload?.utr || null,
          senderName: payload?.sender_name || null,
        },
        { db }
      );
    } catch (err) {
      await db
        .collection('fulfillmentRecovery')
        .doc(orderDoc.orderId)
        .set(
          {
            orderId: orderDoc.orderId,
            uid: orderDoc.uid,
            providerOrderId,
            providerPaymentId: payload?.transaction_id || payload?.utr || null,
            paidAmountINR: Number(payload?.payable_amount ?? payload?.amount ?? 0),
            status: 'PENDING_RECOVERY',
            errorCode: err?.code || 'FULFILLMENT_FAILED',
            errorMessage: err?.message || 'Webhook fulfillment failed after verified payment.',
            updatedAt: new Date().toISOString(),
          },
          { merge: true }
        );
      await eventRef.set(
        { processingStatus: 'FULFILLMENT_RECOVERY_PENDING', processedAt: new Date().toISOString() },
        { merge: true }
      );
      throw err;
    }
  }

  await eventRef.set(
    { processingStatus: 'PROCESSED', processedAt: new Date().toISOString() },
    { merge: true }
  );

  return { acknowledged: true, processed: true, orderId: orderDoc.orderId };
};

export { FamPayAdapterError };
