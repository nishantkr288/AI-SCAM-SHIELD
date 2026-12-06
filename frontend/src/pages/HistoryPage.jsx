import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowRight, History, Loader2 } from 'lucide-react';
import DashboardSidebar from '../components/DashboardSidebar';
import GlassCard from '../components/GlassCard';
import SecondaryButton from '../components/SecondaryButton';
import { getScanHistory } from '../services/api';

const SCAN_TYPES = [
  { value: '', label: 'All Types' },
  { value: 'message', label: 'Message' },
  { value: 'email', label: 'Email' },
  { value: 'url', label: 'URL' },
  { value: 'screenshot', label: 'Screenshot' },
  { value: 'assistant', label: 'Assistant' },
];

const RISK_LEVELS = [
  { value: '', label: 'All Risk Levels' },
  { value: 'LOW', label: 'LOW' },
  { value: 'MEDIUM', label: 'MEDIUM' },
  { value: 'HIGH', label: 'HIGH' },
  { value: 'CRITICAL', label: 'CRITICAL' },
  { value: 'UNKNOWN', label: 'UNKNOWN' },
];

export default function HistoryPage() {
  const [scanType, setScanType] = useState('');
  const [riskLevel, setRiskLevel] = useState('');
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const res = await getScanHistory({
          scanType,
          riskLevel,
          page,
          limit: 10,
        });
        if (mounted && res?.success) {
          setItems(res.data.items || []);
          setPagination(res.data.pagination || { page: 1, totalPages: 1, total: 0 });
        }
      } catch (err) {
        if (mounted) {
          setError(
            err?.response?.data?.error?.message ||
              'Unable to load scan history.'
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
  }, [scanType, riskLevel, page]);

  return (
    <section className="py-10 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-6">
        <DashboardSidebar />

        <div className="flex-1 space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Scan History
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Review your past scam analyses, risk levels, credit usage, and detailed PDF reports.
            </p>
          </div>

          {/* Filters */}
          <GlassCard className="p-4 flex flex-wrap items-center gap-3">
            <select
              aria-label="Filter by scan type"
              value={scanType}
              onChange={(e) => {
                setScanType(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3.5 py-2 text-xs sm:text-sm text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
            >
              {SCAN_TYPES.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by risk level"
              value={riskLevel}
              onChange={(e) => {
                setRiskLevel(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3.5 py-2 text-xs sm:text-sm text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
            >
              {RISK_LEVELS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <span className="ml-auto text-xs text-[var(--text-secondary)]">
              {pagination.total} record(s)
            </span>
          </GlassCard>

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
              <span>Loading scan history...</span>
            </GlassCard>
          ) : items.length === 0 ? (
            <GlassCard className="p-10 text-center space-y-3">
              <History className="h-8 w-8 mx-auto text-[var(--text-secondary)]" />
              <p className="text-sm font-semibold text-[var(--text-primary)]">
                No scan records found
              </p>
              <p className="text-xs text-[var(--text-secondary)]">
                Run a message, email, URL, or screenshot scan to see your history here.
              </p>
            </GlassCard>
          ) : (
            <GlassCard className="overflow-hidden">
              <div className="divide-y divide-[var(--border)]">
                {items.map((scan) => (
                  <div
                    key={scan.scanId}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4"
                  >
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-[var(--surface-elevated)] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[var(--primary)]">
                          {scan.scanType}
                        </span>
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {scan.detectedScamType || scan.riskLevel}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        {scan.createdAt
                          ? new Date(scan.createdAt).toLocaleString()
                          : '—'}{' '}
                        • Status: {scan.analysisStatus} • Credits: {scan.creditsCharged}
                      </p>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4">
                      <div className="text-left sm:text-right">
                        <p className="text-xs font-bold text-[var(--primary)]">
                          {scan.riskLevel}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                          {typeof scan.riskScore === 'number'
                            ? `${scan.riskScore}/100`
                            : 'Inconclusive'}
                        </p>
                      </div>

                      <Link to={`/history/${scan.scanId}`}>
                        <SecondaryButton size="sm">
                          <span>View Report</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </SecondaryButton>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </GlassCard>
          )}

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <SecondaryButton
                size="sm"
                disabled={page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
              >
                Previous
              </SecondaryButton>
              <span className="text-xs text-[var(--text-secondary)]">
                Page {pagination.page} of {pagination.totalPages}
              </span>
              <SecondaryButton
                size="sm"
                disabled={page >= pagination.totalPages}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </SecondaryButton>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
