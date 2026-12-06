import { env } from './env.js';

export const PRICING_VERSION = '2026-phase6-v2';
export const CREDIT_VALUE_INR = 1; // 1 credit = ₹1
export const MIN_GROSS_MARGIN = 0.1; // 10% minimum allowed gross margin
export const TARGET_GROSS_MARGIN = 0.15; // 15% target gross margin -> requiredRevenue = totalCost / 0.85
export const PREFERRED_GROSS_MARGIN = 0.2; // 20% preferred gross margin
export const FREE_TRIAL_CREDITS = 10;

export const ASSISTANT_LIMITS = {
  maxInputTokens: 2500,
  maxOutputTokens: 800,
  maxImageBytes: 5 * 1024 * 1024,
  maxHistoryTurns: 4,
  maxHistoryCharsPerTurn: 400,
};

export const getPricingConfig = () => ({
  pricingVersion: PRICING_VERSION,
  currency: 'INR',
  creditValueINR: CREDIT_VALUE_INR,
  gstRate: env.GST_RATE,
  usdToInrRate: env.USD_TO_INR_RATE,
  minGrossMargin: MIN_GROSS_MARGIN,
  targetGrossMargin: TARGET_GROSS_MARGIN,
  preferredGrossMargin: PREFERRED_GROSS_MARGIN,
  assistantLimits: ASSISTANT_LIMITS,
  freeTrialCredits: FREE_TRIAL_CREDITS,

  minPurchaseCredits: 10,
  maxPurchaseCredits: 100000,

  /**
   * Conservative estimated future service cost per delivered credit in INR.
   * Used for margin viability checks when evaluating discounts & bonus credits.
   * Marked as an estimate and configurable.
   */
  estimatedCostPerCreditINR: 0.72,
  paymentGatewayFeePercent: 0, // Configurable gateway fee % (0 when UPI P2P / zero-MDR)

  /**
   * Configurable Gemini model pricing (USD per 1M tokens).
   */
  modelRatesUSDPerMillion: {
    'gemini-3.8-flash': {
      inputPer1M: 0.75,
      outputPer1M: 3.75,
      thinkingPer1M: 3.75,
    },
    'gemini-flash-latest': {
      inputPer1M: 0.3,
      outputPer1M: 2.5,
      thinkingPer1M: 2.5,
    },
    'gemini-flash-lite-latest': {
      inputPer1M: 0.1,
      outputPer1M: 0.4,
      thinkingPer1M: 0.4,
    },
    'gemini-2.5-flash': {
      inputPer1M: 0.3,
      outputPer1M: 2.5,
      thinkingPer1M: 2.5,
    },
    'gemini-3.5-flash-lite': {
      inputPer1M: 0.1,
      outputPer1M: 0.4,
      thinkingPer1M: 0.4,
    },
    'gemini-3.1-flash-lite': {
      inputPer1M: 0.1,
      outputPer1M: 0.4,
      thinkingPer1M: 0.4,
    },
    default: {
      inputPer1M: 0.3,
      outputPer1M: 2.5,
      thinkingPer1M: 2.5,
    },
  },

  /**
   * Estimated per-request infrastructure, image processing & operational cost allocations in INR.
   */
  infrastructureEstimatesINR: {
    renderBackendPerRequest: 0.08,
    firebasePerRequest: 0.05,
    vercelFrontendPerRequest: 0.02,
    operationalBufferPerRequest: 0.05,
    imageProcessingPerRequest: 0.05,
  },

  /**
   * Configurable predefined credit packs.
   */
  creditPacks: [
    {
      id: 'starter',
      name: 'Starter',
      credits: 100,
      baseAmountINR: 100,
    },
    {
      id: 'popular',
      name: 'Popular',
      credits: 250,
      baseAmountINR: 250,
    },
    {
      id: 'pro',
      name: 'Pro',
      credits: 500,
      baseAmountINR: 500,
    },
  ],

  /**
   * Configurable bulk purchase offer tiers.
   */
  bulkOfferTiers: [
    { minAmountINR: 2000, discountPercent: 10, bonusPercent: 12, enabled: true },
    { minAmountINR: 1000, discountPercent: 8, bonusPercent: 8, enabled: true },
    { minAmountINR: 500, discountPercent: 5, bonusPercent: 5, enabled: true },
    { minAmountINR: 250, discountPercent: 3, bonusPercent: 2, enabled: true },
    { minAmountINR: 100, discountPercent: 0, bonusPercent: 0, enabled: true },
  ],

  /**
   * Tool-wise pricing configuration & conservative token estimates.
   */
  tools: {
    message: {
      id: 'message',
      name: 'Message Scanner',
      status: 'available',
      estimatedTokens: { inputTokens: 850, outputTokens: 450, thinkingTokens: 0 },
      minimumReserveCredits: 1,
    },
    email: {
      id: 'email',
      name: 'Email Scanner',
      status: 'available',
      estimatedTokens: { inputTokens: 1400, outputTokens: 550, thinkingTokens: 0 },
      minimumReserveCredits: 1,
    },
    url: {
      id: 'url',
      name: 'URL Scanner',
      status: 'available',
      estimatedTokens: { inputTokens: 900, outputTokens: 450, thinkingTokens: 0 },
      minimumReserveCredits: 1,
    },
    screenshot: {
      id: 'screenshot',
      name: 'Screenshot Scanner',
      status: 'available',
      estimatedTokens: { inputTokens: 2200, outputTokens: 600, thinkingTokens: 0 },
      minimumReserveCredits: 2,
    },
    assistant: {
      id: 'assistant',
      name: 'AI Safety Assistant',
      status: 'available',
      estimatedTokens: { inputTokens: 1200, outputTokens: 600, thinkingTokens: 0 },
      minimumReserveCredits: 1,
    },
  },
});

