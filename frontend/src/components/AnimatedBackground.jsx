export default function AnimatedBackground({ variant = 'hero' }) {
  return (
    <div
      className="pointer-events-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Subtle thin grid pattern */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage:
            'linear-gradient(to right, var(--grid-line) 1px, transparent 1px), linear-gradient(to bottom, var(--grid-line) 1px, transparent 1px)',
          backgroundSize: '56px 56px',
          maskImage:
            variant === 'hero'
              ? 'radial-gradient(ellipse 85% 75% at 50% 35%, black 35%, transparent 100%)'
              : 'radial-gradient(ellipse 90% 80% at 50% 50%, black 20%, transparent 100%)',
        }}
      />

      {/* Ambient radial glows */}
      <div
        className="absolute -top-36 left-1/4 h-[460px] w-[460px] rounded-full blur-[120px]"
        style={{ background: 'var(--glow-primary)' }}
      />
      <div
        className="absolute top-1/3 right-1/6 h-[380px] w-[380px] rounded-full blur-[130px]"
        style={{ background: 'var(--glow-secondary)' }}
      />
    </div>
  );
}
