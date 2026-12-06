import { getPricingConfig } from '../config/pricing.js';

const roundCurrency = (val) => Number(Number(val || 0).toFixed(6));

/**
 * Computes token API cost, image processing cost, allocated infrastructure & payment fee costs,
 * 15% target gross profit margin price (creditsToCharge = max(1, ceil(totalCostINR / 0.85))),
 * and margin monitoring metrics (10%–20% range).
 */
export const calculateScanCreditCost = (
  {
    scanType = 'message',
    model = 'gemini-flash-latest',
    usageMetadata = null,
    paymentProcessingFeeINR = 0,
    hasImage = false,
  },
  config = getPricingConfig()
) => {
  const toolConfig = config.tools[scanType] || config.tools.message;
  const modelRates =
    config.modelRatesUSDPerMillion[model] || config.modelRatesUSDPerMillion.default;

  const hasLiveUsage =
    usageMetadata &&
    (typeof usageMetadata.promptTokenCount === 'number' ||
      typeof usageMetadata.candidatesTokenCount === 'number');

  const inputTokens = hasLiveUsage
    ? Math.max(0, Number(usageMetadata.promptTokenCount || 0))
    : toolConfig.estimatedTokens.inputTokens;

  const outputTokens = hasLiveUsage
    ? Math.max(0, Number(usageMetadata.candidatesTokenCount || 0))
    : toolConfig.estimatedTokens.outputTokens;

  const thinkingTokens = hasLiveUsage
    ? Math.max(0, Number(usageMetadata.thoughtsTokenCount || 0))
    : toolConfig.estimatedTokens.thinkingTokens || 0;

  const apiCostUSD =
    (inputTokens / 1_000_000) * modelRates.inputPer1M +
    (outputTokens / 1_000_000) * modelRates.outputPer1M +
    (thinkingTokens / 1_000_000) * (modelRates.thinkingPer1M ?? modelRates.outputPer1M);

  const apiCostINR = apiCostUSD * config.usdToInrRate;

  const infra = config.infrastructureEstimatesINR;
  const imageCostINR =
    scanType === 'screenshot' || hasImage
      ? Number(infra.imageProcessingPerRequest || 0)
      : 0;

  const infrastructureCostINR =
    infra.renderBackendPerRequest +
    infra.firebasePerRequest +
    infra.vercelFrontendPerRequest +
    infra.operationalBufferPerRequest;

  const targetMargin = Number(config.targetGrossMargin ?? 0.15);
  const minMargin = Number(config.minGrossMargin ?? 0.1);
  const explicitFeeINR = Math.max(0, Number(paymentProcessingFeeINR || 0));

  const baseCostBeforeFeeINR = apiCostINR + imageCostINR + infrastructureCostINR;
  const preliminaryPriceINR = baseCostBeforeFeeINR / (1 - targetMargin);
  const preliminaryCredits = Math.max(1, Math.ceil(preliminaryPriceINR));

  const paymentFeeAllocationINR =
    explicitFeeINR > 0
      ? explicitFeeINR
      : preliminaryCredits * Number(config.paymentGatewayFeePercent || 0);

  const totalCostINR = baseCostBeforeFeeINR + paymentFeeAllocationINR;

  // Target 15% gross profit margin: requiredPriceINR = totalCostINR / (1 - 0.15) = totalCostINR / 0.85
  const requiredPriceINR = totalCostINR / (1 - targetMargin);
  const creditsToCharge = Math.max(1, Math.ceil(requiredPriceINR));

  // GST is separate and never counts as revenue
  const revenueBeforeGSTINR = creditsToCharge * Number(config.creditValueINR || 1);
  const grossProfitINR = revenueBeforeGSTINR - totalCostINR;
  const grossProfitMarginPercent =
    revenueBeforeGSTINR > 0
      ? Number(((grossProfitINR / revenueBeforeGSTINR) * 100).toFixed(2))
      : 0;
  const belowMinMargin = grossProfitMarginPercent < minMargin * 100;

  return {
    operationType: scanType,
    scanType,
    model,
    pricingVersion: config.pricingVersion,
    usdToInrRate: config.usdToInrRate,
    isEstimated: !hasLiveUsage,
    tokenUsage: {
      inputTokens,
      outputTokens,
      thinkingTokens,
      totalTokens: inputTokens + outputTokens + thinkingTokens,
    },
    apiCostUSD: roundCurrency(apiCostUSD),
    apiCostINR: roundCurrency(apiCostINR),
    imageProcessingCostINR: roundCurrency(imageCostINR),
    infrastructureCostINR: roundCurrency(infrastructureCostINR),
    paymentFeeAllocationINR: roundCurrency(paymentFeeAllocationINR),
    totalCostINR: roundCurrency(totalCostINR),
    requiredPriceINR: roundCurrency(requiredPriceINR),
    creditsToCharge,
    revenueBeforeGSTINR: roundCurrency(revenueBeforeGSTINR),
    grossProfitINR: roundCurrency(grossProfitINR),
    grossProfitMarginPercent,
    targetMarginPercent: Number((targetMargin * 100).toFixed(2)),
    minMarginPercent: Number((minMargin * 100).toFixed(2)),
    belowMinMargin,
  };
};

/**
 * Returns tool-wise estimated credit charges for public pricing & pre-scan display.
 */
export const getToolEstimatedPricing = (
  model = 'gemini-flash-latest',
  config = getPricingConfig()
) => {
  return Object.values(config.tools).map((tool) => {
    const cost = calculateScanCreditCost(
      {
        scanType: tool.id,
        model,
        usageMetadata: null,
        hasImage: tool.id === 'screenshot',
      },
      config
    );
    return {
      id: tool.id,
      name: tool.name,
      status: tool.status,
      estimatedCredits: cost.creditsToCharge,
      estimatedTotalCostINR: cost.totalCostINR,
      requiredPriceINR: cost.requiredPriceINR,
      assumedTokens: cost.tokenUsage,
      isEstimated: true,
    };
  });
};
