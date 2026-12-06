import { useState } from 'react';
import { AlertCircle, Globe, Loader2, ShieldAlert } from 'lucide-react';
import DashboardSidebar from '../components/DashboardSidebar';
import GlassCard from '../components/GlassCard';
import PrimaryButton from '../components/PrimaryButton';
import AnalysisResultCard from '../components/AnalysisResultCard';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '../hooks/useTranslation';
import { scannerService } from '../services/scannerService';

export default function UrlScannerPage() {
  const { user, wallet, isEmailVerified, syncWallet } = useAuth();
  const { language } = useTranslation();
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);

    const trimmed = url.trim();
    if (!trimmed) {
      setError('Please enter a website URL to inspect.');
      return;
    }

    setLoading(true);
    try {
      const data = await scannerService.scanUrl(trimmed, language);
      setResult(data);
      if (user) syncWallet(user);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="py-10 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-6">
        <DashboardSidebar />

        <div className="flex-1 space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Website URL Scanner
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Inspect suspicious URLs, shortened links, and lookalike domains safely without visiting the target page.
            </p>
          </div>

          <GlassCard className="p-6 sm:p-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/60 px-4 py-2.5 text-xs">
              <span className="text-[var(--text-secondary)]">
                Estimated cost: <strong className="text-[var(--primary)]">~1 Credit</strong> • Balance:{' '}
                <strong className="text-[var(--text-primary)]">{wallet?.balance ?? 0} Credits</strong>
              </span>
              {!isEmailVerified && (
                <span className="font-semibold text-[var(--medium)]">
                  Verify your email to run URL scans.
                </span>
              )}
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="url-scanner-input"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-2"
                >
                  Website URL to Inspect
                </label>
                <div className="relative">
                  <Globe className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-secondary)]" />
                  <input
                    id="url-scanner-input"
                    type="text"
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    placeholder="https://example.com/verify"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] pl-10 pr-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--primary)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-xs text-[var(--text-secondary)] flex items-center gap-1.5">
                  <ShieldAlert className="h-3.5 w-3.5 text-[var(--primary)]" />
                  <span>String-only inspection. Links are never visited or executed.</span>
                </p>

                <PrimaryButton type="submit" disabled={loading || !isEmailVerified}>
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Globe className="h-4 w-4" />
                  )}
                  <span>{loading ? 'Inspecting URL...' : 'Scan Website URL'}</span>
                </PrimaryButton>
              </div>
            </form>

            {error && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-2.5 rounded-xl border border-[var(--critical)]/35 bg-[var(--critical)]/10 px-4 py-3 text-sm text-[var(--critical)]"
              >
                <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <AnalysisResultCard result={result} />
          </GlassCard>
        </div>
      </div>
    </section>
  );
}
