export default function SecurityBadge({
  icon: Icon,
  label,
  tone = 'primary',
  className = '',
}) {
  const toneStyles = {
    primary: 'border-[var(--primary)]/30 bg-[var(--primary)]/10 text-[var(--primary)]',
    safe: 'border-[var(--safe)]/30 bg-[var(--safe)]/10 text-[var(--safe)]',
    medium: 'border-[var(--medium)]/30 bg-[var(--medium)]/10 text-[var(--medium)]',
    critical: 'border-[var(--critical)]/30 bg-[var(--critical)]/10 text-[var(--critical)]',
    neutral: 'border-[var(--border)] bg-[var(--surface)]/80 text-[var(--text-secondary)]',
  }[tone] || 'border-[var(--primary)]/30 bg-[var(--primary)]/10 text-[var(--primary)]';

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium ${toneStyles} ${className}`}
    >
      {Icon && <Icon className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />}
      <span>{label}</span>
    </span>
  );
}
