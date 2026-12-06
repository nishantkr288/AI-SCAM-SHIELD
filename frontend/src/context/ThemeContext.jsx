import { createContext, useEffect, useMemo } from 'react';

export const ThemeContext = createContext(null);

const STORAGE_KEY = 'ai_scam_shield_theme';

export function ThemeProvider({ children }) {
  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', 'dark');
    root.classList.add('dark');
    root.classList.remove('light');
    try {
      localStorage.setItem(STORAGE_KEY, 'dark');
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const value = useMemo(
    () => ({
      theme: 'dark',
      isDark: true,
    }),
    []
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
