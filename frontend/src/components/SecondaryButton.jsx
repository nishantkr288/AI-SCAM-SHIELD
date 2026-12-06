import { forwardRef } from 'react';

const SecondaryButton = forwardRef(function SecondaryButton(
  {
    children,
    className = '',
    size = 'md',
    type = 'button',
    disabled = false,
    ...props
  },
  ref
) {
  const sizeClasses = {
    sm: 'px-4 py-2 text-xs',
    md: 'px-5 py-2.5 text-sm',
    lg: 'px-7 py-3.5 text-base',
  }[size] || 'px-5 py-2.5 text-sm';

  return (
    <button
      ref={ref}
      type={type}
      disabled={disabled}
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold border border-[var(--border)] bg-[var(--surface)]/80 text-[var(--text-primary)] hover:border-[var(--primary)]/50 hover:bg-[var(--surface-elevated)] active:scale-[0.99] transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${sizeClasses} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
});

export default SecondaryButton;
