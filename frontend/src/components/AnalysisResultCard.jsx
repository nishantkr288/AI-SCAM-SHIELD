import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle,
  CircleHelp,
  Download,
  Info,
  Loader2,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';
import { downloadScanReportPdf } from '../services/api';
import SecondaryButton from './SecondaryButton';

const LEVEL_STYLES = {
  LOW: {
    color: 'var(--safe)',
    bg: 'rgba(34, 197, 94, 0.12)',
    border: 'rgba(34, 197, 94, 0.35)',
    icon: ShieldCheck,
  },
  MEDIUM: {
    color: 'var(--medium)',
    bg: 'rgba(245, 158, 11, 0.12)',
    border: 'rgba(245, 158, 11, 0.35)',
    icon: AlertTriangle,
  },
  HIGH: {
    color: 'var(--high)',
    bg: 'rgba(249, 115, 22, 0.12)',
    border: 'rgba(249, 115, 22, 0.35)',
    icon: ShieldAlert,
  },
  CRITICAL: {
    color: 'var(--critical)',
    bg: 'rgba(239, 68, 68, 0.12)',
    border: 'rgba(239, 68, 68, 0.35)',
    icon: ShieldAlert,
  },
  UNKNOWN: {
    color: 'var(--text-secondary)',
    bg: 'rgba(148, 163, 184, 0.12)',
    border: 'rgba(148, 163, 184, 0.35)',
    icon: CircleHelp,
  },
};

export default function AnalysisResultCard({ result, hideDownload = false }) {
  const { t } = useTranslation();
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState('');

  if (!result) return null;

  const level = result.riskLevel || 'UNKNOWN';
  const style = LEVEL_STYLES[level] || LEVEL_STYLES.UNKNOWN;
  const LevelIcon = style.icon;
  const levelLabel = t.quickScan.result.levels[level] || level;
  const isInconclusive =
    result.analysisStatus === 'INCONCLUSIVE' || level === 'UNKNOWN';
  const scanId = result.billing?.scanId || result.scanId || null;

  const handleDownload = async () => {
    if (!scanId) return;
    setDownloading(true);
    setDownloadError('');
    try {
      const blob = await downloadScanReportPdf(scanId);
      const url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `AI-Scam-Shield-Report-${scanId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setDownloadError('Unable to download PDF report. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div
      role="region"
      aria-live="polite"
      className="mt-6 rounded-2xl border border-[var(--border-strong)] bg-[var(--surface-elevated)]/75 p-5 sm:p-6 space-y-5"
    >
      {/* Header Row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-[var(--border)] pb-4">
        <div className="space-y-1.5">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className="inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold tracking-wider uppercase"
              style={{
                color: style.color,
                backgroundColor: style.bg,
                borderColor: style.border,
              }}
            >
              <LevelIcon className="h-3.5 w-3.5" strokeWidth={2.2} />
              <span>{levelLabel}</span>
            </span>

            {result.detectedScamType && (
              <span className="rounded-full border border-[var(--border)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--text-secondary)]">
                {t.quickScan.result.categoryLabel}:{' '}
                <strong className="text-[var(--text-primary)]">
                  {result.detectedScamType}
                </strong>
              </span>
            )}
          </div>

          <p className="text-sm sm:text-base font-semibold text-[var(--text-primary)]">
            {result.summary}
          </p>
        </div>

        {/* Numeric Score + Download Report */}
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-2.5">
            <div className="text-right">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                {t.quickScan.result.riskScoreLabel}
              </p>
              <p
                className="text-xl font-extrabold tabular-nums"
                style={{ color: style.color }}
              >
                {isInconclusive || result.riskScore === null
                  ? t.quickScan.result.inconclusiveLabel
                  : `${result.riskScore} / 100`}
              </p>
            </div>
          </div>

          {!hideDownload && scanId && (
            <SecondaryButton
              size="sm"
              disabled={downloading}
              onClick={handleDownload}
            >
              {downloading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>{downloading ? 'Downloading...' : 'Download Report'}</span>
            </SecondaryButton>
          )}
        </div>
      </div>

      {downloadError && (
        <p className="text-xs text-[var(--critical)]">{downloadError}</p>
      )}

      {/* Explanation */}
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--primary)] mb-1.5">
          {t.quickScan.result.explanationTitle}
        </h4>
        <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
          {result.explanation}
        </p>
      </div>

      {/* Observed Indicators */}
      <div>
        <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--primary)] mb-2.5">
          {t.quickScan.result.indicatorsTitle}
        </h4>
        {result.indicators?.length ? (
          <ul className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            {result.indicators.map((ind, idx) => (
              <li
                key={`${ind.description}-${idx}`}
                className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/80 p-3 text-xs space-y-1"
              >
                <p className="font-semibold text-[var(--text-primary)]">
                  {ind.description}
                </p>
                {ind.evidence && (
                  <p className="text-[var(--primary)] break-words">
                    &ldquo;{ind.evidence}&rdquo;
                  </p>
                )}
                <p className="text-[var(--text-secondary)] leading-relaxed">
                  {ind.reason}
                </p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-[var(--text-secondary)]">
            {t.quickScan.result.noIndicators}
          </p>
        )}
      </div>

      {/* Recommended Actions */}
      {result.recommendedActions?.length > 0 && (
        <div>
          <h4 className="text-xs font-semibold uppercase tracking-wider text-[var(--safe)] mb-2">
            {t.quickScan.result.recommendationsTitle}
          </h4>
          <ul className="space-y-1.5">
            {result.recommendedActions.map((action, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-xs sm:text-sm text-[var(--text-primary)]"
              >
                <CheckCircle className="h-4 w-4 shrink-0 text-[var(--safe)] mt-0.5" />
                <span>{action}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Limitations & Disclaimer */}
      <div className="rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3.5 py-2.5 text-xs text-[var(--text-secondary)] flex items-start gap-2">
        <Info className="h-4 w-4 shrink-0 text-[var(--primary)] mt-0.5" />
        <div className="space-y-1">
          {result.evidenceLimitations && (
            <p>
              <strong className="text-[var(--text-primary)]">
                {t.quickScan.result.limitationsTitle}:
              </strong>{' '}
              {result.evidenceLimitations}
            </p>
          )}
          {result.disclaimer && <p className="opacity-85">{result.disclaimer}</p>}
        </div>
      </div>
    </div>
  );
}
