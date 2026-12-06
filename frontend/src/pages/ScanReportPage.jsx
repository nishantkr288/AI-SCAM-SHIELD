import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Download,
  Loader2,
} from 'lucide-react';
import DashboardSidebar from '../components/DashboardSidebar';
import GlassCard from '../components/GlassCard';
import PrimaryButton from '../components/PrimaryButton';
import SecondaryButton from '../components/SecondaryButton';
import AnalysisResultCard from '../components/AnalysisResultCard';
import { downloadScanReportPdf, getScanReport } from '../services/api';

export default function ScanReportPage() {
  const { scanId } = useParams();
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await getScanReport(scanId);
        if (mounted && res?.success) {
          setReport(res.data);
        }
      } catch (err) {
        if (mounted) {
          setError(
            err?.response?.data?.error?.message ||
              'Unable to load scan report.'
          );
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [scanId]);

  const handleDownloadPdf = async () => {
    if (!report) return;
    setDownloading(true);
    setError('');
    try {
      const blob = await downloadScanReportPdf(report.scanId);
      const url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `ai-scam-shield-report-${report.scanId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError('Failed to download PDF report. Please try again.');
    } finally {
      setDownloading(false);
    }
  };

  return (
    <section className="py-10 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-6">
        <DashboardSidebar />

        <div className="flex-1 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <Link to="/history">
              <SecondaryButton size="sm">
                <ArrowLeft className="h-4 w-4" />
                <span>Back to History</span>
              </SecondaryButton>
            </Link>

            {report && (
              <PrimaryButton
                size="sm"
                disabled={downloading}
                onClick={handleDownloadPdf}
              >
                {downloading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Download className="h-4 w-4" />
                )}
                <span>{downloading ? 'Generating PDF...' : 'Download PDF'}</span>
              </PrimaryButton>
            )}
          </div>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-[var(--critical)]/35 bg-[var(--critical)]/10 px-4 py-3 text-sm text-[var(--critical)]"
            >
              <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading ? (
            <GlassCard className="p-10 flex items-center justify-center gap-2 text-sm text-[var(--text-secondary)]">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--primary)]" />
              <span>Loading detailed scan report...</span>
            </GlassCard>
          ) : report ? (
            <GlassCard className="p-6 sm:p-8 space-y-5">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-4 border-b border-[var(--border)] pb-4 text-xs">
                <div>
                  <span className="text-[var(--text-secondary)]">Scan ID</span>
                  <p className="mt-0.5 font-mono text-[var(--text-primary)] break-all">
                    {report.scanId}
                  </p>
                </div>
                <div>
                  <span className="text-[var(--text-secondary)]">Scan Type</span>
                  <p className="mt-0.5 font-semibold uppercase text-[var(--primary)]">
                    {report.scanType}
                  </p>
                </div>
                <div>
                  <span className="text-[var(--text-secondary)]">Date &amp; Time</span>
                  <p className="mt-0.5 text-[var(--text-primary)]">
                    {report.createdAt
                      ? new Date(report.createdAt).toLocaleString()
                      : '—'}
                  </p>
                </div>
                <div>
                  <span className="text-[var(--text-secondary)]">Credits Charged</span>
                  <p className="mt-0.5 font-bold text-[var(--text-primary)]">
                    {report.creditsCharged ?? 0}
                  </p>
                </div>
              </div>

              <AnalysisResultCard result={report} />

              {report.suspiciousPhrases?.length > 0 && (
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--primary)] mb-2">
                    Suspicious Phrases Flagged
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {report.suspiciousPhrases.map((phrase, idx) => (
                      <span
                        key={idx}
                        className="rounded-lg border border-[var(--medium)]/30 bg-[var(--medium)]/10 px-2.5 py-1 text-xs text-[var(--text-primary)]"
                      >
                        {phrase}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </GlassCard>
          ) : null}
        </div>
      </div>
    </section>
  );
}
