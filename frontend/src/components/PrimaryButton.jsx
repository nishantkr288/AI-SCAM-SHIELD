import { forwardRef } from 'react';

const PrimaryButton = forwardRef(function PrimaryButton(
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
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold text-[#070B16] bg-gradient-to-r from-[#00D4FF] to-[#4263FF] shadow-[0_8px_24px_rgba(0,212,255,0.22)] hover:shadow-[0_12px_32px_rgba(0,212,255,0.34)] hover:brightness-105 active:scale-[0.99] transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${sizeClasses} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
});

export default PrimaryButton;
