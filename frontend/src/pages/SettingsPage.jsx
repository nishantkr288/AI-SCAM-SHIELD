import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle, LogOut } from 'lucide-react';
import DashboardSidebar from '../components/DashboardSidebar';
import GlassCard from '../components/GlassCard';
import PrimaryButton from '../components/PrimaryButton';
import SecondaryButton from '../components/SecondaryButton';
import LanguageSelector from '../components/LanguageSelector';
import { useAuth } from '../hooks/useAuth';

export default function SettingsPage() {
  const { user, isEmailVerified, updateAccountProfile, changePassword, logout } =
    useAuth();
  const navigate = useNavigate();

  const [displayName, setDisplayName] = useState(user?.displayName || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileStatus, setProfileStatus] = useState('');
  const [profileError, setProfileError] = useState('');

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordStatus, setPasswordStatus] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [passwordLoading, setPasswordLoading] = useState(false);

  useEffect(() => {
    setDisplayName(user?.displayName || '');
  }, [user?.displayName]);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setProfileError('');
    setProfileStatus('');
    const clean = displayName.trim();
    if (clean.length < 2) {
      setProfileError('Full name must be at least 2 characters.');
      return;
    }

    setProfileSaving(true);
    try {
      await updateAccountProfile({ displayName: clean });
      setProfileStatus('Profile updated successfully.');
    } catch (err) {
      setProfileError(
        err?.response?.data?.error?.message ||
          err?.message ||
          'Unable to update profile.'
      );
    } finally {
      setProfileSaving(false);
    }
  };

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    setPasswordError('');
    setPasswordStatus('');

    if (!currentPassword) {
      setPasswordError('Please enter your old password.');
      return;
    }
    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('New password and confirm password do not match.');
      return;
    }

    setPasswordLoading(true);
    try {
      await changePassword(currentPassword, newPassword);
      setPasswordStatus('Password updated successfully.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPasswordError(
        err?.message ||
          'Unable to update password. Please verify your old password and try again.'
      );
    } finally {
      setPasswordLoading(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  return (
    <section className="py-10 sm:py-12">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col lg:flex-row gap-6">
        <DashboardSidebar />

        <div className="flex-1 space-y-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--text-primary)]">
              Profile &amp; Account Settings
            </h1>
            <p className="mt-1 text-sm text-[var(--text-secondary)]">
              Edit your profile name, AI response language, and account security settings.
            </p>
          </div>

          {/* Edit Profile */}
          <GlassCard className="p-6 space-y-4">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Edit Profile
            </h2>
            <form onSubmit={handleProfileSave} className="space-y-4 max-w-lg">
              <div>
                <label
                  htmlFor="profile-name-input"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1.5"
                >
                  Full Name
                </label>
                <input
                  id="profile-name-input"
                  type="text"
                  required
                  minLength={2}
                  maxLength={80}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Enter your full name"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-4 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
                />
              </div>

              <div>
                <span className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1">
                  Email Address (Read-only)
                </span>
                <p className="text-sm font-medium text-[var(--text-primary)]">
                  {user?.email}{' '}
                  <span className="ml-1 text-xs text-[var(--primary)]">
                    ({isEmailVerified ? 'Verified' : 'Unverified'})
                  </span>
                </p>
              </div>

              {profileError && (
                <p className="flex items-center gap-1.5 text-xs text-[var(--critical)]">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{profileError}</span>
                </p>
              )}
              {profileStatus && (
                <p className="flex items-center gap-1.5 text-xs text-[var(--safe)]">
                  <CheckCircle className="h-4 w-4 shrink-0" />
                  <span>{profileStatus}</span>
                </p>
              )}

              <PrimaryButton type="submit" size="sm" disabled={profileSaving}>
                {profileSaving ? 'Saving...' : 'Save Profile'}
              </PrimaryButton>
            </form>
          </GlassCard>

          {/* Language Settings */}
          <GlassCard className="p-6 space-y-4">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Language Settings
            </h2>
            <p className="text-xs text-[var(--text-secondary)]">
              Your selected language applies to the interface, AI Safety Assistant replies, scanner explanations, and downloadable reports.
            </p>
            <LanguageSelector />
          </GlassCard>

          {/* Security / Password */}
          <GlassCard className="p-6 space-y-4">
            <h2 className="text-base font-bold text-[var(--text-primary)]">
              Security Settings — Change Password
            </h2>
            <form onSubmit={handlePasswordUpdate} className="max-w-md space-y-3">
              <div>
                <label
                  htmlFor="old-password-input"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1"
                >
                  Old Password
                </label>
                <input
                  id="old-password-input"
                  type="password"
                  required
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  placeholder="Enter your old password"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-4 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="new-password-input"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1"
                >
                  New Password
                </label>
                <input
                  id="new-password-input"
                  type="password"
                  minLength={6}
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Enter new password (min 6 chars)"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-4 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="confirm-password-input"
                  className="block text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-1"
                >
                  Confirm New Password
                </label>
                <input
                  id="confirm-password-input"
                  type="password"
                  minLength={6}
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter new password"
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--input-bg)] px-4 py-2.5 text-sm text-[var(--text-primary)] focus:border-[var(--primary)] focus:outline-none"
                />
              </div>

              {passwordError && (
                <p className="flex items-center gap-1.5 text-xs text-[var(--critical)]">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{passwordError}</span>
                </p>
              )}
              {passwordStatus && (
                <p className="flex items-center gap-1.5 text-xs text-[var(--safe)]">
                  <CheckCircle className="h-4 w-4 shrink-0" />
                  <span>{passwordStatus}</span>
                </p>
              )}
              <PrimaryButton type="submit" size="sm" disabled={passwordLoading}>
                {passwordLoading ? 'Saving...' : 'Save Password'}
              </PrimaryButton>
            </form>
          </GlassCard>

          <div>
            <SecondaryButton onClick={handleLogout}>
              <LogOut className="h-4 w-4" />
              <span>Log Out</span>
            </SecondaryButton>
          </div>
        </div>
      </div>
    </section>
  );
}
