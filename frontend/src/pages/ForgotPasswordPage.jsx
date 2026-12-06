import { useState } from 'react';
import { Link } from 'react-router-dom';
import AuthForm from '../components/AuthForm';
import { useAuth } from '../hooks/useAuth';
import { useTranslation } from '../hooks/useTranslation';

export default function ForgotPasswordPage() {
  const { resetPassword } = useAuth();
  const { t } = useTranslation();
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);

  const handleReset = async ({ email }) => {
    setError('');
    setSuccessMessage('');
    setLoading(true);
    try {
      await resetPassword(email);
      setSuccessMessage(
        'Password reset email sent. Check your inbox and follow the instructions.'
      );
    } catch (err) {
      setError(err?.message || 'Unable to send password reset email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="py-14 sm:py-20 px-4 sm:px-6">
      <AuthForm
        mode="forgot"
        title={t.auth?.forgotTitle || 'Reset Your Password'}
        subtitle={
          t.auth?.forgotSubtitle ||
          'Enter your registered email address and we will send you a reset link.'
        }
        submitLabel={t.auth?.forgotButton || 'Send Reset Link'}
        onSubmit={handleReset}
        error={error}
        successMessage={successMessage}
        loading={loading}
        footer={
          <p className="text-center text-xs text-[var(--text-secondary)]">
            Remembered your password?{' '}
            <Link
              to="/login"
              className="font-semibold text-[var(--primary)] hover:underline"
            >
              Back to Log In
            </Link>
          </p>
        }
      />
    </section>
  );
}
