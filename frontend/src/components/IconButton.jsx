import { forwardRef } from 'react';

const IconButton = forwardRef(function IconButton(
  { children, className = '', label, type = 'button', ...props },
  ref
) {
  return (
    <button
      ref={ref}
      type={type}
      aria-label={label}
      title={label}
      className={`inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface)]/70 text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--primary)]/40 hover:bg-[var(--surface-elevated)] transition-colors duration-200 cursor-pointer ${className}`}
      {...props}
    >
      {children}
    </button>
  );
});

export default IconButton;
