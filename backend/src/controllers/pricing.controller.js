import { getGeminiConfigStatus } from '../config/env.js';
import { calculatePackPricing, getPricingConfig } from '../config/pricing.js';
import { getToolEstimatedPricing } from '../services/creditCostService.js';

export const getPublicPricing = (_req, res) => {
  const config = getPricingConfig();
  const { model } = getGeminiConfigStatus();

  const packs = config.creditPacks.map((pack) => ({
    id: pack.id,
    name: pack.name,
    ...calculatePackPricing(pack.credits, config),
    purchaseType: 'ONE_TIME',
  }));

  const tools = getToolEstimatedPricing(model, config);

  res.status(200).json({
    success: true,
    data: {
      pricingVersion: config.pricingVersion,
      currency: config.currency,
      creditValueINR: config.creditValueINR,
      gstRate: config.gstRate,
      targetGrossMargin: config.targetGrossMargin,
      freeTrialCredits: config.freeTrialCredits,
      minPurchaseCredits: config.minPurchaseCredits,
      maxPurchaseCredits: config.maxPurchaseCredits,
      bulkOfferTiers: config.bulkOfferTiers,
      model,
      packs,
      tools,
    },
    timestamp: new Date().toISOString(),
  });
};
