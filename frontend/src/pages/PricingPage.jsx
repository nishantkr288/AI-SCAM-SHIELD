import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle,
  Coins,
  Info,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import PageHeader from '../components/PageHeader';
import GlassCard from '../components/GlassCard';
import CreditPackCard from '../components/CreditPackCard';
import PricingCalculator from '../components/PricingCalculator';
import PrimaryButton from '../components/PrimaryButton';
import SecondaryButton from '../components/SecondaryButton';
import {
  calculateGstBreakdown,
  DEFAULT_BULK_TIERS,
  DEFAULT_GST_RATE,
  formatINR,
  MAX_PURCHASE_CREDITS,
  MIN_PURCHASE_CREDITS,
} from '../config/pricing';
import {
  createPaymentOrder,
  getPaymentStatus,
  getPublicPricing,
} from '../services/api';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '../hooks/useTranslation';

const QUICK_CUSTOM_AMOUNTS = [50, 150, 300, 750, 1500];

export default function PricingPage() {
  const { t } = useTranslation();
  const { isAuthenticated, isEmailVerified } = useAuth();
  const navigate = useNavigate();

  const [pricing, setPricing] = useState(null);
  const [pricingLoading, setPricingLoading] = useState(true);
  const [pricingError, setPricingError] = useState('');
  const [paymentStatus, setPaymentStatus] = useState({ configured: false });
  const [customCredits, setCustomCredits] = useState(150);
  const [creatingOrder, setCreatingOrder] = useState(false);
  const [error, setError] = useState('');

  const loadPricing = useCallback(async () => {
    setPricingLoading(true);
    setPricingError('');
    try {
      const [pRes, payRes] = await Promise.all([
        getPublicPricing(),
        getPaymentStatus().catch(() => null),
      ]);
      if (pRes?.success && pRes?.data) {
        setPricing(pRes.data);
      } else {
        setPricingError('Unable to load pricing configuration from the server.');
      }
      if (payRes?.success && payRes?.data) {
        setPaymentStatus(payRes.data);
      }
    } catch {
      setPricingError(
        'Unable to fetch live pricing from the backend API. Please ensure the server is running.'
      );
    } finally {
      setPricingLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPricing();
  }, [loadPricing]);

  const gstRate = pricing?.gstRate ?? DEFAULT_GST_RATE;
  const packs = pricing?.packs || [];
  const bulkTiers = pricing?.bulkOfferTiers || DEFAULT_BULK_TIERS;
  const minCredits = pricing?.minPurchaseCredits ?? MIN_PURCHASE_CREDITS;
  const maxCredits = pricing?.maxPurchaseCredits ?? MAX_PURCHASE_CREDITS;
  const tools = pricing?.tools || [];

  const customBreakdown = calculateGstBreakdown(customCredits, gstRate, bulkTiers);

  const startCheckoutOrder = async (payload) => {
    setError('');
    if (!isAuthenticated) {
      navigate('/login', { state: { from: { pathname: '/pricing' } } });
      return;
    }
    if (!isEmailVerified) {
      setError('Please verify your email address in your Dashboard before purchasing credits.');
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
          'Unable to create checkout order. Please try again.'
      );
    } finally {
      setCreatingOrder(false);
    }
  };

  return (
    <>
      <PageHeader
        icon={Coins}
        badge={t.pricing?.badge || 'Pay-As-You-Scan Credits'}
        title={t.pricing?.title || 'Simple, Transparent Credit Pricing'}
        subtitle={
          t.pricing?.subtitle ||
          'One-time credit purchases with no monthly subscriptions. 1 Credit = ₹1, with bulk offers and 18% GST shown separately at checkout.'
        }
      />

      <section className="py-12 sm:py-16">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-12">
          {/* Free Trial Banner */}
          <GlassCard className="p-6 sm:p-8 border-[var(--primary)]/35 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="flex items-start gap-3.5">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--primary)]/35 bg-[var(--primary)]/12 text-[var(--primary)]">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[var(--text-primary)]">
                  Start with 10 Free Trial Credits
                </h2>
                <p className="mt-1 text-sm text-[var(--text-secondary)]">
                  Every new user receives 10 one-time free credits after email verification. No credit card required and no monthly renewal.
                </p>
              </div>
            </div>
            <Link to={isAuthenticated ? '/dashboard' : '/register'} className="shrink-0">
              <PrimaryButton size="md">
                <ShieldCheck className="h-4 w-4" />
                <span>{isAuthenticated ? 'Go to Dashboard' : 'Start Free Trial'}</span>
              </PrimaryButton>
            </Link>
          </GlassCard>

          {/* Gateway Configuration Notice */}
          {!paymentStatus.configured && !pricingError && (
            <div
              role="status"
              className="flex items-start gap-3 rounded-2xl border border-[var(--medium)]/35 bg-[var(--medium)]/10 px-5 py-4 text-sm"
            >
              <AlertCircle className="h-5 w-5 shrink-0 text-[var(--medium)] mt-0.5" />
              <div>
                <p className="font-semibold text-[var(--text-primary)]">
                  FamPay API Key Not Configured
                </p>
                <p className="mt-1 text-[var(--text-secondary)]">
                  You can preview quotes, apply coupons, and create checkout orders, while live FamGateway UPI QR initiation remains disabled until <code className="text-[var(--primary)]">FAMPAY_API_KEY</code> is set.
                </p>
              </div>
            </div>
          )}

          {pricingError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--critical)]/35 bg-[var(--critical)]/10 px-5 py-4 text-sm text-[var(--critical)]"
            >
              <div className="flex items-start gap-2.5">
                <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
                <span>{pricingError}</span>
              </div>
              <SecondaryButton size="sm" onClick={loadPricing}>
                <RefreshCw className="h-3.5 w-3.5" />
                <span>Retry</span>
              </SecondaryButton>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-3 rounded-2xl border border-[var(--critical)]/35 bg-[var(--critical)]/10 px-5 py-4 text-sm text-[var(--critical)]"
            >
              <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {pricingLoading ? (
            <GlassCard className="p-12 flex items-center justify-center gap-2 text-sm text-[var(--text-secondary)]">
              <Loader2 className="h-5 w-5 animate-spin text-[var(--primary)]" />
              <span>Loading live pricing from backend...</span>
            </GlassCard>
          ) : !pricingError && pricing ? (
            <>
              {/* OPTION B FIRST: Custom Credit Purchase */}
              <GlassCard className="p-6 sm:p-8 space-y-6">
                <div>
                  <span className="inline-block rounded-full border border-[var(--primary)]/30 bg-[var(--primary)]/10 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[var(--primary)] mb-2">
                    Flexible Purchase
                  </span>
                  <h2 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)]">
                    Custom Credit Purchase
                  </h2>
                  <p className="mt-1 text-sm text-[var(--text-secondary)]">
                    Enter any whole credit quantity between {minCredits} and {maxCredits.toLocaleString('en-IN')} credits (1 base credit = ₹1). Eligible bulk discounts and bonus credits apply automatically.
                  </p>
                </div>

                <div className="flex flex-wrap gap-2">
                  {QUICK_CUSTOM_AMOUNTS.map((amt) => (
                    <button
                      key={amt}
                      type="button"
                      onClick={() => setCustomCredits(amt)}
                      className={`rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer ${
                        customCredits === amt
                          ? 'border-[var(--primary)] bg-[var(--primary)]/15 text-[var(--primary)]'
                          : 'border-[var(--border)] bg-[var(--surface-elevated)]/70 text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
                      }`}
                    >
                      ₹{amt} ({amt} Credits)
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 items-start">
                  <div className="lg:col-span-5 space-y-3">
                    <label
                      htmlFor="custom-credits-input"
                      className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]"
                    >
                      Custom Credits / Base Amount (₹)
                    </label>
                    <input
                      id="custom-credits-input"
                      type="number"
                      min={minCredits}
                      max={maxCredits}
                      step={1}
                      value={customCredits}
                      onChange={(e) =>
                        setCustomCredits(Math.floor(Number(e.target.value) || 0))
                      }
                      className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-4 py-3 text-base font-semibold text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none tabular-nums"
                    />
                    <PrimaryButton
                      className="w-full"
                      disabled={
                        creatingOrder ||
                        customCredits < minCredits ||
                        customCredits > maxCredits
                      }
                      onClick={() => startCheckoutOrder({ customCredits })}
                    >
                      {creatingOrder && <Loader2 className="h-4 w-4 animate-spin" />}
                      <span>
                        {isAuthenticated
                          ? `Buy ${customCredits} Credits (${formatINR(customBreakdown.totalPayableINR)})`
                          : 'Log In to Buy Custom Credits'}
                      </span>
                    </PrimaryButton>
                  </div>

                  <div className="lg:col-span-7 rounded-2xl border border-[var(--border)] bg-[var(--surface-elevated)]/65 p-5 space-y-2.5 text-sm">
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>Base Credits ({customBreakdown.baseCredits} × ₹1)</span>
                      <span className="font-medium text-[var(--text-primary)] tabular-nums">
                        {formatINR(customBreakdown.baseAmountINR)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>Bulk Discount ({customBreakdown.bulkDiscountPercent}%)</span>
                      <span className="font-semibold text-[var(--safe)] tabular-nums">
                        -{formatINR(customBreakdown.bulkDiscountINR)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>Bonus Credits ({customBreakdown.bonusPercent}%)</span>
                      <span className="font-semibold text-[var(--primary)] tabular-nums">
                        +{customBreakdown.bonusCredits} Credits
                      </span>
                    </div>
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>Discounted Taxable Amount</span>
                      <span className="font-medium text-[var(--text-primary)] tabular-nums">
                        {formatINR(customBreakdown.taxableAmountINR)}
                      </span>
                    </div>
                    <div className="flex justify-between text-[var(--text-secondary)]">
                      <span>GST ({Math.round(gstRate * 100)}%)</span>
                      <span className="font-medium text-[var(--text-primary)] tabular-nums">
                        {formatINR(customBreakdown.gstAmountINR)}
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-[var(--border)] pt-2.5 text-base font-bold text-[var(--text-primary)]">
                      <span>Total Payable ({customBreakdown.totalCredits} Total Credits)</span>
                      <span className="text-[var(--primary)] tabular-nums">
                        {formatINR(customBreakdown.totalPayableINR)}
                      </span>
                    </div>
                  </div>
                </div>
              </GlassCard>

              {/* OPTION A SECOND: Predefined Credit Packs */}
              <div>
                <h2 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] mb-5">
                  Predefined Credit Packs
                </h2>
                <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
                  {packs.map((pack) => (
                    <CreditPackCard
                      key={pack.id}
                      pack={{
                        ...pack,
                        credits: pack.baseCredits ?? pack.credits,
                      }}
                      gstRate={gstRate}
                      bulkTiers={bulkTiers}
                      featured={pack.id === 'popular'}
                      disabled={creatingOrder}
                      onSelect={(p) => startCheckoutOrder({ packId: p.id })}
                      actionLabel={isAuthenticated ? 'Buy Now' : 'Log In to Buy'}
                    />
                  ))}
                </div>
              </div>

              {/* Bulk Purchase Offers Table */}
              <GlassCard className="p-6 sm:p-8">
                <h3 className="text-lg font-bold text-[var(--text-primary)] mb-4">
                  Bulk Purchase Offers
                </h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="border-b border-[var(--border)] text-xs uppercase text-[var(--text-secondary)]">
                      <tr>
                        <th className="py-2.5 pr-4">Minimum Base Purchase</th>
                        <th className="py-2.5 pr-4">Bulk Discount</th>
                        <th className="py-2.5">Bonus Credits</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[var(--border)]">
                      {[...bulkTiers]
                        .sort((a, b) => a.minAmountINR - b.minAmountINR)
                        .map((tier) => (
                          <tr key={tier.minAmountINR}>
                            <td className="py-3 pr-4 font-medium text-[var(--text-primary)]">
                              {formatINR(tier.minAmountINR)}+
                            </td>
                            <td className="py-3 pr-4 text-[var(--safe)] font-semibold">
                              {tier.discountPercent}%
                            </td>
                            <td className="py-3 text-[var(--primary)] font-semibold">
                              +{tier.bonusPercent}%
                            </td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </GlassCard>

              {/* Interactive Calculator */}
              <PricingCalculator gstRate={gstRate} />

              {/* Tool-Wise Credit Consumption & Policy */}
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                <GlassCard className="p-6 sm:p-7 lg:col-span-7">
                  <h3 className="text-lg font-bold text-[var(--text-primary)] mb-4">
                    Tool-Wise Estimated Credit Usage
                  </h3>
                  <div className="divide-y divide-[var(--border)]">
                    {tools.map((tool) => (
                      <div
                        key={tool.id}
                        className="flex items-center justify-between py-3 text-sm"
                      >
                        <div className="flex items-center gap-2.5">
                          <span className="font-medium text-[var(--text-primary)]">
                            {tool.name}
                          </span>
                          <span className="rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase bg-[var(--safe)]/15 text-[var(--safe)]">
                            Live
                          </span>
                        </div>
                        <span className="font-semibold text-[var(--primary)] tabular-nums">
                          ~{tool.estimatedCredits} Credit{tool.estimatedCredits > 1 ? 's' : ''} / scan
                        </span>
                      </div>
                    ))}
                  </div>
                </GlassCard>

                <GlassCard className="p-6 sm:p-7 lg:col-span-5 space-y-4">
                  <h3 className="text-lg font-bold text-[var(--text-primary)]">
                    Credit &amp; Tax Policy
                  </h3>
                  <ul className="space-y-2.5 text-xs sm:text-sm text-[var(--text-secondary)]">
                    <li className="flex items-start gap-2">
                      <CheckCircle className="h-4 w-4 shrink-0 text-[var(--safe)] mt-0.5" />
                      <span>One-time purchases only. Credits do not expire monthly.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle className="h-4 w-4 shrink-0 text-[var(--safe)] mt-0.5" />
                      <span>
                        18% GST (configurable for Indian domestic billing) is displayed separately and never counted as profit.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle className="h-4 w-4 shrink-0 text-[var(--safe)] mt-0.5" />
                      <span>
                        Failed or inconclusive AI requests are automatically refunded and never charged.
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Info className="h-4 w-4 shrink-0 text-[var(--primary)] mt-0.5" />
                      <span>
                        Tool credit estimates use configurable USD-to-INR conversion and estimated infrastructure allocations (Render, Firebase, Vercel), not fixed verified expenses.
                      </span>
                    </li>
                  </ul>
                </GlassCard>
              </div>
            </>
          ) : null}
        </div>
      </section>
    </>
  );
}
