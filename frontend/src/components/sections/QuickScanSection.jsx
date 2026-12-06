import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Globe,
  Info,
  Loader2,
  Mail,
  MessageSquare,
  ScanSearch,
  Trash2,
} from 'lucide-react';
import GlassCard from '../GlassCard';
import PrimaryButton from '../PrimaryButton';
import SecondaryButton from '../SecondaryButton';
import SectionHeading from '../SectionHeading';
import AnalysisResultCard from '../AnalysisResultCard';
import { useTranslation } from '../../hooks/useTranslation';
import { useAuth } from '../../hooks/useAuth';
import { scannerService } from '../../services/scannerService';

const TABS = [
  { id: 'message', icon: MessageSquare },
  { id: 'url', icon: Globe },
  { id: 'email', icon: Mail },
];

export default function QuickScanSection() {
  const { t, language } = useTranslation();
  const { user, isAuthenticated, isEmailVerified, wallet, syncWallet } = useAuth();
  const [activeTab, setActiveTab] = useState('message');

  // Form states
  const [messageText, setMessageText] = useState('');
  const [urlText, setUrlText] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailSender, setEmailSender] = useState('');
  const [emailBody, setEmailBody] = useState('');

  // Feedback states
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [analysisResult, setAnalysisResult] = useState(null);
  const [phaseNotice, setPhaseNotice] = useState(null);

  const switchTab = (tabId) => {
    setActiveTab(tabId);
    setError('');
    setAnalysisResult(null);
    setPhaseNotice(null);
  };

  const handleClearMessage = () => {
    setMessageText('');
    setError('');
    setAnalysisResult(null);
    setPhaseNotice(null);
  };

  const handleAnalyzeMessage = async (e) => {
    e.preventDefault();
    setError('');
    setAnalysisResult(null);
    setPhaseNotice(null);
    const trimmed = messageText.trim();
    if (!trimmed) {
      setError(t.quickScan.message.errorEmpty);
      return;
    }
    if (trimmed.length < 10) {
      setError(t.quickScan.message.errorTooShort);
      return;
    }

    setLoading(true);
    try {
      const result = await scannerService.scanMessage(trimmed, language);
      setAnalysisResult(result);
      if (user) {
        syncWallet(user);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleScanUrl = async (e) => {
    e.preventDefault();
    setError('');
    setAnalysisResult(null);
    setPhaseNotice(null);
    const trimmed = urlText.trim();
    if (!trimmed) {
      setError(t.quickScan.url.errorEmpty);
      return;
    }
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
        setError(t.quickScan.url.errorInvalid);
        return;
      }
    } catch {
      setError(t.quickScan.url.errorInvalid);
      return;
    }

    setLoading(true);
    try {
      const result = await scannerService.scanUrl(trimmed, language);
      setAnalysisResult(result);
      if (user) {
        syncWallet(user);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAnalyzeEmail = async (e) => {
    e.preventDefault();
    setError('');
    setAnalysisResult(null);
    setPhaseNotice(null);
    const trimmedBody = emailBody.trim();
    const trimmedSender = emailSender.trim();
    const trimmedSubject = emailSubject.trim();

    if (!trimmedBody || trimmedBody.length < 10) {
      setError(t.quickScan.email.errorEmpty);
      return;
    }
    if (trimmedSender && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedSender)) {
      setError(t.quickScan.email.errorSender);
      return;
    }

    setLoading(true);
    try {
      const result = await scannerService.scanEmail(
        {
          subject: trimmedSubject,
          sender: trimmedSender,
          body: trimmedBody,
        },
        language
      );
      setAnalysisResult(result);
      if (user) {
        syncWallet(user);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <section
      id="quick-scan"
      className="relative py-12 sm:py-16 lg:py-20 border-y border-[var(--border)] bg-[var(--background-secondary)]/65"
    >
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          title={t.quickScan.heading}
          subtitle={t.quickScan.description}
        />

        <GlassCard className="mt-10 p-5 sm:p-8 shadow-[0_20px_50px_rgba(0,0,0,0.22)]">
          {/* Credit & Auth Status Bar */}
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/60 px-4 py-2.5 text-xs">
            {isAuthenticated ? (
              <>
                <span className="text-[var(--text-secondary)]">
                  Estimated cost: <strong className="text-[var(--primary)]">~1 Credit</strong> per scan • Balance:{' '}
                  <strong className="text-[var(--text-primary)]">{wallet?.balance ?? 0} Credits</strong>
                </span>
                {!isEmailVerified && (
                  <Link to="/dashboard" className="font-semibold text-[var(--medium)] hover:underline">
                    Verify email to unlock scans &amp; 10 free credits &rarr;
                  </Link>
                )}
              </>
            ) : (
              <>
                <span className="text-[var(--text-secondary)]">
                  Estimated cost: <strong className="text-[var(--primary)]">~1 Credit</strong> • New users get <strong className="text-[var(--text-primary)]">10 Free Trial Credits</strong>
                </span>
                <div className="flex items-center gap-3">
                  <Link to="/login" className="font-semibold text-[var(--primary)] hover:underline">
                    Log In
                  </Link>
                  <Link to="/register" className="font-semibold text-[var(--primary)] hover:underline">
                    Start Free Trial &rarr;
                  </Link>
                </div>
              </>
            )}
          </div>

          {/* Tabs */}
          <div
            className="grid grid-cols-3 gap-2 rounded-xl border border-[var(--border)] bg-[var(--input-bg)] p-1.5"
            role="tablist"
            aria-label="Quick scan type"
          >
            {TABS.map(({ id, icon: Icon }) => {
              const isActive = activeTab === id;
              return (
                <button
                  key={id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => switchTab(id)}
                  className={`flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs sm:text-sm font-semibold transition-all cursor-pointer ${
                    isActive
                      ? 'bg-gradient-to-r from-[#00D4FF]/20 to-[#4263FF]/20 text-[var(--primary)] border border-[var(--primary)]/35 shadow-sm'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" strokeWidth={1.9} />
                  <span className="truncate">{t.quickScan.tabs[id]}</span>
                </button>
              );
            })}
          </div>

          {/* Message Tab */}
          {activeTab === 'message' && (
            <form onSubmit={handleAnalyzeMessage} className="mt-6 space-y-4">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <label
                    htmlFor="quick-scan-message"
                    className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                  >
                    {t.quickScan.message.label}
                  </label>
                  <span className="text-xs text-[var(--text-secondary)]">
                    {messageText.length} {t.quickScan.message.characters}
                  </span>
                </div>
                <textarea
                  id="quick-scan-message"
                  rows={5}
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder={t.quickScan.message.placeholder}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--primary)] focus:outline-none transition-colors resize-y"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row items-stretch sm:items-center justify-end gap-3">
                <SecondaryButton
                  type="button"
                  onClick={handleClearMessage}
                  disabled={!messageText && !error && !analysisResult}
                >
                  <Trash2 className="h-4 w-4" />
                  <span>{t.quickScan.message.clear}</span>
                </SecondaryButton>

                <PrimaryButton type="submit" disabled={loading}>
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ScanSearch className="h-4 w-4" />
                  )}
                  <span>
                    {loading ? t.quickScan.analyzing : t.quickScan.message.submit}
                  </span>
                </PrimaryButton>
              </div>
            </form>
          )}

          {/* URL Tab */}
          {activeTab === 'url' && (
            <form onSubmit={handleScanUrl} className="mt-6 space-y-4">
              <div>
                <label
                  htmlFor="quick-scan-url"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-2"
                >
                  {t.quickScan.url.label}
                </label>
                <input
                  id="quick-scan-url"
                  type="url"
                  value={urlText}
                  onChange={(e) => setUrlText(e.target.value)}
                  placeholder={t.quickScan.url.placeholder}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--primary)] focus:outline-none transition-colors"
                />
              </div>

              <div className="flex justify-end">
                <PrimaryButton
                  type="submit"
                  disabled={loading}
                  className="w-full sm:w-auto"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Globe className="h-4 w-4" />
                  )}
                  <span>
                    {loading ? t.quickScan.analyzing : t.quickScan.url.submit}
                  </span>
                </PrimaryButton>
              </div>
            </form>
          )}

          {/* Email Tab */}
          {activeTab === 'email' && (
            <form onSubmit={handleAnalyzeEmail} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="quick-scan-email-subject"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-2"
                  >
                    {t.quickScan.email.subjectLabel}
                  </label>
                  <input
                    id="quick-scan-email-subject"
                    type="text"
                    value={emailSubject}
                    onChange={(e) => setEmailSubject(e.target.value)}
                    placeholder={t.quickScan.email.subjectPlaceholder}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--primary)] focus:outline-none transition-colors"
                  />
                </div>

                <div>
                  <label
                    htmlFor="quick-scan-email-sender"
                    className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-2"
                  >
                    {t.quickScan.email.senderLabel}
                  </label>
                  <input
                    id="quick-scan-email-sender"
                    type="email"
                    value={emailSender}
                    onChange={(e) => setEmailSender(e.target.value)}
                    placeholder={t.quickScan.email.senderPlaceholder}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-4 py-2.5 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--primary)] focus:outline-none transition-colors"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="quick-scan-email-body"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-2"
                >
                  {t.quickScan.email.bodyLabel}
                </label>
                <textarea
                  id="quick-scan-email-body"
                  rows={4}
                  value={emailBody}
                  onChange={(e) => setEmailBody(e.target.value)}
                  placeholder={t.quickScan.email.bodyPlaceholder}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-4 py-3 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/60 focus:border-[var(--primary)] focus:outline-none transition-colors resize-y"
                />
              </div>

              <div className="flex justify-end">
                <PrimaryButton
                  type="submit"
                  disabled={loading}
                  className="w-full sm:w-auto"
                >
                  {loading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Mail className="h-4 w-4" />
                  )}
                  <span>
                    {loading ? t.quickScan.analyzing : t.quickScan.email.submit}
                  </span>
                </PrimaryButton>
              </div>
            </form>
          )}

          {/* Validation / API Error */}
          {error && (
            <div
              role="alert"
              className="mt-5 flex items-start gap-2.5 rounded-xl border border-[var(--critical)]/35 bg-[var(--critical)]/10 px-4 py-3 text-sm text-[var(--critical)]"
            >
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* URL Tab Future Phase Notice */}
          {phaseNotice && (
            <div
              role="status"
              className="mt-5 flex items-start gap-3 rounded-xl border border-[var(--primary)]/35 bg-[var(--primary)]/10 px-4 py-3.5 text-sm"
            >
              <Info className="h-5 w-5 mt-0.5 shrink-0 text-[var(--primary)]" />
              <div>
                <p className="font-semibold text-[var(--text-primary)]">
                  {t.quickScan.phaseNoticeTitle}
                </p>
                <p className="mt-1 text-[var(--text-secondary)] leading-relaxed">
                  {t.quickScan.phaseNoticeBody}
                </p>
              </div>
            </div>
          )}

          {/* Live Backend Analysis Result */}
          <AnalysisResultCard result={analysisResult} />
        </GlassCard>
      </div>
    </section>
  );
}
