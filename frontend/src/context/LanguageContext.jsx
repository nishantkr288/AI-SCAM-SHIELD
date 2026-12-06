import { createContext, useEffect, useMemo, useState } from 'react';
import en from '../translations/en';
import hi from '../translations/hi';
import hinglish from '../translations/hinglish';
import { useAuth } from '../hooks/useAuth';
import { updateUserProfile } from '../services/api';

export const LanguageContext = createContext(null);

const getStorageKey = (uid) => `ai_scam_shield_lang_${uid}`;
const dictionaries = { en, hi, hinglish };

export function LanguageProvider({ children }) {
  const { user, profile } = useAuth();
  const uid = user?.uid || null;

  const [language, setLanguageState] = useState('en');

  // Enforce English when logged out; restore saved profile/localStorage language when logged in
  useEffect(() => {
    if (!uid) {
      setLanguageState('en');
      return;
    }

    const profileLang = profile?.preferredLanguage;
    if (profileLang === 'en' || profileLang === 'hi' || profileLang === 'hinglish') {
      setLanguageState(profileLang);
      try {
        localStorage.setItem(getStorageKey(uid), profileLang);
      } catch {
        // Ignore storage errors
      }
      return;
    }

    try {
      const saved = localStorage.getItem(getStorageKey(uid));
      if (saved === 'en' || saved === 'hi' || saved === 'hinglish') {
        setLanguageState(saved);
      } else {
        setLanguageState('en');
      }
    } catch {
      setLanguageState('en');
    }
  }, [uid, profile?.preferredLanguage]);

  useEffect(() => {
    document.documentElement.lang = language === 'hinglish' ? 'en' : language;
  }, [language]);

  const setLanguage = async (nextLang) => {
    if (!uid) return; // Only authenticated users can switch away from English
    if (nextLang !== 'en' && nextLang !== 'hi' && nextLang !== 'hinglish') return;

    setLanguageState(nextLang);
    try {
      localStorage.setItem(getStorageKey(uid), nextLang);
    } catch {
      // Ignore storage errors
    }

    try {
      await updateUserProfile({ preferredLanguage: nextLang });
    } catch {
      // Local state & localStorage remain updated even if backend sync is offline
    }
  };

  const value = useMemo(() => {
    const t = dictionaries[language] || dictionaries.en;
    return {
      language,
      setLanguage,
      canChangeLanguage: Boolean(uid),
      t,
    };
  }, [language, uid]);

  return (
    <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>
  );
}
