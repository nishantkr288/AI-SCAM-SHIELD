import { useEffect, useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  LogOut,
  MailCheck,
  RefreshCw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import PrimaryButton from '../components/PrimaryButton';
import SecondaryButton from '../components/SecondaryButton';
import { useAuth } from '../hooks/useAuth';

const RESEND_COOLDOWN_SECONDS = 60;

export default function VerifyEmailPage() {
  const {
    user,
    loading,
    isAuthenticated,
    isEmailVerified,
    resendVerification,
    refreshUserAndWallet,
    logout,
  } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const [status, setStatus] = useState('waiting'); // waiting | sent | verified | cooldown | expired | failed
  const [statusMessage, setStatusMessage] = useState(
    'Waiting for email verification. Click the verification link we sent to your inbox.'
  );
  const [cooldown, setCooldown] = useState(0);
  const [resending, setResending] = useState(false);
  const [checking, setChecking] = useState(false);

  const targetAfterVerify = location.state?.from?.pathname || '/dashboard';

  useEffect(() => {
    if (cooldown <= 0) return undefined;
    const timer = setInterval(() => {
      setCooldown((c) => {
        if (c <= 1) {
          setStatus((prev) => (prev === 'cooldown' ? 'waiting' : prev));
          return 0;
        }
        return c - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  if (loading) {
    return (
      <div className="flex min-h-[75vh] items-center justify-center">
        <div className="h-9 w-9 animate-spin rounded-full border-2 border-[var(--primary)] border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        state={{
          from: location,
          message: 'Please sign in to verify your email address.',
        }}
        replace
      />
    );
  }

  if (isEmailVerified && status !== 'verified') {
    return <Navigate to={targetAfterVerify} replace />;
  }

  const handleResend = async () => {
    if (cooldown > 0) {
      setStatus('cooldown');
      setStatusMessage(`Resend cooldown active. Please wait ${cooldown}s before requesting another link.`);
      return;
    }
    setResending(true);
    try {
      await resendVerification();
      setCooldown(RESEND_COOLDOWN_SECONDS);
      setStatus('sent');
      setStatusMessage(
        'Verification email sent! Please check your inbox and Spam/Junk folders.'
      );
    } catch (err) {
      const msg = String(err?.message || '');
      if (msg.toLowerCase().includes('too-many-requests')) {
        setCooldown(RESEND_COOLDOWN_SECONDS);
        setStatus('cooldown');
        setStatusMessage('Too many requests. Resend cooldown active — please wait a minute.');
      } else {
        setStatus('failed');
        setStatusMessage(msg || 'Verification email could not be sent. Please try again.');
      }
    } finally {
      setResending(false);
    }
  };

  const handleRefreshStatus = async () => {
    setChecking(true);
    try {
      const result = await refreshUserAndWallet();
      if (result?.emailVerified) {
        setStatus('verified');
        setStatusMessage(
          result?.syncData?.trialAwarded
            ? 'Email verified successfully! Your 10 free trial credits have been awarded.'
            : 'Email verified successfully! Redirecting to your security workspace...'
        );
        setTimeout(() => {
          navigate(targetAfterVerify, { replace: true });
        }, 1400);
      } else {
        setStatus('waiting');
        setStatusMessage(
          'Your email is still unverified. Click the link in your inbox or request a fresh verification email if the previous link expired.'
        );
      }
    } catch (err) {
      const msg = String(err?.message || '');
      if (msg.toLowerCase().includes('expired') || msg.toLowerCase().includes('invalid-action-code')) {
        setStatus('expired');
        setStatusMessage('Verification link expired. Please resend a new verification email.');
      } else {
        setStatus('failed');
        setStatusMessage(msg || 'Unable to verify status right now. Please try again.');
      }
    } finally {
      setChecking(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  const statusTone = {
    waiting: 'border-[var(--primary)]/30 bg-[var(--primary)]/10 text-[var(--primary)]',
    sent: 'border-[var(--safe)]/30 bg-[var(--safe)]/10 text-[var(--safe)]',
    verified: 'border-[var(--safe)]/40 bg-[var(--safe)]/15 text-[var(--safe)]',
    cooldown: 'border-[var(--medium)]/35 bg-[var(--medium)]/10 text-[var(--medium)]',
    expired: 'border-[var(--high)]/35 bg-[var(--high)]/10 text-[var(--high)]',
    failed: 'border-[var(--high)]/35 bg-[var(--high)]/10 text-[var(--high)]',
  }[status];

  return (
    <section className="relative min-h-[calc(100vh-5rem)] flex items-center justify-center px-4 py-12 sm:px-6 overflow-hidden">
      <div className="pointer-events-none absolute inset-0">
        <div className="absolute left-1/2 top-1/4 h-96 w-96 -translate-x-1/2 rounded-full bg-[var(--primary)]/10 blur-[120px]" />
        <div className="absolute right-1/4 bottom-1/4 h-72 w-72 rounded-full bg-[var(--accent)]/10 blur-[100px]" />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="relative z-10 w-full max-w-xl rounded-3xl border border-[var(--border)] bg-[var(--surface)]/95 p-6 sm:p-10 shadow-2xl backdrop-blur-xl"
      >
        <div className="flex flex-col items-center text-center">
          {/* Animated Shield & Mail Security Illustration */}
          <div className="relative mb-6 flex h-24 w-24 items-center justify-center">
            <motion.div
              animate={{ scale: [1, 1.12, 1], opacity: [0.35, 0.7, 0.35] }}
              transition={{ duration: 2.8, repeat: Infinity, ease: 'easeInOut' }}
              className="absolute inset-0 rounded-full border border-[var(--primary)]/40 bg-[var(--primary)]/10"
            />
            <div className="relative flex h-16 w-16 items-center justify-center rounded-2xl border border-[var(--primary)]/40 bg-gradient-to-br from-[var(--primary)]/20 to-[var(--accent)]/20 text-[var(--primary)] shadow-lg">
              {status === 'verified' ? (
                <CheckCircle2 className="h-8 w-8 text-[var(--safe)]" />
              ) : (
                <MailCheck className="h-8 w-8" />
              )}
            </div>
            <div className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full border border-[var(--border)] bg-[var(--background)] text-[var(--primary)]">
              <ShieldCheck className="h-4 w-4" />
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--primary)]/30 bg-[var(--primary)]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[var(--primary)]">
            Mandatory Account Security Gate
          </span>

          <h1 className="mt-4 text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
            Verify Your Email Address
          </h1>

          <p className="mt-2.5 text-sm sm:text-base text-[var(--text-secondary)]">
            We sent a verification link to{' '}
            <span className="font-semibold text-[var(--text-primary)] break-all">
              {user?.email || 'your registered email'}
            </span>
            . Verify your email to unlock your security workspace and claim{' '}
            <span className="font-semibold text-[var(--safe)]">10 free trial credits</span>{' '}
            (awarded once after verification).
          </p>

          {/* Verification State Banner */}
          <div
            className={`mt-6 flex w-full items-start gap-2.5 rounded-2xl border px-4 py-3 text-left text-xs sm:text-sm ${statusTone}`}
          >
            {status === 'verified' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
            ) : status === 'cooldown' ? (
              <Clock className="mt-0.5 h-4 w-4 shrink-0" />
            ) : status === 'expired' || status === 'failed' ? (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
            ) : (
              <Send className="mt-0.5 h-4 w-4 shrink-0" />
            )}
            <span>{statusMessage}</span>
          </div>

          {/* Primary Actions */}
          <div className="mt-6 flex w-full flex-col gap-3 sm:flex-row">
            <PrimaryButton
              onClick={handleRefreshStatus}
              disabled={checking || status === 'verified'}
              className="flex-1 justify-center py-3 text-sm"
            >
              <RefreshCw className={`h-4 w-4 ${checking ? 'animate-spin' : ''}`} />
              {checking ? 'Checking Status...' : "I've Verified — Refresh Status"}
            </PrimaryButton>

            <SecondaryButton
              onClick={handleResend}
              disabled={resending || cooldown > 0 || status === 'verified'}
              className="flex-1 justify-center py-3 text-sm"
            >
              <Send className="h-4 w-4" />
              {resending
                ? 'Sending...'
                : cooldown > 0
                ? `Resend in ${cooldown}s`
                : 'Resend Verification Email'}
            </SecondaryButton>
          </div>

          {/* Helpful Instructions */}
          <div className="mt-6 w-full rounded-2xl border border-[var(--border)] bg-[var(--background)]/70 p-4 text-left text-xs text-[var(--text-secondary)] space-y-1.5">
            <p className="font-semibold text-[var(--text-primary)]">
              Didn&apos;t receive the verification email?
            </p>
            <ul className="list-disc pl-4 space-y-1">
              <li>Check your <strong>Spam</strong>, <strong>Junk</strong>, or <strong>Promotions</strong> folder.</li>
              <li>Wait up to 60 seconds and click <strong>Resend Verification Email</strong> if the link expired.</li>
              <li>Once clicked, return here and tap <strong>I&apos;ve Verified — Refresh Status</strong>.</li>
            </ul>
          </div>

          <div className="mt-6 flex items-center justify-center gap-4 text-xs text-[var(--text-secondary)]">
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 font-medium text-[var(--text-secondary)] hover:text-[var(--primary)] transition-colors"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sign out / Use a different account
            </button>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
