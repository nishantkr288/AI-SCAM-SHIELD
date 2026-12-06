import { CheckCircle, MailWarning } from 'lucide-react';
import SecurityBadge from './SecurityBadge';

export default function DashboardHeader({
  displayName,
  email,
  isEmailVerified,
}) {
  return (
    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] p-6 backdrop-blur-md">
      <div>
        <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
          Welcome, {displayName || email?.split('@')[0] || 'User'}
        </h1>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{email}</p>
      </div>

      <SecurityBadge
        icon={isEmailVerified ? CheckCircle : MailWarning}
        label={isEmailVerified ? 'Email Verified' : 'Verification Pending'}
        tone={isEmailVerified ? 'safe' : 'medium'}
      />
    </div>
  );
}
