export default function GlassCard({
  children,
  className = '',
  hover = false,
  as: Component = 'div',
  onMouseMove,
  ...props
}) {
  const handleMouseMove = (e) => {
    if (hover) {
      const rect = e.currentTarget.getBoundingClientRect();
      e.currentTarget.style.setProperty('--mx', `${e.clientX - rect.left}px`);
      e.currentTarget.style.setProperty('--my', `${e.clientY - rect.top}px`);
    }
    if (onMouseMove) onMouseMove(e);
  };

  return (
    <Component
      onMouseMove={handleMouseMove}
      className={`group relative rounded-2xl border border-[var(--border)] bg-[var(--card-bg)] backdrop-blur-md transition-all duration-300 ${
        hover
          ? 'overflow-hidden hover:-translate-y-1 hover:border-[var(--border-strong)] hover:shadow-[0_16px_40px_rgba(0,0,0,0.22)]'
          : ''
      } ${className}`}
      {...props}
    >
      {hover && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
          style={{
            background:
              'radial-gradient(280px circle at var(--mx, 50%) var(--my, 50%), rgba(0, 212, 255, 0.10), transparent 70%)',
          }}
        />
      )}
      {children}
    </Component>
  );
}
