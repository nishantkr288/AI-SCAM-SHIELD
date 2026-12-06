import { Languages } from 'lucide-react';
import { useTranslation } from '../hooks/useTranslation';

const OPTIONS = [
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी (Hindi)' },
  { id: 'hinglish', label: 'Hinglish' },
];

export default function LanguageSelector({ className = '' }) {
  const { language, setLanguage, canChangeLanguage, t } = useTranslation();

  return (
    <div
      className={`inline-flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface)]/75 p-1 text-xs font-medium ${className}`}
      role="group"
      aria-label={t.common.languageLabel}
    >
      <span className="px-1.5 text-[var(--text-secondary)]" aria-hidden="true">
        <Languages className="h-3.5 w-3.5" strokeWidth={1.9} />
      </span>
      {OPTIONS.map((opt) => (
        <button
          key={opt.id}
          type="button"
          disabled={!canChangeLanguage}
          onClick={() => setLanguage(opt.id)}
          aria-pressed={language === opt.id}
          className={`rounded-lg px-2.5 py-1.5 transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
            language === opt.id
              ? 'bg-[var(--primary)]/18 text-[var(--primary)] font-semibold'
              : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
          }`}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
