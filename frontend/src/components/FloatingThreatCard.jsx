import { motion } from 'framer-motion';

export default function FloatingThreatCard({
  icon: Icon,
  title,
  description,
  badgeText,
  tone = 'primary',
  className = '',
  delay = 0,
}) {
  const toneColor =
    {
      critical: '#EF4444',
      primary: '#00D4FF',
      secondary: '#4263FF',
      safe: '#22C55E',
    }[tone] || '#00D4FF';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
      className={`rounded-xl border border-[var(--border)] bg-[var(--surface)]/90 px-3.5 py-2.5 backdrop-blur-md shadow-[0_12px_32px_rgba(0,0,0,0.28)] max-w-[215px] ${className}`}
    >
      <div className="flex items-start gap-2.5">
        <div
          className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border"
          style={{
            backgroundColor: `${toneColor}18`,
            borderColor: `${toneColor}40`,
            color: toneColor,
          }}
        >
          {Icon && <Icon className="h-4 w-4" strokeWidth={2} />}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <span
              className="text-[10px] font-bold uppercase tracking-wider truncate"
              style={{ color: toneColor }}
            >
              {title}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-[var(--text-primary)] font-medium leading-snug">
            {description}
          </p>
          {badgeText && (
            <span className="mt-1 inline-block text-[10px] text-[var(--text-secondary)]">
              {badgeText}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}
