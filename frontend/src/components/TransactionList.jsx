import { Link } from 'react-router-dom';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Clock,
  RotateCcw,
} from 'lucide-react';
import GlassCard from './GlassCard';

const TYPE_LABELS = {
  FREE_TRIAL: 'Free Trial Credits',
  PURCHASE: 'Credit Purchase',
  PROMOTIONAL_BONUS: 'Promotional Bonus',
  COUPON_BONUS: 'Coupon Bonus',
  SCAN_USAGE: 'AI Scan Usage',
  REFUND: 'Credit Refund',
  ADMIN_ADJUSTMENT: 'Account Adjustment',
};

const STATUS_BADGE = {
  SUCCESS: 'border-[var(--safe)]/30 bg-[var(--safe)]/10 text-[var(--safe)]',
  PENDING: 'border-[var(--medium)]/30 bg-[var(--medium)]/10 text-[var(--medium)]',
  FAILED: 'border-[var(--high)]/30 bg-[var(--high)]/10 text-[var(--high)]',
  REFUNDED: 'border-[var(--primary)]/30 bg-[var(--primary)]/10 text-[var(--primary)]',
};

export default function TransactionList({
  transactions = [],
  emptyMessage = 'No credit transactions match the current filters.',
  loading = false,
}) {
  if (loading) {
    return (
      <GlassCard className="p-5 space-y-3">
        {[1, 2, 3].map((idx) => (
          <div
            key={idx}
            className="h-14 animate-pulse rounded-xl bg-[var(--surface-elevated)]/70"
          />
        ))}
      </GlassCard>
    );
  }

  if (!transactions.length) {
    return (
      <GlassCard className="p-8 text-center text-sm text-[var(--text-secondary)]">
        {emptyMessage}
      </GlassCard>
    );
  }

  return (
    <GlassCard className="overflow-hidden">
      <div className="divide-y divide-[var(--border)]">
        {transactions.map((tx) => {
          const credits = Number(tx.credits || 0);
          const isPositive = credits >= 0;
          const status = tx.status || (tx.type === 'REFUND' ? 'REFUNDED' : 'SUCCESS');
          const isRefund = tx.type === 'REFUND' || status === 'REFUNDED';
          const statusClass = STATUS_BADGE[status] || STATUS_BADGE.SUCCESS;
          const balanceAfter =
            tx.balanceAfter !== undefined && tx.balanceAfter !== null
              ? Number(tx.balanceAfter)
              : null;
          const balanceBefore =
            tx.balanceBefore !== undefined && tx.balanceBefore !== null
              ? Number(tx.balanceBefore)
              : balanceAfter !== null
              ? balanceAfter - credits
              : null;

          const relatedScanId =
            tx.scanId ||
            (String(tx.referenceId || '').startsWith('scan_') ? tx.referenceId : null);
          const relatedOrderId =
            tx.orderId ||
            (String(tx.referenceId || '').startsWith('ord_') ? tx.referenceId : null);

          return (
            <div
              key={tx.transactionId}
              className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 text-sm hover:bg-[var(--surface-elevated)]/30 transition-colors"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div
                  className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${
                    isRefund
                      ? 'border-[var(--primary)]/30 bg-[var(--primary)]/10 text-[var(--primary)]'
                      : isPositive
                      ? 'border-[var(--safe)]/30 bg-[var(--safe)]/10 text-[var(--safe)]'
                      : 'border-[var(--high)]/30 bg-[var(--high)]/10 text-[var(--high)]'
                  }`}
                >
                  {isRefund ? (
                    <RotateCcw className="h-4 w-4" />
                  ) : isPositive ? (
                    <ArrowDownLeft className="h-4 w-4" />
                  ) : (
                    <ArrowUpRight className="h-4 w-4" />
                  )}
                </div>

                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-[var(--text-primary)]">
                      {tx.description || TYPE_LABELS[tx.type] || tx.type}
                    </p>
                    <span
                      className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide ${statusClass}`}
                    >
                      {status}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[var(--text-secondary)]">
                    <span className="rounded bg-[var(--surface-elevated)] px-1.5 py-0.5 font-mono text-[10px] text-[var(--text-primary)]">
                      {TYPE_LABELS[tx.type] || tx.type}
                    </span>
                    <span className="font-mono text-[11px] text-[var(--text-secondary)]">
                      ID: {tx.transactionId}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {tx.createdAt ? new Date(tx.createdAt).toLocaleString() : '—'}
                    </span>
                    {relatedScanId ? (
                      <Link
                        to={`/history/${relatedScanId}`}
                        className="font-mono text-[11px] text-[var(--primary)] hover:underline"
                      >
                        Scan: {relatedScanId}
                      </Link>
                    ) : null}
                    {relatedOrderId ? (
                      <Link
                        to={`/checkout/${relatedOrderId}`}
                        className="font-mono text-[11px] text-[var(--primary)] hover:underline"
                      >
                        Order: {relatedOrderId}
                      </Link>
                    ) : null}
                  </div>
                </div>
              </div>

              <div className="sm:text-right shrink-0 pl-12 sm:pl-0">
                <p
                  className={`text-base font-bold tabular-nums ${
                    isRefund
                      ? 'text-[var(--primary)]'
                      : isPositive
                      ? 'text-[var(--safe)]'
                      : 'text-[var(--high)]'
                  }`}
                >
                  {isPositive ? `+${credits}` : credits} Credits
                </p>
                <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                  {balanceBefore !== null && balanceAfter !== null
                    ? `Prev: ${balanceBefore} → New: ${balanceAfter}`
                    : balanceAfter !== null
                    ? `New Bal: ${balanceAfter}`
                    : '—'}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </GlassCard>
  );
}
