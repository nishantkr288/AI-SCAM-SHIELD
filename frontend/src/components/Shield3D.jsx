import { Component, Suspense, lazy, useEffect, useState } from 'react';
import Logo from './Logo';
import { useTranslation } from '../hooks/useTranslation';

const Shield3DCanvas = lazy(() => import('./Shield3DCanvas'));

class WebGLErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export function ShieldFallback() {
  const { t } = useTranslation();

  return (
    <div className="relative flex h-full w-full items-center justify-center">
      <div
        className="absolute h-64 w-64 rounded-full border border-[#00D4FF]/25 bg-gradient-to-br from-[#00D4FF]/10 via-[#4263FF]/10 to-[#8B5CF6]/10 blur-sm"
        aria-hidden="true"
      />
      <div
        className="absolute h-72 w-72 rounded-full border border-dashed border-[#4263FF]/30"
        aria-hidden="true"
      />
      <div className="relative flex flex-col items-center justify-center rounded-3xl border border-[var(--border-strong)] bg-[var(--surface)]/85 p-8 backdrop-blur-md shadow-[0_0_60px_rgba(0,212,255,0.16)]">
        <Logo size="lg" layout="icon" />
        <p className="mt-4 text-sm font-semibold text-[var(--text-primary)]">
          {t.hero.shieldFallbackTitle}
        </p>
        <p className="mt-1 text-xs text-[var(--text-secondary)]">
          {t.hero.shieldFallbackSubtitle}
        </p>
      </div>
    </div>
  );
}

export default function Shield3D({ className = '' }) {
  const [canRender3D, setCanRender3D] = useState(false);
  const [isMobile, setIsMobile] = useState(false);

  useEffect(() => {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const mobileQuery = window.matchMedia('(max-width: 767px)');
    setIsMobile(mobileQuery.matches);

    const handleResize = (e) => setIsMobile(e.matches);
    mobileQuery.addEventListener('change', handleResize);

    let hasWebGL = false;
    if (!reducedMotion) {
      try {
        const canvas = document.createElement('canvas');
        hasWebGL = !!(
          window.WebGLRenderingContext &&
          (canvas.getContext('webgl') || canvas.getContext('experimental-webgl'))
        );
      } catch {
        hasWebGL = false;
      }
    }

    setCanRender3D(hasWebGL && !reducedMotion);

    return () => {
      mobileQuery.removeEventListener('change', handleResize);
    };
  }, []);

  return (
    <div className={`relative h-[320px] sm:h-[380px] lg:h-[440px] w-full ${className}`}>
      {canRender3D ? (
        <WebGLErrorBoundary fallback={<ShieldFallback />}>
          <Suspense fallback={<ShieldFallback />}>
            <Shield3DCanvas isMobile={isMobile} />
          </Suspense>
        </WebGLErrorBoundary>
      ) : (
        <ShieldFallback />
      )}
    </div>
  );
}
