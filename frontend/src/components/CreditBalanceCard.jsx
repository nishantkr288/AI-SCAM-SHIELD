import { Link } from 'react-router-dom';
import { Coins, PlusCircle } from 'lucide-react';
import GlassCard from './GlassCard';
import PrimaryButton from './PrimaryButton';

export default function CreditBalanceCard({
  balance = 0,
  totalPurchased = 0,
  totalBonus = 0,
  totalUsed = 0,
  loading = false,
  buyLabel = 'Buy Credits',
}) {
  return (
    <GlassCard className="p-6 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Credit Balance
          </p>
          <p className="mt-2 text-3xl sm:text-4xl font-extrabold text-[var(--text-primary)] tabular-nums">
            {loading ? '...' : balance}{' '}
            <span className="text-sm font-semibold text-[var(--primary)]">
              Credits
            </span>
          </p>
          <p className="mt-1 text-xs text-[var(--text-secondary)]">
            1 Credit = ₹1 value • No monthly subscription
          </p>
        </div>

        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--primary)]/30 bg-[var(--primary)]/12 text-[var(--primary)]">
          <Coins className="h-5 w-5" />
        </div>
      </div>

      <div className="mt-5 grid grid-cols-3 gap-3 border-t border-[var(--border)] pt-4 text-xs">
        <div>
          <span className="text-[var(--text-secondary)]">Purchased</span>
          <p className="mt-0.5 font-bold text-[var(--text-primary)] tabular-nums">
            {totalPurchased}
          </p>
        </div>
        <div>
          <span className="text-[var(--text-secondary)]">Bonus</span>
          <p className="mt-0.5 font-bold text-[var(--safe)] tabular-nums">
            {totalBonus}
          </p>
        </div>
        <div>
          <span className="text-[var(--text-secondary)]">Consumed</span>
          <p className="mt-0.5 font-bold text-[var(--text-primary)] tabular-nums">
            {totalUsed}
          </p>
        </div>
      </div>

      <div className="mt-5">
        <Link to="/pricing">
          <PrimaryButton size="sm" className="w-full">
            <PlusCircle className="h-4 w-4" />
            <span>{buyLabel}</span>
          </PrimaryButton>
        </Link>
      </div>
    </GlassCard>
  );
}
