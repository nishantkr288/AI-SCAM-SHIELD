import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Download,
  Loader2,
  Receipt,
  RefreshCw,
  Search,
} from 'lucide-react';
import DashboardSidebar from '../components/DashboardSidebar';
import CreditBalanceCard from '../components/CreditBalanceCard';
import TrialStatusCard from '../components/TrialStatusCard';
import TransactionList from '../components/TransactionList';
import CreditPackCard from '../components/CreditPackCard';
import GlassCard from '../components/GlassCard';
import PrimaryButton from '../components/PrimaryButton';
import SecondaryButton from '../components/SecondaryButton';
import {
  DEFAULT_GST_RATE,
  formatINR,
  MAX_PURCHASE_CREDITS,
  MIN_PURCHASE_CREDITS,
} from '../config/pricing';
import { useAuth } from '../hooks/useAuth';
import {
  createPaymentOrder,
  downloadPaymentInvoicePdf,
  getPaymentStatus,
  getPublicPricing,
  getWallet,
  getWalletTransactions,
  listPaymentOrders,
} from '../services/api';

const TX_FILTERS = [
  { id: 'all', label: 'All Transactions' },
  { id: 'purchases', label: 'Credit Purchases' },
  { id: 'usage', label: 'Credit Usage' },
  { id: 'trial', label: 'Free Trial' },
  { id: 'bonus', label: 'Bonus Credits' },
  { id: 'refunds', label: 'Refunds' },
  { id: 'success', label: 'Successful' },
  { id: 'pending', label: 'Pending' },
  { id: 'failed', label: 'Failed' },
];

