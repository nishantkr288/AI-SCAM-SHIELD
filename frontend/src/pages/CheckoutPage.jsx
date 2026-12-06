import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle,
  Clock,
  ExternalLink,
  Loader2,
  RefreshCw,
  Tag,
} from 'lucide-react';
import DashboardSidebar from '../components/DashboardSidebar';
import GlassCard from '../components/GlassCard';
import PrimaryButton from '../components/PrimaryButton';
import SecondaryButton from '../components/SecondaryButton';
import { formatINR } from '../config/pricing';
import {
  createPaymentOrder,
  getPaymentOrder,
  getPaymentStatus,
  initiateOrderPayment,
  refreshOrderPaymentStatus,
} from '../services/api';
import { useAuth } from '../hooks/useAuth';

export default function CheckoutPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();
  const { user, syncWallet } = useAuth();

  const [order, setOrder] = useState(null);
  const [gatewayStatus, setGatewayStatus] = useState({ configured: false });
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [couponInput, setCouponInput] = useState('');
  const [couponMessage, setCouponMessage] = useState('');
  const [secondsLeft, setSecondsLeft] = useState(null);

  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      setLoading(true);
      setError('');
      try {
        const [ordRes, gwRes] = await Promise.all([
          getPaymentOrder(orderId),
          getPaymentStatus(),
        ]);
        if (!mounted) return;
        if (ordRes?.success) {
          setOrder(ordRes.data);
          setCouponInput(ordRes.data.couponCode || '');
        }
        if (gwRes?.success) {
          setGatewayStatus(gwRes.data);
        }
      } catch (err) {
        if (mounted) {
          setError(
            err?.response?.data?.error?.message ||
              'Unable to load checkout order.'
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
  }, [orderId]);

  // Generate QR image from server-returned UPI payload
  useEffect(() => {
    let mounted = true;
    if (order?.qrPayload) {
      QRCode.toDataURL(order.qrPayload, { width: 220, margin: 2 })
        .then((url) => {
          if (mounted) setQrDataUrl(url);
        })
        .catch(() => {
          if (mounted) setQrDataUrl('');
        });
    } else {
      setQrDataUrl('');
    }
    return () => {
      mounted = false;
    };
  }, [order?.qrPayload]);

  // Countdown timer based on order.expiresAt
  useEffect(() => {
    if (!order?.expiresAt || order.status !== 'WAITING_FOR_PAYMENT') {
      setSecondsLeft(null);
      return undefined;
    }

    const updateTimer = () => {
      const diff = Math.max(
        0,
        Math.floor((new Date(order.expiresAt).getTime() - Date.now()) / 1000)
      );
      setSecondsLeft(diff);
    };

    updateTimer();
    const timer = setInterval(updateTimer, 1000);
    return () => clearInterval(timer);
  }, [order?.expiresAt, order?.status]);

  // Controlled 4-second polling while waiting for FamPay UPI confirmation
  useEffect(() => {
    if (!order?.orderId || order.status !== 'WAITING_FOR_PAYMENT') return undefined;
    const poll = setInterval(async () => {
      try {
        const res = await refreshOrderPaymentStatus(order.orderId);
        if (res?.success && res?.data) {
          setOrder(res.data);
          if (res.data.status === 'PAID' && user) {
            await syncWallet(user);
          }
        }
      } catch {
        // Ignore transient poll errors; user can also click Refresh
      }
    }, 4000);
    return () => clearInterval(poll);
  }, [order?.orderId, order?.status, user, syncWallet]);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!order || order.status !== 'PENDING_INITIATION') return;
    setError('');
    setCouponMessage('');
    setActionLoading(true);

    try {
      const res = await createPaymentOrder({
        ...(order.packId
          ? { packId: order.packId }
          : { customCredits: order.baseCredits }),
        couponCode: couponInput.trim().toUpperCase(),
      });
      if (res?.success && res?.data?.orderId) {
        setCouponMessage(`Coupon ${res.data.couponCode} applied.`);
        navigate(`/checkout/${res.data.orderId}`, { replace: true });
      }
    } catch (err) {
      setError(
        err?.response?.data?.error?.message || 'Unable to apply coupon code.'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleRemoveCoupon = async () => {
    if (!order || order.status !== 'PENDING_INITIATION') return;
    setError('');
    setCouponMessage('');
    setActionLoading(true);
    try {
      const res = await createPaymentOrder({
        ...(order.packId
          ? { packId: order.packId }
          : { customCredits: order.baseCredits }),
        couponCode: '',
      });
      if (res?.success && res?.data?.orderId) {
        setCouponInput('');
        navigate(`/checkout/${res.data.orderId}`, { replace: true });
      }
    } catch (err) {
      setError(err?.response?.data?.error?.message || 'Unable to remove coupon.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleInitiatePayment = async () => {
    if (!order) return;
    setError('');
    setActionLoading(true);
    try {
      const res = await initiateOrderPayment(order.orderId);
      if (res?.success && res?.data) {
        setOrder(res.data);
      }
    } catch (err) {
      setError(
        err?.response?.data?.error?.message ||
          'Unable to initiate FamPay payment.'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleRefreshStatus = async () => {
    if (!order) return;
    setError('');
    setActionLoading(true);
    try {
      const res = await refreshOrderPaymentStatus(order.orderId);
      if (res?.success && res?.data) {
        setOrder(res.data);
        if (res.data.status === 'PAID' && user) {
          await syncWallet(user);
        }
      }
    } catch (err) {
      setError(
        err?.response?.data?.error?.message ||
          'Unable to refresh payment status.'
      );
    } finally {
      setActionLoading(false);
    }
  };

  const formatTimer = (secs) => {
    const m = Math.floor(secs / 60);
    const s = secs % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  };

  return (
    <section className="py-10 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-6">
        <DashboardSidebar />

        <div className="flex-1 space-y-6">
          <div className="flex items-center justify-between">
            <Link to="/pricing">
              <SecondaryButton size="sm">
                <ArrowLeft className="h-4 w-4" />
                <span>Back to Pricing</span>
              </SecondaryButton>
            </Link>
          </div>

          {loading ? (
            <GlassCard className="p-10 flex items-center justify-center gap-2 text-sm text-[var(--text-secondary)]">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--primary)]" />
              <span>Loading checkout order...</span>
            </GlassCard>
          ) : order ? (
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
              {/* Order Summary + Coupon */}
              <GlassCard className="p-6 sm:p-7 lg:col-span-7 space-y-5">
                <div className="border-b border-[var(--border)] pb-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
                    Checkout Order Summary
                  </p>
                  <h1 className="mt-1 text-xl font-bold text-[var(--text-primary)]">
                    {order.packName || 'Custom Credits'} ({order.totalCredits} Total Credits)
                  </h1>
                  <p className="mt-1 text-xs font-mono text-[var(--text-secondary)]">
                    Order ID: {order.orderId}
                  </p>
                </div>

                {/* Coupon Form (allowed only before payment initiation) */}
                {order.status === 'PENDING_INITIATION' && (
                  <form onSubmit={handleApplyCoupon} className="space-y-2">
                    <label
                      htmlFor="checkout-coupon-input"
                      className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                    >
                      Have a 6-Character Coupon Code?
                    </label>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <Tag className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--text-secondary)]" />
                        <input
                          id="checkout-coupon-input"
                          type="text"
                          maxLength={6}
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                          placeholder="e.g. ABC123"
                          className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] pl-9 pr-4 py-2 text-sm font-mono uppercase text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
                        />
                      </div>
                      <SecondaryButton type="submit" size="sm" disabled={actionLoading}>
                        Apply
                      </SecondaryButton>
                      {order.couponCode && (
                        <SecondaryButton
                          type="button"
                          size="sm"
                          disabled={actionLoading}
                          onClick={handleRemoveCoupon}
                        >
                          Remove
                        </SecondaryButton>
                      )}
                    </div>
                  </form>
                )}

                {couponMessage && (
                  <p className="text-xs text-[var(--safe)]">{couponMessage}</p>
                )}

                {/* Price Breakdown */}
                <div className="space-y-2.5 text-sm border-t border-[var(--border)] pt-4">
                  <div className="flex justify-between text-[var(--text-secondary)]">
                    <span>Base Credits ({order.baseCredits} × ₹1)</span>
                    <span className="text-[var(--text-primary)] tabular-nums">
                      {formatINR(order.baseAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[var(--text-secondary)]">
                    <span>Bonus Credits ({order.bonusPercent || 0}%)</span>
                    <span className="text-[var(--primary)] font-semibold tabular-nums">
                      +{order.bonusCredits} Credits
                    </span>
                  </div>
                  <div className="flex justify-between text-[var(--text-secondary)]">
                    <span>Bulk Discount ({order.bulkDiscountPercent || 0}%)</span>
                    <span className="text-[var(--safe)] tabular-nums">
                      -{formatINR(order.bulkDiscount)}
                    </span>
                  </div>
                  {order.couponCode && (
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>Coupon ({order.couponCode})</span>
                      <span className="text-[var(--safe)] tabular-nums">
                        -{formatINR(order.couponDiscount)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between text-[var(--text-secondary)]">
                    <span>Taxable Amount</span>
                    <span className="text-[var(--text-primary)] tabular-nums">
                      {formatINR(order.taxableAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between text-[var(--text-secondary)]">
                    <span>GST ({Math.round((order.gstRate || 0.18) * 100)}%)</span>
                    <span className="text-[var(--text-primary)] tabular-nums">
                      {formatINR(order.gstAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-[var(--border)] pt-3 text-base font-bold text-[var(--text-primary)]">
                    <span>Final Payable Amount</span>
                    <span className="text-[var(--primary)] tabular-nums">
                      {formatINR(order.totalPayable)}
                    </span>
                  </div>
                </div>
              </GlassCard>

              {/* Payment Panel */}
              <GlassCard className="p-6 sm:p-7 lg:col-span-5 space-y-5">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-base font-bold text-[var(--text-primary)]">
                      FamPay UPI Payment
                    </h2>
                    <span className="rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-2.5 py-0.5 text-[10px] font-semibold uppercase text-[var(--primary)]">
                      {order.status.replace(/_/g, ' ')}
                    </span>
                  </div>
                  <p className="text-sm font-semibold text-[var(--text-primary)]">
                    Merchant:{' '}
                    <span className="text-[var(--primary)]">
                      {order.merchantName || 'NISHANT KUMAR'}
                    </span>
                  </p>
                </div>

                {!gatewayStatus.configured && (
                  <div className="rounded-xl border border-[var(--medium)]/35 bg-[var(--medium)]/10 p-4 text-xs text-[var(--text-secondary)] space-y-1">
                    <p className="font-semibold text-[var(--text-primary)]">
                      FamPay API Key Not Configured
                    </p>
                    <p>
                      Set <code className="text-[var(--primary)]">FAMPAY_API_KEY</code> in <code className="text-[var(--primary)]">backend/.env</code> to enable live FamGateway UPI QR &amp; intent checkout.
                    </p>
                  </div>
                )}

                {order.status === 'PENDING_INITIATION' && (
                  <PrimaryButton
                    className="w-full"
                    size="lg"
                    disabled={!gatewayStatus.configured || actionLoading}
                    onClick={handleInitiatePayment}
                  >
                    {actionLoading && <Loader2 className="h-4 w-4 animate-spin" />}
                    <span>Pay {formatINR(order.totalPayable)} with FamPay UPI</span>
                  </PrimaryButton>
                )}

                {order.status === 'WAITING_FOR_PAYMENT' && (
                  <div className="space-y-4 text-center">
                    {secondsLeft !== null && (
                      <div className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-elevated)] px-3 py-1 text-xs font-semibold text-[var(--text-primary)]">
                        <Clock className="h-3.5 w-3.5 text-[var(--primary)]" />
                        <span>
                          {secondsLeft > 0
                            ? `Expires in ${formatTimer(secondsLeft)}`
                            : 'Order timer elapsed — verify status below'}
                        </span>
                      </div>
                    )}

                    {(qrDataUrl || order.qrUrl) && secondsLeft !== 0 && (
                      <div className="mx-auto inline-block rounded-2xl bg-white p-3">
                        <img
                          src={qrDataUrl || order.qrUrl}
                          alt="FamPay UPI Payment QR"
                          className="h-48 w-48 object-contain"
                        />
                      </div>
                    )}

                    <p className="text-xs text-[var(--text-secondary)]">
                      Pay exact{' '}
                      <strong className="text-[var(--primary)]">
                        {formatINR(order.payableAmountINR ?? order.totalPayable)}
                      </strong>
                    </p>

                    {order.qrPayload && secondsLeft !== 0 && (
                      <div className="flex flex-col gap-2">
                        <a
                          href={order.qrPayload}
                          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#00D4FF] to-[#4263FF] px-4 py-2.5 text-sm font-semibold text-[#070B16]"
                        >
                          <ExternalLink className="h-4 w-4" />
                          <span>Pay with UPI App</span>
                        </a>
                      </div>
                    )}

                    <SecondaryButton
                      className="w-full"
                      size="sm"
                      disabled={actionLoading}
                      onClick={handleRefreshStatus}
                    >
                      <RefreshCw className={`h-3.5 w-3.5 ${actionLoading ? 'animate-spin' : ''}`} />
                      <span>Refresh Payment Status</span>
                    </SecondaryButton>
                  </div>
                )}

                {order.status === 'PAID' && (
                  <div className="rounded-xl border border-[var(--safe)]/35 bg-[var(--safe)]/10 p-4 text-center space-y-2">
                    <CheckCircle className="h-8 w-8 mx-auto text-[var(--safe)]" />
                    <p className="text-sm font-bold text-[var(--text-primary)]">
                      Payment Verified &amp; Credits Added
                    </p>
                    <p className="text-xs text-[var(--text-secondary)]">
                      {order.totalCredits} credits have been added to your wallet.
                    </p>
                    <Link to="/wallet" className="inline-block pt-2">
                      <PrimaryButton size="sm">View Wallet</PrimaryButton>
                    </Link>
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-[var(--critical)]/35 bg-[var(--critical)]/10 px-3.5 py-2.5 text-xs text-[var(--critical)]"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{error}</span>
                  </div>
                )}

                <p className="rounded-xl border border-[var(--border)] bg-[var(--background)]/60 p-3 text-[11px] leading-relaxed text-[var(--text-secondary)]">
                  <strong>Refund Policy:</strong> Credit purchases are final and non-refundable once successfully credited to an account, except where a refund or reversal is required by applicable law or where a duplicate, incorrect or failed payment needs correction.
                </p>
              </GlassCard>
            </div>
          ) : (
            <GlassCard className="p-8 text-center text-sm text-[var(--critical)]">
              {error || 'Order not found.'}
            </GlassCard>
          )}
        </div>
      </div>
    </section>
  );
}
