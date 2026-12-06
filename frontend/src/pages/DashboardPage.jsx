import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Bot,
  Camera,
  CreditCard,
  Globe,
  History,
  Mail,
  MessageSquare,
  ShieldAlert,
  Wallet,
} from 'lucide-react';
import DashboardSidebar from '../components/DashboardSidebar';
import DashboardHeader from '../components/DashboardHeader';
import CreditBalanceCard from '../components/CreditBalanceCard';
import TrialStatusCard from '../components/TrialStatusCard';
import TransactionList from '../components/TransactionList';
import GlassCard from '../components/GlassCard';
import { useAuth } from '../hooks/useAuth';
import { getDashboardData } from '../services/api';

export default function DashboardPage() {
  const {
    user,
    wallet,
    trialClaimed,
    isEmailVerified,
    resendVerification,
    refreshUserAndWallet,
  } = useAuth();

  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [resending, setResending] = useState(false);
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const res = await getDashboardData();
        if (mounted && res?.success) {
          setDashboard(res.data);
        }
      } catch {
        // Handle offline backend gracefully
      } finally {
        if (mounted) setLoading(false);
      }
    };
    load();
    return () => {
      mounted = false;
    };
  }, [isEmailVerified]);

  const handleResend = async () => {
    setResending(true);
    setNotice('');
    try {
      await resendVerification();
      setNotice('Verification email sent. Please check your inbox.');
    } catch (err) {
      setNotice(err?.message || 'Unable to send verification email.');
    } finally {
      setResending(false);
    }
  };

  const handleRefresh = async () => {
    await refreshUserAndWallet();
    const res = await getDashboardData().catch(() => null);
    if (res?.success) setDashboard(res.data);
  };

  const activeWallet = dashboard?.wallet || wallet || {
    balance: 0,
    totalPurchased: 0,
    totalBonus: 0,
    totalUsed: 0,
  };
  const scanHistory = dashboard?.scanHistory || [];
  const transactions = dashboard?.transactions || [];
  const riskOverview = dashboard?.riskOverview || {
    total: 0,
    LOW: 0,
    MEDIUM: 0,
    HIGH: 0,
    CRITICAL: 0,
    UNKNOWN: 0,
  };

  const quickTools = [
    {
      title: 'Message Scan',
      desc: 'Analyze SMS, WhatsApp, and chat messages.',
      icon: MessageSquare,
      to: '/scan/message',
    },
    {
      title: 'Email Scan',
      desc: 'Inspect sender, subject, and email body.',
      icon: Mail,
      to: '/scan/email',
    },
    {
      title: 'URL Scan',
      desc: 'Inspect suspicious web links safely.',
      icon: Globe,
      to: '/scan/url',
    },
    {
      title: 'Screenshot Scan',
      desc: 'Upload scam screenshots for AI review.',
      icon: Camera,
      to: '/scan/screenshot',
    },
    {
      title: 'AI Safety Assistant',
      desc: 'Chat, voice input, and screenshot help.',
      icon: Bot,
      to: '/assistant',
    },
    {
      title: 'Scan History',
      desc: 'View past reports and download PDFs.',
      icon: History,
      to: '/history',
    },
    {
      title: 'Credit Wallet',
      desc: 'View credit balance, ledger, and receipts.',
      icon: Wallet,
      to: '/wallet',
    },
    {
      title: 'Buy Credits',
      desc: 'Purchase custom credits or packs via UPI.',
      icon: CreditCard,
      to: '/pricing',
    },
  ];

  return (
    <section className="py-10 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-6">
        <DashboardSidebar />

        <div className="flex-1 space-y-6">
          <DashboardHeader
            displayName={user?.displayName}
            email={user?.email}
            isEmailVerified={isEmailVerified}
          />

          {notice && (
            <div className="rounded-xl border border-[var(--primary)]/35 bg-[var(--primary)]/10 px-4 py-3 text-sm text-[var(--text-primary)]">
              {notice}
            </div>
          )}

          {/* Wallet + Trial Row */}
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <CreditBalanceCard
              balance={activeWallet.balance}
              totalPurchased={activeWallet.totalPurchased}
              totalBonus={activeWallet.totalBonus || 0}
              totalUsed={activeWallet.totalUsed}
              loading={loading}
            />
            <TrialStatusCard
              trialClaimed={Boolean(dashboard?.user?.trialClaimed || trialClaimed)}
              isEmailVerified={isEmailVerified}
              onResendVerification={handleResend}
              onRefreshVerification={handleRefresh}
              resending={resending}
            />
          </div>

          {/* Quick Scan & Workspace Tools */}
          <div>
            <h2 className="text-lg font-bold text-[var(--text-primary)] mb-3">
              Security Tools &amp; Workspace
            </h2>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {quickTools.map((tool) => {
                const Icon = tool.icon;
                return (
                  <GlassCard key={tool.title} hover className="p-5 flex flex-col justify-between">
                    <div>
                      <div className="flex items-center justify-between gap-2 mb-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--primary)]/30 bg-[var(--primary)]/10 text-[var(--primary)]">
                          <Icon className="h-5 w-5" />
                        </div>
                        <span className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase bg-[var(--safe)]/15 text-[var(--safe)]">
                          Live
                        </span>
                      </div>
                      <h3 className="text-sm font-bold text-[var(--text-primary)]">
                        {tool.title}
                      </h3>
                      <p className="mt-1 text-xs text-[var(--text-secondary)]">
                        {tool.desc}
                      </p>
                    </div>

                    <Link
                      to={tool.to}
                      className="mt-4 inline-flex text-xs font-semibold text-[var(--primary)] hover:underline"
                    >
                      Open Tool &rarr;
                    </Link>
                  </GlassCard>
                );
              })}
            </div>
          </div>

          {/* Security Statistics + Recent Scans */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <GlassCard className="p-6 lg:col-span-5">
              <div className="flex items-center gap-2 mb-4">
                <Activity className="h-4 w-4 text-[var(--primary)]" />
                <h2 className="text-base font-bold text-[var(--text-primary)]">
                  Security Statistics
                </h2>
              </div>

              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/60 p-3">
                  <span className="text-[var(--text-secondary)]">Total Scans</span>
                  <p className="mt-1 text-xl font-bold text-[var(--text-primary)] tabular-nums">
                    {riskOverview.total}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/60 p-3">
                  <span className="text-[var(--safe)]">Safe (Low)</span>
                  <p className="mt-1 text-xl font-bold text-[var(--text-primary)] tabular-nums">
                    {riskOverview.LOW}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/60 p-3">
                  <span className="text-[var(--medium)]">Suspicious (Medium)</span>
                  <p className="mt-1 text-xl font-bold text-[var(--text-primary)] tabular-nums">
                    {riskOverview.MEDIUM}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/60 p-3">
                  <span className="text-[var(--high)]">High Risk</span>
                  <p className="mt-1 text-xl font-bold text-[var(--text-primary)] tabular-nums">
                    {riskOverview.HIGH}
                  </p>
                </div>
                <div className="col-span-2 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/60 p-3 flex items-center justify-between">
                  <span className="text-[var(--critical)] font-semibold">Critical Risk</span>
                  <p className="text-xl font-bold text-[var(--text-primary)] tabular-nums">
                    {riskOverview.CRITICAL}
                  </p>
                </div>
              </div>
            </GlassCard>

            <GlassCard className="p-6 lg:col-span-7">
              <div className="flex items-center justify-between gap-2 mb-4">
                <div className="flex items-center gap-2">
                  <ShieldAlert className="h-4 w-4 text-[var(--primary)]" />
                  <h2 className="text-base font-bold text-[var(--text-primary)]">
                    Recent Scan Activity
                  </h2>
                </div>
                <Link to="/history" className="text-xs font-semibold text-[var(--primary)] hover:underline">
                  View All &rarr;
                </Link>
              </div>

              {loading ? (
                <p className="text-sm text-[var(--text-secondary)]">
                  Loading scan history...
                </p>
              ) : scanHistory.length === 0 ? (
                <p className="text-sm text-[var(--text-secondary)]">
                  No scans recorded yet. Run a scan to see real activity here.
                </p>
              ) : (
                <div className="divide-y divide-[var(--border)]">
                  {scanHistory.slice(0, 5).map((scan) => (
                    <div
                      key={scan.scanId}
                      className="flex items-center justify-between gap-3 py-3 text-xs sm:text-sm"
                    >
                      <div>
                        <p className="font-semibold text-[var(--text-primary)] capitalize">
                          {scan.scanType} Scan — {scan.detectedScamType || scan.riskLevel}
                        </p>
                        <p className="text-xs text-[var(--text-secondary)]">
                          {scan.createdAt
                            ? new Date(scan.createdAt).toLocaleString()
                            : '—'}
                        </p>
                      </div>
                      <div className="text-right">
                        <Link
                          to={`/history/${scan.scanId}`}
                          className="font-bold text-[var(--primary)] hover:underline"
                        >
                          {scan.riskLevel}
                          {typeof scan.riskScore === 'number'
                            ? ` (${scan.riskScore}/100)`
                            : ''}
                        </Link>
                        <p className="text-[11px] text-[var(--text-secondary)]">
                          {scan.creditsCharged} credit(s)
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </GlassCard>
          </div>

          {/* Recent Transactions */}
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-lg font-bold text-[var(--text-primary)]">
                Recent Credit Transactions
              </h2>
              <Link to="/wallet" className="text-xs font-semibold text-[var(--primary)] hover:underline">
                Open Wallet &rarr;
              </Link>
            </div>
            <TransactionList transactions={transactions.slice(0, 5)} />
          </div>
        </div>
      </div>
    </section>
  );
}
