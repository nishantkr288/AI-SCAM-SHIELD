import { CheckCircle, Sparkles } from 'lucide-react';
import GlassCard from './GlassCard';
import PrimaryButton from './PrimaryButton';
import SecondaryButton from './SecondaryButton';
import { calculateGstBreakdown, formatINR } from '../config/pricing';

export default function CreditPackCard({
  pack,
  gstRate = 0.18,
  bulkTiers,
  featured = false,
  onSelect,
  disabled = false,
  actionLabel = 'Buy Credits',
}) {
  const breakdown = calculateGstBreakdown(pack.credits, gstRate, bulkTiers);
  const ButtonComponent = featured ? PrimaryButton : SecondaryButton;

  return (
    <GlassCard
      hover
      className={`relative flex flex-col justify-between p-6 sm:p-7 ${
        featured ? 'border-[var(--primary)]/45 ring-1 ring-[var(--primary)]/20' : ''
      }`}
    >
      <div>
        <div className="flex items-center justify-between gap-2 mb-4">
          <h3 className="text-lg font-bold text-[var(--text-primary)]">
            {pack.name}
          </h3>
          {featured && (
            <span className="inline-flex items-center gap-1 rounded-full border border-[var(--primary)]/35 bg-[var(--primary)]/12 px-2.5 py-0.5 text-[11px] font-semibold text-[var(--primary)]">
              <Sparkles className="h-3 w-3" />
              <span>Popular</span>
            </span>
          )}
        </div>

        <div className="flex items-baseline gap-1.5">
          <span className="text-3xl sm:text-4xl font-extrabold text-[var(--text-primary)] tabular-nums">
            {breakdown.totalCredits}
          </span>
          <span className="text-sm font-semibold text-[var(--primary)]">
            Total Credits
          </span>
        </div>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          {breakdown.baseCredits} base
          {breakdown.bonusCredits > 0
            ? ` + ${breakdown.bonusCredits} bonus (${breakdown.bonusPercent}%)`
            : ''}{' '}
          • One-time purchase
        </p>

        <div className="mt-5 space-y-2 border-t border-[var(--border)] pt-4 text-sm">
          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span>Original Base Amount</span>
            <span className="font-medium text-[var(--text-primary)] tabular-nums">
              {formatINR(breakdown.baseAmountINR)}
            </span>
          </div>

          {breakdown.bulkDiscountINR > 0 && (
            <div className="flex items-center justify-between text-[var(--safe)] text-xs">
              <span>Bulk Discount ({breakdown.bulkDiscountPercent}%)</span>
              <span className="font-semibold tabular-nums">
                -{formatINR(breakdown.bulkDiscountINR)}
              </span>
            </div>
          )}

          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span>Taxable Amount</span>
            <span className="font-medium text-[var(--text-primary)] tabular-nums">
              {formatINR(breakdown.taxableAmountINR)}
            </span>
          </div>

          <div className="flex items-center justify-between text-[var(--text-secondary)]">
            <span>GST ({Math.round(gstRate * 100)}%)</span>
            <span className="font-medium text-[var(--text-primary)] tabular-nums">
              {formatINR(breakdown.gstAmountINR)}
            </span>
          </div>

          <div className="flex items-center justify-between border-t border-[var(--border)] pt-2 font-bold text-[var(--text-primary)]">
            <span>Total Payable</span>
            <span className="text-[var(--primary)] tabular-nums">
              {formatINR(breakdown.totalPayableINR)}
            </span>
          </div>
        </div>

        <ul className="mt-4 space-y-1.5 text-xs text-[var(--text-secondary)]">
          <li className="flex items-center gap-2">
            <CheckCircle className="h-3.5 w-3.5 text-[var(--safe)] shrink-0" />
            <span>1 base credit = ₹1 value</span>
          </li>
          <li className="flex items-center gap-2">
            <CheckCircle className="h-3.5 w-3.5 text-[var(--safe)] shrink-0" />
            <span>No monthly subscription</span>
          </li>
        </ul>
      </div>

      <div className="mt-6">
        <ButtonComponent
          className="w-full"
          disabled={disabled}
          onClick={() => onSelect?.(pack, breakdown)}
        >
          <span>{actionLabel}</span>
        </ButtonComponent>
      </div>
    </GlassCard>
  );
}
