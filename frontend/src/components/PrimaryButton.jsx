import { forwardRef } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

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
  const prefersReducedMotion = useReducedMotion();

  const sizeClasses = {
    sm: 'px-4 py-2 text-xs',
    md: 'px-5 py-2.5 text-sm',
    lg: 'px-7 py-3.5 text-base',
  }[size] || 'px-5 py-2.5 text-sm';

  return (
    <motion.button
      ref={ref}
      type={type}
      disabled={disabled}
      whileHover={
        disabled || prefersReducedMotion
          ? undefined
          : {
              y: -1.5,
              scale: 1.015,
              transition: { type: 'spring', stiffness: 380, damping: 24 },
            }
      }
      whileTap={
        disabled || prefersReducedMotion
          ? undefined
          : { scale: 0.985 }
      }
      className={`inline-flex items-center justify-center gap-2 rounded-xl font-semibold text-[#070B16] bg-gradient-to-r from-[#00D4FF] to-[#4263FF] shadow-[0_8px_24px_rgba(0,212,255,0.22)] hover:shadow-[0_12px_32px_rgba(0,212,255,0.34)] hover:brightness-105 transition-all duration-200 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${sizeClasses} ${className}`}
      {...props}
    >
      {children}
    </motion.button>
  );
});

export default PrimaryButton;
