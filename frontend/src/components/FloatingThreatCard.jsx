import { motion, useReducedMotion } from 'framer-motion';

export default function FloatingThreatCard({
  icon: Icon,
  title,
  description,
  badgeText,
  tone = 'primary',
  className = '',
  delay = 0,
}) {
  const prefersReducedMotion = useReducedMotion();

  const toneColor =
    {
      critical: '#EF4444',
      primary: '#00D4FF',
      secondary: '#4263FF',
      safe: '#22C55E',
    }[tone] || '#00D4FF';

  const floatDuration = 4.6 + delay * 2.4;

  return (
    <motion.div
      initial={{ opacity: 0, y: 18, scale: 0.96 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}
      className={className}
    >
      <motion.div
        animate={
          prefersReducedMotion
            ? undefined
            : {
                y: [0, -7, 0],
                rotate: [0, 0.7, -0.5, 0],
              }
        }
        transition={
          prefersReducedMotion
            ? undefined
            : {
                duration: floatDuration,
                repeat: Infinity,
                ease: 'easeInOut',
                delay: delay * 0.8,
              }
        }
        whileHover={
          prefersReducedMotion
            ? undefined
            : {
                y: -6,
                scale: 1.03,
                transition: { type: 'spring', stiffness: 320, damping: 22 },
              }
        }
        className="group relative overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--surface)]/90 px-3.5 py-2.5 backdrop-blur-xl shadow-[0_12px_32px_rgba(0,0,0,0.32)] transition-colors duration-300 hover:border-[var(--border-strong)] max-w-[215px]"
        style={{
          boxShadow: `0 14px 34px rgba(0, 0, 0, 0.35), 0 0 22px ${toneColor}14`,
        }}
      >
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background: `radial-gradient(120px circle at 20% 15%, ${toneColor}18, transparent 70%)`,
          }}
        />
        <div className="relative flex items-start gap-2.5">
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
    </motion.div>
  );
}
