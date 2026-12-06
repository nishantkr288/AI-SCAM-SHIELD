import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  EmailAuthProvider,
  onAuthStateChanged,
  reauthenticateWithCredential,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  updateProfile,
} from 'firebase/auth';
import { firebaseAuth, isFirebaseClientConfigured } from '../config/firebase';
import { bootstrapWallet, updateUserProfile } from '../services/api';

export const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [authVersion, setAuthVersion] = useState(0);
  const [profile, setProfile] = useState(null);
  const [wallet, setWallet] = useState(null);
  const [trialClaimed, setTrialClaimed] = useState(false);
  const [loading, setLoading] = useState(true);
  const [walletLoading, setWalletLoading] = useState(false);

  const syncWallet = useCallback(async (firebaseUser) => {
    if (!firebaseUser || !firebaseUser.emailVerified) {
      setWallet(null);
      setProfile(null);
      setTrialClaimed(false);
      return null;
    }

    setWalletLoading(true);
    try {
      await firebaseUser.getIdToken(true);
      const res = await bootstrapWallet();
      if (res?.success && res?.data) {
        setWallet(res.data.wallet);
        setProfile(res.data.user || null);
        setTrialClaimed(Boolean(res.data.user?.trialClaimed));
        return res.data;
      }
    } catch {
      // Wallet sync may fail if backend is offline; keep auth session intact
    } finally {
      setWalletLoading(false);
    }
    return null;
  }, []);

  useEffect(() => {
    if (!firebaseAuth) {
      setLoading(false);
      return undefined;
    }

    const unsubscribe = onAuthStateChanged(firebaseAuth, async (firebaseUser) => {
      setUser(firebaseUser);
      setLoading(false);
      if (firebaseUser) {
        await syncWallet(firebaseUser);
      } else {
        setWallet(null);
        setProfile(null);
        setTrialClaimed(false);
      }
    });

    return () => unsubscribe();
  }, [syncWallet]);

  const register = async ({ name, email, password }) => {
    if (!firebaseAuth) {
      throw new Error('Firebase authentication is not configured.');
    }
    const cred = await createUserWithEmailAndPassword(firebaseAuth, email, password);
    if (name?.trim()) {
      await updateProfile(cred.user, { displayName: name.trim() });
    }
    await sendEmailVerification(cred.user);
    setUser({ ...cred.user });
    return cred.user;
  };

  const login = async ({ email, password }) => {
    if (!firebaseAuth) {
      throw new Error('Firebase authentication is not configured.');
    }
    const cred = await signInWithEmailAndPassword(firebaseAuth, email, password);
    await reload(cred.user);
    const refreshed = firebaseAuth.currentUser;
    setUser(refreshed);
    await syncWallet(refreshed);
    return refreshed;
  };

  const logout = async () => {
    if (!firebaseAuth) return;
    await signOut(firebaseAuth);
    setUser(null);
    setProfile(null);
    setWallet(null);
    setTrialClaimed(false);
  };

  const resetPassword = async (email) => {
    if (!firebaseAuth) {
      throw new Error('Firebase authentication is not configured.');
    }
    await sendPasswordResetEmail(firebaseAuth, email);
  };

  const changePassword = async (currentPassword, newPassword) => {
    if (!firebaseAuth?.currentUser) {
      throw new Error('You must be logged in to update your password.');
    }
    if (!currentPassword) {
      throw new Error('Please enter your current (old) password.');
    }
    const credential = EmailAuthProvider.credential(
      firebaseAuth.currentUser.email,
      currentPassword
    );
    await reauthenticateWithCredential(firebaseAuth.currentUser, credential);
    await updatePassword(firebaseAuth.currentUser, newPassword);
  };

  const updateAccountProfile = async ({ displayName }) => {
    if (!firebaseAuth?.currentUser) {
      throw new Error('You must be logged in to update your profile.');
    }
    const cleanName = String(displayName || '').trim();
    if (cleanName.length < 2) {
      throw new Error('Full name must be at least 2 characters.');
    }

    await updateProfile(firebaseAuth.currentUser, { displayName: cleanName });
    const res = await updateUserProfile({ displayName: cleanName });
    await reload(firebaseAuth.currentUser);
    setUser({ ...firebaseAuth.currentUser });
    if (res?.success && res?.data) {
      setProfile(res.data);
    }
    return res?.data;
  };

  const resendVerification = async () => {
    if (!firebaseAuth?.currentUser) {
      throw new Error('No authenticated user.');
    }
    await sendEmailVerification(firebaseAuth.currentUser);
  };

  const refreshUserAndWallet = async () => {
    if (!firebaseAuth?.currentUser) return null;
    await reload(firebaseAuth.currentUser);
    const refreshed = firebaseAuth.currentUser;
    if (refreshed?.emailVerified) {
      await refreshed.getIdToken(true);
    }
    setUser(refreshed);
    setAuthVersion((v) => v + 1);
    const synced = await syncWallet(refreshed);
    return {
      emailVerified: Boolean(refreshed?.emailVerified),
      syncData: synced,
    };
  };

  const value = useMemo(
    () => ({
      user,
      authVersion,
      profile,
      wallet,
      trialClaimed,
      loading,
      walletLoading,
      isConfigured: isFirebaseClientConfigured,
      isAuthenticated: Boolean(user),
      isEmailVerified: Boolean(user?.emailVerified),
      register,
      login,
      logout,
      resetPassword,
      changePassword,
      updateAccountProfile,
      resendVerification,
      refreshUserAndWallet,
      syncWallet,
    }),
    [user, authVersion, profile, wallet, trialClaimed, loading, walletLoading, syncWallet]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
