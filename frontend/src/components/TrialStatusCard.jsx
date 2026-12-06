import { CheckCircle, Gift, MailWarning } from 'lucide-react';
import GlassCard from './GlassCard';

export default function TrialStatusCard({
  trialClaimed = false,
  isEmailVerified = false,
  freeTrialCredits = 10,
  onResendVerification,
  onRefreshVerification,
  resending = false,
}) {
  return (
    <GlassCard className="p-6 flex flex-col justify-between">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            Free Trial Status
          </p>
          <h3 className="mt-2 text-lg font-bold text-[var(--text-primary)]">
            {trialClaimed
              ? `${freeTrialCredits} Free Credits Claimed`
              : isEmailVerified
                ? 'Eligible for Free Trial'
                : 'Verify Email to Claim 10 Credits'}
          </h3>
          <p className="mt-1.5 text-xs leading-relaxed text-[var(--text-secondary)]">
            {trialClaimed
              ? 'Your one-time welcome trial reward has been credited. Trial credits do not reset monthly.'
              : 'One-time 10 free credits are awarded automatically after email verification.'}
          </p>
        </div>

        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border ${
            trialClaimed
              ? 'border-[var(--safe)]/35 bg-[var(--safe)]/12 text-[var(--safe)]'
              : 'border-[var(--medium)]/35 bg-[var(--medium)]/12 text-[var(--medium)]'
          }`}
        >
          {trialClaimed ? (
            <CheckCircle className="h-5 w-5" />
          ) : isEmailVerified ? (
            <Gift className="h-5 w-5" />
          ) : (
            <MailWarning className="h-5 w-5" />
          )}
        </div>
      </div>

      {!isEmailVerified && (
        <div className="mt-4 flex flex-wrap gap-2 pt-3 border-t border-[var(--border)]">
          <button
            type="button"
            disabled={resending}
            onClick={onResendVerification}
            className="rounded-lg border border-[var(--primary)]/35 bg-[var(--primary)]/12 px-3 py-1.5 text-xs font-semibold text-[var(--primary)] hover:bg-[var(--primary)]/20 transition-colors cursor-pointer disabled:opacity-50"
          >
            {resending ? 'Sending...' : 'Resend Verification Email'}
          </button>
          <button
            type="button"
            onClick={onRefreshVerification}
            className="rounded-lg border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--primary)]/40 transition-colors cursor-pointer"
          >
            I&apos;ve Verified
          </button>
        </div>
      )}
    </GlassCard>
  );
}