const round2 = (n) => Number(Number(n || 0).toFixed(2));

export const getBulkOfferForAmount = (baseAmountINR, config = getPricingConfig()) => {
  const sorted = [...(config.bulkOfferTiers || [])]
    .filter((t) => t.enabled !== false)
    .sort((a, b) => b.minAmountINR - a.minAmountINR);

  const match = sorted.find((t) => baseAmountINR >= t.minAmountINR);
  return match || { minAmountINR: 0, discountPercent: 0, bonusPercent: 0, enabled: true };
};

/**
 * Evaluates whether an order with discounts and bonus credits maintains the
 * target 10% gross profit margin before GST.
 */
export const evaluateOfferViability = (
  { baseCredits, bonusCredits = 0, discountedBaseINR },
  config = getPricingConfig()
) => {
  const totalCredits = baseCredits + bonusCredits;
  const serviceCostINR = round2(totalCredits * config.estimatedCostPerCreditINR);
  const gatewayFeeINR = round2(
    discountedBaseINR * (config.paymentGatewayFeePercent || 0)
  );
  const totalBusinessCostINR = round2(serviceCostINR + gatewayFeeINR);
  const minAllowedMargin = config.minGrossMargin ?? config.targetGrossMargin ?? 0.1;
  const requiredRevenueBeforeGST = round2(
    totalBusinessCostINR / (1 - minAllowedMargin)
  );

  const viable = discountedBaseINR >= requiredRevenueBeforeGST;
  const projectedMargin =
    discountedBaseINR > 0
      ? round2((discountedBaseINR - totalBusinessCostINR) / discountedBaseINR)
      : 0;

  return {
    viable,
    totalCredits,
    estimatedServiceCostINR: serviceCostINR,
    gatewayFeeINR,
    totalBusinessCostINR,
    requiredRevenueBeforeGST,
    revenueBeforeGST: discountedBaseINR,
    projectedMargin,
    targetMargin: config.targetGrossMargin,
  };
};

/**
 * Full deterministic checkout quote calculation:
 * 1. Base amount = credits * ₹1
 * 2. Bulk discount
 * 3. Coupon discount
 * 4. Discounted taxable amount
 * 5. GST on discounted taxable amount (never counted as profit)
 * 6. Total payable = discountedBase + GST
 */
export const calculateCheckoutQuote = (
  { credits, couponDiscountINR = 0, couponCode = null },
  config = getPricingConfig()
) => {
  const safeCredits = Math.max(0, Math.floor(Number(credits) || 0));
  const baseAmountINR = round2(safeCredits * config.creditValueINR);
  const bulkOffer = getBulkOfferForAmount(baseAmountINR, config);

  const bulkDiscountINR = round2(
    baseAmountINR * (bulkOffer.discountPercent / 100)
  );
  const bonusCredits = Math.floor(safeCredits * (bulkOffer.bonusPercent / 100));

  const afterBulkINR = round2(Math.max(0, baseAmountINR - bulkDiscountINR));
  const safeCouponDiscountINR = round2(
    Math.min(afterBulkINR, Math.max(0, Number(couponDiscountINR) || 0))
  );

  const taxableAmountINR = round2(Math.max(0, afterBulkINR - safeCouponDiscountINR));
  const gstAmountINR = round2(taxableAmountINR * config.gstRate);
  const totalPayableINR = round2(taxableAmountINR + gstAmountINR);
  const totalCredits = safeCredits + bonusCredits;

  const marginCheck = evaluateOfferViability(
    {
      baseCredits: safeCredits,
      bonusCredits,
      discountedBaseINR: taxableAmountINR,
    },
    config
  );

  return {
    currency: config.currency,
    pricingVersion: config.pricingVersion,
    baseCredits: safeCredits,
    bonusCredits,
    totalCredits,
    baseAmountINR,
    bulkDiscountPercent: bulkOffer.discountPercent,
    bonusPercent: bulkOffer.bonusPercent,
    bulkDiscountINR,
    couponCode: couponCode || null,
    couponDiscountINR: safeCouponDiscountINR,
    taxableAmountINR,
    gstRate: config.gstRate,
    gstAmountINR,
    totalPayableINR,
    marginViable: marginCheck.viable,
    marginEvaluation: marginCheck,
  };
};

/**
 * Simple pack pricing helper (with bulk offer applied consistently).
 */
export const calculatePackPricing = (credits, config = getPricingConfig()) => {
  return calculateCheckoutQuote({ credits }, config);
};
