import { useId } from 'react';

/**
 * Custom AI Scam Shield SVG Logo.
 * Supports `full` (horizontal) and `icon` (compact) variants
 * in AI Scam Shield's dark cybersecurity palette.
 */
export default function Logo({
  size = 'md',
  layout = 'full',
  surface = 'dark',
  className = '',
}) {
  const uid = useId().replace(/:/g, '');
  const useDarkPalette = surface !== 'light';

  const dimensions = {
    sm: { icon: 28, text: 'text-sm' },
    md: { icon: 34, text: 'text-base' },
    lg: { icon: 42, text: 'text-xl' },
  }[size] || { icon: 34, text: 'text-base' };

  const shieldStrokeId = `shieldStroke-${uid}`;
  const circuitGradId = `circuitGrad-${uid}`;
  const shieldFill = useDarkPalette ? '#0C1222' : '#FFFFFF';
  const nodeCore = useDarkPalette ? '#F8FAFC' : '#0F172A';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <svg
        width={dimensions.icon}
        height={dimensions.icon}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        <defs>
          <linearGradient
            id={shieldStrokeId}
            x1="10"
            y1="6"
            x2="54"
            y2="58"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#00D4FF" />
            <stop offset="55%" stopColor="#4263FF" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
          <linearGradient
            id={circuitGradId}
            x1="20"
            y1="16"
            x2="44"
            y2="46"
            gradientUnits="userSpaceOnUse"
          >
            <stop offset="0%" stopColor="#00D4FF" />
            <stop offset="100%" stopColor="#4263FF" />
          </linearGradient>
        </defs>

        {/* Outer geometric shield */}
        <path
          d="M32 6L10 15.5V30.5C10 44.2 19.3 55.2 32 59C44.7 55.2 54 44.2 54 30.5V15.5L32 6Z"
          fill={shieldFill}
          stroke={`url(#${shieldStrokeId})`}
          strokeWidth="3.2"
          strokeLinejoin="round"
        />

        {/* Subtle inner bevel */}
        <path
          d="M32 11.5L15 19V30.2C15 41.2 22.3 50.1 32 53.3C41.7 50.1 49 41.2 49 30.2V19L32 11.5Z"
          stroke={`url(#${shieldStrokeId})`}
          strokeOpacity="0.24"
          strokeWidth="1.2"
          strokeLinejoin="round"
        />

        {/* AI Circuit / Neural Network */}
        <path
          d="M32 18V27.5M32 27.5L23.5 34M32 27.5L40.5 34M32 27.5V45"
          stroke={`url(#${circuitGradId})`}
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="32" cy="18" r="2.7" fill="#00D4FF" />
        <circle cx="23.5" cy="34" r="2.7" fill="#00D4FF" />
        <circle cx="40.5" cy="34" r="2.7" fill="#4263FF" />
        <circle cx="32" cy="45" r="2.7" fill="#8B5CF6" />
        <circle cx="32" cy="27.5" r="3.2" fill={nodeCore} stroke="#00D4FF" strokeWidth="1.5" />
      </svg>

      {layout === 'full' && (
        <span className="flex flex-col leading-none">
          <span
            className={`font-bold tracking-tight ${dimensions.text}`}
            style={{
              fontFamily: 'var(--font-heading)',
              color: useDarkPalette ? '#F8FAFC' : '#0F172A',
            }}
          >
            AI SCAM{' '}
            <span className="bg-gradient-to-r from-[#00D4FF] to-[#4263FF] bg-clip-text text-transparent">
              SHIELD
            </span>
          </span>
        </span>
      )}
    </span>
  );
}
