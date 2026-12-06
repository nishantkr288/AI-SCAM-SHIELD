import crypto from 'node:crypto';
import { getFirestoreDb } from '../config/firebaseAdmin.js';
import { calculateCheckoutQuote, getPricingConfig } from '../config/pricing.js';

const COUPON_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const COUPON_REGEX = /^[A-Z0-9]{6}$/;

export class CouponError extends Error {
  constructor(code, message, statusCode = 400) {
    super(message);
    this.name = 'CouponError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

/**
 * Cryptographically random 6-character uppercase alphanumeric coupon code.
 */
export const generateCouponCode = () => {
  const bytes = crypto.randomBytes(6);
  let code = '';
  for (let i = 0; i < 6; i += 1) {
    code += COUPON_ALPHABET[bytes[i] % COUPON_ALPHABET.length];
  }
  return code;
};

export const normalizeCouponCode = (raw) => String(raw || '').trim().toUpperCase();

const getDbOrThrow = (dbOverride) => {
  const db = dbOverride || getFirestoreDb();
  if (!db) {
    throw new CouponError(
      'DATABASE_UNAVAILABLE',
      'Firestore database is not configured on the server.',
      503
    );
  }
  return db;
};

/**
 * Creates a coupon record in Firestore (trusted backend/admin operation).
 */
export const createCoupon = async (
  {
    code = generateCouponCode(),
    discountType = 'PERCENTAGE',
    discountValue,
    minimumOrderAmount = 100,
    maximumDiscount = 250,
    startsAt = new Date().toISOString(),
    expiresAt,
    maximumRedemptions = 100,
    maximumRedemptionsPerUser = 1,
    active = true,
    applicableTo = 'ALL',
    eligibleUids = [],
  },
  { db: dbOverride } = {}
) => {
  const normalizedCode = normalizeCouponCode(code);
  if (!COUPON_REGEX.test(normalizedCode)) {
    throw new CouponError(
      'COUPON_INVALID_FORMAT',
      'Coupon code must be exactly 6 uppercase alphanumeric characters.'
    );
  }

  const db = getDbOrThrow(dbOverride);
  const now = new Date().toISOString();
  const doc = {
    code: normalizedCode,
    discountType,
    discountValue: Number(discountValue),
    minimumOrderAmount: Number(minimumOrderAmount || 0),
    maximumDiscount: Number(maximumDiscount || 0),
    startsAt,
    expiresAt: expiresAt || new Date(Date.now() + 30 * 86400 * 1000).toISOString(),
    maximumRedemptions: Number(maximumRedemptions || 1),
    maximumRedemptionsPerUser: Number(maximumRedemptionsPerUser || 1),
    redemptionCount: 0,
    active: Boolean(active),
    applicableTo,
    eligibleUids: Array.isArray(eligibleUids) ? eligibleUids : [],
    createdAt: now,
  };

  await db.collection('coupons').doc(normalizedCode).set(doc);
  return doc;
};

/**
 * Validates a 6-character coupon code server-side, checks expiry, limits,
 * eligibility, minimum order amount, and 10% gross margin viability.
 */
export const validateCouponForOrder = async (
  { code, uid, credits, isPack = false },
  { db: dbOverride, now = new Date() } = {}
) => {
  const normalizedCode = normalizeCouponCode(code);
  if (!COUPON_REGEX.test(normalizedCode)) {
    throw new CouponError(
      'COUPON_INVALID_FORMAT',
      'Coupon code must be 6 uppercase alphanumeric characters.'
    );
  }

  const db = getDbOrThrow(dbOverride);
  const couponSnap = await db.collection('coupons').doc(normalizedCode).get();

  if (!couponSnap.exists) {
    throw new CouponError('COUPON_NOT_FOUND', 'Coupon code is not valid.', 404);
  }

  const coupon = couponSnap.data();

  if (!coupon.active) {
    throw new CouponError('COUPON_INACTIVE', 'This coupon is currently inactive.');
  }

  const nowMs = now.getTime();
  if (coupon.startsAt && new Date(coupon.startsAt).getTime() > nowMs) {
    throw new CouponError('COUPON_NOT_STARTED', 'This coupon is not active yet.');
  }

  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < nowMs) {
    throw new CouponError('COUPON_EXPIRED', 'This coupon has expired.');
  }

  if (
    typeof coupon.maximumRedemptions === 'number' &&
    Number(coupon.redemptionCount || 0) >= coupon.maximumRedemptions
  ) {
    throw new CouponError(
      'COUPON_LIMIT_REACHED',
      'This coupon has reached its maximum total redemptions.'
    );
  }

  if (
    Array.isArray(coupon.eligibleUids) &&
    coupon.eligibleUids.length > 0 &&
    !coupon.eligibleUids.includes(uid)
  ) {
    throw new CouponError(
      'COUPON_NOT_ELIGIBLE',
      'Your account is not eligible for this coupon.'
    );
  }

  if (coupon.applicableTo === 'PACKS' && !isPack) {
    throw new CouponError(
      'COUPON_NOT_APPLICABLE',
      'This coupon applies only to predefined credit packs.'
    );
  }
  if (coupon.applicableTo === 'CUSTOM' && isPack) {
    throw new CouponError(
      'COUPON_NOT_APPLICABLE',
      'This coupon applies only to custom credit purchases.'
    );
  }

  // Check per-user redemption limit
  const userRedemptionsSnap = await db
    .collection('couponRedemptions')
    .where('uid', '==', uid)
    .get();
  const userCouponCount = userRedemptionsSnap.docs
    .map((d) => d.data())
    .filter((r) => r.couponCode === normalizedCode).length;

  if (
    typeof coupon.maximumRedemptionsPerUser === 'number' &&
    userCouponCount >= coupon.maximumRedemptionsPerUser
  ) {
    throw new CouponError(
      'COUPON_USER_LIMIT_REACHED',
      'You have already used this coupon the maximum number of times.'
    );
  }

  const config = getPricingConfig();
  const baseQuote = calculateCheckoutQuote({ credits }, config);

  if (baseQuote.baseAmountINR < Number(coupon.minimumOrderAmount || 0)) {
    throw new CouponError(
      'COUPON_MIN_ORDER_NOT_MET',
      `Minimum order amount of ₹${coupon.minimumOrderAmount} is required for this coupon.`
    );
  }

  const afterBulk = Number((baseQuote.baseAmountINR - baseQuote.bulkDiscountINR).toFixed(2));
  let rawDiscount = 0;

  if (coupon.discountType === 'PERCENTAGE') {
    rawDiscount = Number((afterBulk * (Number(coupon.discountValue) / 100)).toFixed(2));
  } else {
    rawDiscount = Number(coupon.discountValue || 0);
  }

  if (coupon.maximumDiscount > 0) {
    rawDiscount = Math.min(rawDiscount, Number(coupon.maximumDiscount));
  }
  rawDiscount = Math.min(rawDiscount, afterBulk);

  const finalQuote = calculateCheckoutQuote(
    {
      credits,
      couponDiscountINR: rawDiscount,
      couponCode: normalizedCode,
    },
    config
  );

  if (!finalQuote.marginViable) {
    throw new CouponError(
      'COUPON_MARGIN_VIOLATION',
      'This coupon cannot be applied to this order because it reduces the projected margin below the minimum threshold.'
    );
  }

  return {
    coupon: {
      code: normalizedCode,
      discountType: coupon.discountType,
      discountValue: coupon.discountValue,
    },
    quote: finalQuote,
  };
};
