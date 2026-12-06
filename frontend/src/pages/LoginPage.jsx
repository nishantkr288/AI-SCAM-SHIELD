import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import AuthForm from '../components/AuthForm';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '../hooks/useTranslation';

export default function LoginPage() {
  const { login } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const from = location.state?.from?.pathname || '/dashboard';
  const redirectMessage = location.state?.message || '';

  const handleLogin = async ({ email, password }) => {
    setError('');
    setLoading(true);
    try {
      const loggedIn = await login({ email, password });
      if (loggedIn && !loggedIn.emailVerified) {
        navigate('/verify-email', { state: { from: { pathname: from } }, replace: true });
      } else {
        navigate(from, { replace: true });
      }
    } catch (err) {
      setError(err?.message || 'Unable to sign in. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="py-14 sm:py-20 px-4 sm:px-6">
      {redirectMessage ? (
        <div className="mx-auto mb-5 max-w-md rounded-xl border border-[var(--primary)]/30 bg-[var(--primary)]/10 px-4 py-3 text-center text-xs sm:text-sm text-[var(--primary)]">
          {redirectMessage}
        </div>
      ) : null}
      <AuthForm
        mode="login"
        title={t.auth?.loginTitle || 'Log In to AI Scam Shield'}
        subtitle={
          t.auth?.loginSubtitle ||
          'Access your security dashboard, credit wallet, and AI scam scanners.'
        }
        submitLabel={t.auth?.loginButton || 'Log In'}
        onSubmit={handleLogin}
        error={error}
        loading={loading}
        footer={
          <div className="flex flex-col gap-2 text-center text-xs text-[var(--text-secondary)]">
            <Link
              to="/forgot-password"
              className="font-medium text-[var(--primary)] hover:underline"
            >
              Forgot your password?
            </Link>
            <p>
              Don&apos;t have an account?{' '}
              <Link
                to="/register"
                className="font-semibold text-[var(--primary)] hover:underline"
              >
                Start Free Trial (10 Credits)
              </Link>
            </p>
          </div>
        }
      />
    </section>
  );
}
