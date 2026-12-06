import { useState } from 'react';
import { AlertCircle, Loader2, MessageSquare } from 'lucide-react';
import DashboardSidebar from '../components/DashboardSidebar';
import GlassCard from '../components/GlassCard';
import PrimaryButton from '../components/PrimaryButton';
import AnalysisResultCard from '../components/AnalysisResultCard';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '../hooks/useTranslation';
import { scannerService } from '../services/scannerService';

export default function MessageScannerPage() {
  const { user, wallet, syncWallet } = useAuth();
  const { language } = useTranslation();
  const [content, setContent] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setResult(null);

    const trimmed = content.trim();
    if (trimmed.length < 10) {
      setError('Please enter at least 10 characters of the suspicious message.');
      return;
    }

    setLoading(true);
    try {
      const data = await scannerService.scanMessage(trimmed, language);
      setResult(data);
      if (user) syncWallet(user);
    } catch (err) {
      setError(err.message || 'Unable to analyze message right now.');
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
              Message Scam Scanner
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Analyze suspicious SMS, WhatsApp, Telegram, or chat messages for urgency traps, OTP theft, and phishing links.
            </p>
          </div>

          <GlassCard className="p-6 sm:p-8">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/60 px-4 py-2.5 text-xs">
              <span className="text-[var(--text-secondary)]">
                Estimated cost: <strong className="text-[var(--primary)]">~1 Credit</strong> • Balance:{' '}
                <strong className="text-[var(--text-primary)]">{wallet?.balance ?? 0} Credits</strong>
              </span>
              <span className="text-[var(--text-secondary)]">AI-powered risk assessment</span>
            </div>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label
                  htmlFor="message-scanner-input"
                  className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                >
                  Suspicious Message Content
                </label>
                <textarea
                  id="message-scanner-input"
                  rows={5}
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Paste SMS, WhatsApp, or chat message text here..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--primary)] focus:outline-none"
                />
              </div>

              {error ? (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-[var(--high)]/40 bg-[var(--high)]/10 px-4 py-3 text-xs sm:text-sm text-[var(--high)]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </div>
              ) : null}

              <PrimaryButton type="submit" disabled={loading}>
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <MessageSquare className="h-4 w-4" />
                )}
                <span>{loading ? 'Analyzing Message...' : 'Analyze Message'}</span>
              </PrimaryButton>
            </form>
          </GlassCard>

          {result ? <AnalysisResultCard result={result} /> : null}
        </div>
      </div>
    </section>
  );
}