export default function WalletPage() {
  const {
    wallet,
    trialClaimed,
    isEmailVerified,
    resendVerification,
    refreshUserAndWallet,
  } = useAuth();
  const navigate = useNavigate();

  const [walletData, setWalletData] = useState(null);
  const [pricing, setPricing] = useState(null);
  const [orders, setOrders] = useState([]);
  const [paymentStatus, setPaymentStatus] = useState({ configured: false });
  const [customCredits, setCustomCredits] = useState(150);
  const [loading, setLoading] = useState(true);
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [downloadingId, setDownloadingId] = useState('');
  const [error, setError] = useState('');

  // Complete Credit Ledger state
  const [txFilter, setTxFilter] = useState('all');
  const [txSearch, setTxSearch] = useState('');
  const [txDateFrom, setTxDateFrom] = useState('');
  const [txDateTo, setTxDateTo] = useState('');
  const [txPage, setTxPage] = useState(1);
  const [txItems, setTxItems] = useState([]);
  const [txPagination, setTxPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalPages: 1,
  });
  const [txLoading, setTxLoading] = useState(true);
  const [txError, setTxError] = useState('');

  const loadTransactions = useCallback(async () => {
    setTxLoading(true);
    setTxError('');
    try {
      const res = await getWalletTransactions({
        filter: txFilter,
        search: txSearch,
        dateFrom: txDateFrom,
        dateTo: txDateTo,
        page: txPage,
        limit: 10,
      });
      if (res?.success && res?.data) {
        setTxItems(res.data.items || []);
        setTxPagination(
          res.data.pagination || { page: 1, limit: 10, total: 0, totalPages: 1 }
        );
      }
    } catch (err) {
      setTxError(
        err?.response?.data?.error?.message ||
          'Unable to load transaction history. Please try again.'
      );
    } finally {
      setTxLoading(false);
    }
  }, [txFilter, txSearch, txDateFrom, txDateTo, txPage]);

  useEffect(() => {
    loadTransactions();
  }, [loadTransactions]);

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const [wRes, pRes, prRes, ordRes] = await Promise.allSettled([
          getWallet(),
          getPaymentStatus(),
          getPublicPricing(),
          listPaymentOrders(),
        ]);
        if (!mounted) return;
        if (wRes.status === 'fulfilled' && wRes.value?.success) {
          setWalletData(wRes.value.data);
        }
        if (pRes.status === 'fulfilled' && pRes.value?.success) {
          setPaymentStatus(pRes.value.data);
        }
        if (prRes.status === 'fulfilled' && prRes.value?.success) {
          setPricing(prRes.value.data);
        }
        if (ordRes.status === 'fulfilled' && ordRes.value?.success) {
          setOrders(ordRes.value.data || []);
        }
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [isEmailVerified]);

  const activeWallet = walletData?.wallet || wallet || {
    balance: 0,
    totalPurchased: 0,
    totalBonus: 0,
    totalUsed: 0,
  };
  const packs = pricing?.packs || [];
  const gstRate = pricing?.gstRate ?? DEFAULT_GST_RATE;
  const bulkTiers = pricing?.bulkOfferTiers;

  const startOrder = async (payload) => {
    setError('');
    if (!isEmailVerified) {
      setError('Please verify your email address before purchasing credits.');
      return;
    }
    setCreatingOrder(true);
    try {
      const res = await createPaymentOrder(payload);
      if (res?.success && res?.data?.orderId) {
        navigate(`/checkout/${res.data.orderId}`);
      }
    } catch (err) {
      setError(
        err?.response?.data?.error?.message ||
          'Unable to create checkout order.'
      );
    } finally {
      setCreatingOrder(false);
    }
  };

  const handleDownloadInvoice = async (orderId) => {
    setDownloadingId(orderId);
    setError('');
    try {
      const blob = await downloadPaymentInvoicePdf(orderId);
      const url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
      const a = document.createElement('a');
      a.href = url;
      a.download = `AI-Scam-Shield-Receipt-${orderId}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setError('Unable to download payment receipt.');
    } finally {
      setDownloadingId('');
    }
  };

  return (
    <section className="py-10 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-6">
        <DashboardSidebar />

        <div className="flex-1 space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Credit Wallet &amp; Invoices
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Track purchased credits, promotional bonuses, free trial credits, and download payment receipts.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <CreditBalanceCard
              balance={activeWallet.balance}
              totalPurchased={activeWallet.totalPurchased}
              totalBonus={activeWallet.totalBonus || 0}
              totalUsed={activeWallet.totalUsed}
              loading={loading}
            />
            <TrialStatusCard
              trialClaimed={Boolean(walletData?.trialClaimed || trialClaimed)}
              isEmailVerified={isEmailVerified}
              onResendVerification={resendVerification}
              onRefreshVerification={refreshUserAndWallet}
            />
          </div>

          {!paymentStatus.configured && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[var(--medium)]/35 bg-[var(--medium)]/10 px-4 py-3 text-sm text-[var(--text-primary)]">
              <AlertCircle className="h-4 w-4 shrink-0 text-[var(--medium)] mt-0.5" />
              <span>
                FamPay API key is not configured yet. Checkout orders can be previewed, while payment initiation remains disabled.
              </span>
            </div>
          )}

          {error && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[var(--critical)]/35 bg-[var(--critical)]/10 px-4 py-3 text-sm text-[var(--critical)]">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Custom Credit Purchase FIRST */}
          <GlassCard className="p-6 space-y-4">
            <h2 className="text-lg font-bold text-[var(--text-primary)]">
              Custom Credit Purchase
            </h2>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="number"
                min={MIN_PURCHASE_CREDITS}
                max={MAX_PURCHASE_CREDITS}
                value={customCredits}
                onChange={(e) => setCustomCredits(Math.floor(Number(e.target.value) || 0))}
                className="w-44 rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-4 py-2 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none tabular-nums"
              />
              <PrimaryButton
                size="sm"
                disabled={
                  creatingOrder ||
                  customCredits < MIN_PURCHASE_CREDITS ||
                  customCredits > MAX_PURCHASE_CREDITS
                }
                onClick={() => startOrder({ customCredits })}
              >
                {creatingOrder ? 'Creating...' : `Buy ${customCredits} Credits`}
              </PrimaryButton>
            </div>
          </GlassCard>

          {/* Predefined Packs SECOND */}
          {packs.length > 0 && (
            <div>
              <h2 className="text-lg font-bold text-[var(--text-primary)] mb-3">
                Predefined Credit Packs
              </h2>
              <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
                {packs.map((pack) => (
                  <CreditPackCard
                    key={pack.id}
                    pack={{ ...pack, credits: pack.baseCredits ?? pack.credits }}
                    gstRate={gstRate}
                    bulkTiers={bulkTiers}
                    featured={pack.id === 'popular'}
                    disabled={creatingOrder}
                    onSelect={(p) => startOrder({ packId: p.id })}
                    actionLabel="Buy Now"
                  />
                ))}
              </div>
            </div>
          )}

          {/* Payment History & Invoices */}
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)] mb-3 flex items-center gap-2">
              <Receipt className="h-4 w-4 text-[var(--primary)]" />
              <span>Payment History &amp; Receipts</span>
            </h2>
            {orders.length === 0 ? (
              <GlassCard className="p-6 text-center text-sm text-[var(--text-secondary)]">
                No payment orders recorded yet.
              </GlassCard>
            ) : (
              <GlassCard className="overflow-hidden">
                <div className="divide-y divide-[var(--border)]">
                  {orders.map((ord) => (
                    <div
                      key={ord.orderId}
                      className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-5 py-4 text-sm"
                    >
                      <div>
                        <p className="font-semibold text-[var(--text-primary)]">
                          {ord.packName || 'Custom Credits'} — {ord.totalCredits} Credits ({formatINR(ord.totalPayable)})
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          Order: {ord.orderId} • Status: {ord.status} •{' '}
                          {ord.createdAt ? new Date(ord.createdAt).toLocaleString() : '—'}
                        </p>
                      </div>
                      {ord.status === 'PAID' && (
                        <SecondaryButton
                          size="sm"
                          disabled={downloadingId === ord.orderId}
                          onClick={() => handleDownloadInvoice(ord.orderId)}
                        >
                          {downloadingId === ord.orderId ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Download className="h-3.5 w-3.5" />
                          )}
                          <span>Download Invoice</span>
                        </SecondaryButton>
                      )}
                    </div>
                  ))}
                </div>
              </GlassCard>
            )}
          </div>

          {/* Complete Credit Ledger */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h2 className="text-lg font-bold text-[var(--text-primary)]">
                  Transaction History
                </h2>
                <p className="text-xs text-[var(--text-secondary)]">
                  Auditable credit ledger ({txPagination.total} total matching records)
                </p>
              </div>
              <SecondaryButton size="sm" onClick={loadTransactions} disabled={txLoading}>
                <RefreshCw className={`h-3.5 w-3.5 ${txLoading ? 'animate-spin' : ''}`} />
                <span>Refresh</span>
              </SecondaryButton>
            </div>

            {/* Filter Chips */}
            <div className="flex flex-wrap gap-2">
              {TX_FILTERS.map((f) => {
                const active = txFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      setTxFilter(f.id);
                      setTxPage(1);
                    }}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-medium transition-colors ${
                      active
                        ? 'border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]'
                        : 'border-[var(--border)] bg-[var(--surface)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>

            {/* Search & Date Range */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
              <div className="relative sm:col-span-2">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--text-secondary)]" />
                <input
                  type="text"
                  value={txSearch}
                  onChange={(e) => {
                    setTxSearch(e.target.value);
                    setTxPage(1);
                  }}
                  placeholder="Search by Transaction ID, Order ID, or Scan ID..."
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] pl-9 pr-3 py-2 text-xs text-[var(--text-primary)] placeholder:text-[var(--text-secondary)] focus:border-[var(--primary)] focus:outline-none"
                />
              </div>
              <input
                type="date"
                value={txDateFrom}
                onChange={(e) => {
                  setTxDateFrom(e.target.value);
                  setTxPage(1);
                }}
                aria-label="From date"
                className="rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
              />
              <input
                type="date"
                value={txDateTo}
                onChange={(e) => {
                  setTxDateTo(e.target.value);
                  setTxPage(1);
                }}
                aria-label="To date"
                className="rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-3 py-2 text-xs text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
              />
            </div>

            {txError ? (
              <GlassCard className="p-6 text-center space-y-3 border-[var(--high)]/40">
                <p className="text-sm text-[var(--high)]">{txError}</p>
                <SecondaryButton size="sm" onClick={loadTransactions}>
                  Retry
                </SecondaryButton>
              </GlassCard>
            ) : (
              <TransactionList
                transactions={txItems}
                loading={txLoading}
                emptyMessage="No credit transactions found for the selected filters."
              />
            )}

            {txPagination.totalPages > 1 && (
              <div className="flex items-center justify-between pt-1 text-xs text-[var(--text-secondary)]">
                <span>
                  Page {txPagination.page} of {txPagination.totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <SecondaryButton
                    size="sm"
                    disabled={txPage <= 1 || txLoading}
                    onClick={() => setTxPage((p) => Math.max(1, p - 1))}
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    <span>Previous</span>
                  </SecondaryButton>
                  <SecondaryButton
                    size="sm"
                    disabled={txPage >= txPagination.totalPages || txLoading}
                    onClick={() =>
                      setTxPage((p) => Math.min(txPagination.totalPages, p + 1))
                    }
                  >
                    <span>Next</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </SecondaryButton>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
