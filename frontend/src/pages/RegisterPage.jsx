import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthForm from '../components/AuthForm';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '../hooks/useTranslation';

export default function RegisterPage() {
  const { register } = useAuth();
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRegister = async ({ name, email, password }) => {
    setError('');
    setSuccessMessage('');
    setLoading(true);
    try {
      await register({ name, email, password });
      setSuccessMessage(
        'Account created! A verification email has been sent. Verify your email to unlock your 10 free trial credits.'
      );
      setTimeout(() => navigate('/verify-email', { replace: true }), 900);
    } catch (err) {
      setError(err?.message || 'Unable to create account. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="py-14 sm:py-20 px-4 sm:px-6">
      <AuthForm
        mode="register"
        title={t.auth?.registerTitle || 'Create Your Free Account'}
        subtitle={
          t.auth?.registerSubtitle ||
          'Verify your email to claim 10 one-time free trial credits.'
        }
        submitLabel={t.auth?.registerButton || 'Start Free Trial'}
        onSubmit={handleRegister}
        error={error}
        successMessage={successMessage}
        loading={loading}
        footer={
          <p className="text-center text-xs text-[var(--text-secondary)]">
            Already have an account?{' '}
            <Link
              to="/login"
              className="font-semibold text-[var(--primary)] hover:underline"
            >
              Log In
            </Link>
          </p>
        }
      />
    </section>
  );
}
