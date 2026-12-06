import { useState } from 'react';
import { Calculator } from 'lucide-react';
import GlassCard from './GlassCard';
import { calculateGstBreakdown, formatINR } from '../config/pricing';

export default function PricingCalculator({ gstRate = 0.18 }) {
  const [credits, setCredits] = useState(250);
  const breakdown = calculateGstBreakdown(credits, gstRate);

  return (
    <GlassCard className="p-6 sm:p-8">
      <div className="flex items-center gap-3 mb-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--primary)]/30 bg-[var(--primary)]/12 text-[var(--primary)]">
          <Calculator className="h-5 w-5" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-[var(--text-primary)]">
            Credit &amp; GST Calculator
          </h3>
          <p className="text-xs text-[var(--text-secondary)]">
            1 Credit = ₹1 • GST ({Math.round(gstRate * 100)}%) is added separately at checkout
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2 items-center">
        <div>
          <div className="flex items-center justify-between mb-2">
            <label
              htmlFor="credit-calc-input"
              className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
            >
              Credits to Purchase
            </label>
            <span className="text-sm font-bold text-[var(--primary)] tabular-nums">
              {breakdown.credits} Credits
            </span>
          </div>

          <input
            id="credit-calc-range"
            type="range"
            min={10}
            max={1000}
            step={10}
            value={credits}
            onChange={(e) => setCredits(Number(e.target.value))}
            className="w-full accent-[#00D4FF] cursor-pointer"
          />

          <input
            id="credit-calc-input"
            type="number"
            min={1}
            max={10000}
            value={credits}
            onChange={(e) => setCredits(Math.max(0, Number(e.target.value)))}
            className="mt-3 w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-4 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none tabular-nums"
          />
        </div>

        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/70 p-4 space-y-2.5 text-sm">
          <div className="flex justify-between text-[var(--text-secondary)]">
            <span>Base Amount ({breakdown.credits} × ₹1)</span>
            <span className="font-semibold text-[var(--text-primary)] tabular-nums">
              {formatINR(breakdown.baseAmountINR)}
            </span>
          </div>
          <div className="flex justify-between text-[var(--text-secondary)]">
            <span>GST ({Math.round(gstRate * 100)}%)</span>
            <span className="font-semibold text-[var(--text-primary)] tabular-nums">
              {formatINR(breakdown.gstAmountINR)}
            </span>
          </div>
          <div className="flex justify-between border-t border-[var(--border)] pt-2.5 text-base font-bold text-[var(--text-primary)]">
            <span>Total Payable</span>
            <span className="text-[var(--primary)] tabular-nums">
              {formatINR(breakdown.totalPayableINR)}
            </span>
          </div>
        </div>
      </div>
    </GlassCard>
  );
}
