export default function GlassCard({
  children,
  className = '',
  hover = false,
  as: Component = 'div',
  ...props
}) {
  return (
    <Component
      className={`rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] backdrop-blur-md transition-all duration-300 ${
        hover
          ? 'hover:-translate-y-1 hover:border-[var(--border-strong)] hover:shadow-[0_16px_40px_rgba(0,0,0,0.22)]'
          : ''
      } ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
}
