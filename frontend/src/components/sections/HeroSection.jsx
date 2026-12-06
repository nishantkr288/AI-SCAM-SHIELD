import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Globe,
  Loader2,
  ShieldAlert,
  Sparkles,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { motion } from 'framer-motion';
import AnimatedBackground from '../AnimatedBackground';
import PrimaryButton from '../PrimaryButton';
import SecondaryButton from '../SecondaryButton';
import SecurityBadge from '../SecurityBadge';
import Shield3D from '../Shield3D';
import FloatingThreatCard from '../FloatingThreatCard';
import { useTranslation } from '../../hooks/useTranslation';
import { checkBackendHealth } from '../../services/api';

const API_STATUS = {
  CHECKING: 'checking',
  CONNECTED: 'connected',
  DISCONNECTED: 'disconnected',
};

export default function HeroSection() {
  const { t } = useTranslation();
  const [apiStatus, setApiStatus] = useState(API_STATUS.CHECKING);

  useEffect(() => {
    let mounted = true;
    const verify = async () => {
      try {
        const data = await checkBackendHealth();
        if (!mounted) return;
        setApiStatus(
          data?.success && data?.status === 'healthy'
            ? API_STATUS.CONNECTED
            : API_STATUS.DISCONNECTED
        );
      } catch {
        if (!mounted) return;
        setApiStatus(API_STATUS.DISCONNECTED);
      }
    };
    verify();
    return () => {
      mounted = false;
    };
  }, []);

  const scrollToSection = (id) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <section className="relative overflow-hidden pt-12 pb-16 sm:pt-16 sm:pb-24 lg:pt-20 lg:pb-28">
      <AnimatedBackground variant="hero" />

      <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-8">
          {/* Left Column */}
          <motion.div
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="lg:col-span-6 text-center lg:text-left"
          >
            <div className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5 mb-6">
              <SecurityBadge icon={Sparkles} label={t.hero.eyebrow} tone="primary" />

              {apiStatus === API_STATUS.CHECKING && (
                <SecurityBadge
                  icon={Loader2}
                  label={t.common.apiStatus.checking}
                  tone="neutral"
                />
              )}
              {apiStatus === API_STATUS.CONNECTED && (
                <SecurityBadge
                  icon={Wifi}
                  label={t.common.apiStatus.connected}
                  tone="safe"
                />
              )}
              {apiStatus === API_STATUS.DISCONNECTED && (
                <SecurityBadge
                  icon={WifiOff}
                  label={t.common.apiStatus.disconnected}
                  tone="critical"
                />
              )}
            </div>

            <motion.h1
              initial={{ opacity: 0, y: 14, filter: 'blur(6px)' }}
              animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
              transition={{ duration: 0.55, delay: 0.08, ease: [0.22, 1, 0.36, 1] }}
              className="text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight text-[var(--text-primary)] leading-[1.08]"
            >
              {t.hero.headlineStart}
              <span className="bg-gradient-to-r from-[#00D4FF] via-[#38BDF8] to-[#8B5CF6] bg-clip-text text-transparent">
                {t.hero.headlineHighlight}
              </span>
            </motion.h1>

            <p className="mt-6 max-w-xl mx-auto lg:mx-0 text-base sm:text-lg leading-relaxed text-[var(--text-secondary)]">
              {t.hero.subtitle}
            </p>

            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5">
              <PrimaryButton
                size="lg"
                onClick={() => scrollToSection('quick-scan')}
                className="w-full sm:w-auto"
              >
                <span>{t.hero.primaryCta}</span>
                <ArrowRight className="h-4 w-4" />
              </PrimaryButton>

              <SecondaryButton
                size="lg"
                onClick={() => scrollToSection('features-section')}
                className="w-full sm:w-auto"
              >
                <span>{t.hero.secondaryCta}</span>
              </SecondaryButton>
            </div>

            <p className="mt-6 text-xs sm:text-sm font-medium text-[var(--text-secondary)]">
              {t.hero.trustMicrocopy}
            </p>
          </motion.div>

          {/* Right Column: 3D Shield + Decorative Floating Threat Cards */}
          <div className="relative lg:col-span-6">
            <Shield3D />

            {/* Decorative product illustration cards (hidden on very small screens to avoid overlap, shown cleanly on sm+) */}
            <FloatingThreatCard
              icon={ShieldAlert}
              title={t.hero.cards.phishingTitle}
              description={t.hero.cards.phishingDesc}
              badgeText={t.hero.cards.illustrativeTag}
              tone="critical"
              delay={0.2}
              className="hidden sm:block absolute top-4 left-0 lg:-left-2"
            />

            <FloatingThreatCard
              icon={Globe}
              title={t.hero.cards.urlTitle}
              description={t.hero.cards.urlDesc}
              badgeText={t.hero.cards.illustrativeTag}
              tone="primary"
              delay={0.35}
              className="hidden sm:block absolute bottom-8 left-2 lg:left-0"
            />

            <FloatingThreatCard
              icon={Sparkles}
              title={t.hero.cards.aiTitle}
              description={t.hero.cards.aiDesc}
              badgeText={t.hero.cards.illustrativeTag}
              tone="secondary"
              delay={0.5}
              className="hidden sm:block absolute top-1/2 -translate-y-1/2 right-0 lg:-right-2"
            />
          </div>
        </div>
      </div>
    </section>
  );
}
