export const DEFAULT_GST_RATE = 0.18;
export const CREDIT_VALUE_INR = 1;
export const FREE_TRIAL_CREDITS = 10;
export const MIN_PURCHASE_CREDITS = 10;
export const MAX_PURCHASE_CREDITS = 100000;

export const DEFAULT_CREDIT_PACKS = [
  { id: 'starter', name: 'Starter', credits: 100 },
  { id: 'popular', name: 'Popular', credits: 250 },
  { id: 'pro', name: 'Pro', credits: 500 },
];

export const DEFAULT_BULK_TIERS = [
  { minAmountINR: 2000, discountPercent: 10, bonusPercent: 12, enabled: true },
  { minAmountINR: 1000, discountPercent: 8, bonusPercent: 8, enabled: true },
  { minAmountINR: 500, discountPercent: 5, bonusPercent: 5, enabled: true },
  { minAmountINR: 250, discountPercent: 3, bonusPercent: 2, enabled: true },
  { minAmountINR: 100, discountPercent: 0, bonusPercent: 0, enabled: true },
];

export const formatINR = (amount) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: Number(amount || 0) % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(Number(amount || 0));

const round2 = (n) => Number(Number(n || 0).toFixed(2));

export const getBulkTierForCredits = (
  credits,
  tiers = DEFAULT_BULK_TIERS
) => {
  const baseAmount = Math.max(0, Math.floor(Number(credits) || 0)) * CREDIT_VALUE_INR;
  const sorted = [...tiers]
    .filter((t) => t.enabled !== false)
    .sort((a, b) => b.minAmountINR - a.minAmountINR);

  return (
    sorted.find((t) => baseAmount >= t.minAmountINR) || {
      minAmountINR: 0,
      discountPercent: 0,
      bonusPercent: 0,
    }
  );
};

export const calculateGstBreakdown = (
  credits,
  gstRate = DEFAULT_GST_RATE,
  tiers = DEFAULT_BULK_TIERS
) => {
  const safeCredits = Math.max(0, Math.floor(Number(credits) || 0));
  const baseAmountINR = round2(safeCredits * CREDIT_VALUE_INR);
  const tier = getBulkTierForCredits(safeCredits, tiers);
  const bulkDiscountINR = round2(baseAmountINR * (tier.discountPercent / 100));
  const bonusCredits = Math.floor(safeCredits * (tier.bonusPercent / 100));
  const taxableAmountINR = round2(Math.max(0, baseAmountINR - bulkDiscountINR));
  const gstAmountINR = round2(taxableAmountINR * gstRate);
  const totalPayableINR = round2(taxableAmountINR + gstAmountINR);

  return {
    credits: safeCredits,
    baseCredits: safeCredits,
    bonusCredits,
    totalCredits: safeCredits + bonusCredits,
    bulkDiscountPercent: tier.discountPercent,
    bonusPercent: tier.bonusPercent,
    baseAmountINR,
    bulkDiscountINR,
    taxableAmountINR,
    gstRate,
    gstAmountINR,
    totalPayableINR,
  };
};
