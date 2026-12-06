import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Briefcase,
  Gift,
  Globe,
  KeyRound,
  Smartphone,
  TrendingUp,
} from 'lucide-react';
import { motion } from 'framer-motion';
import GlassCard from '../GlassCard';
import SectionHeading from '../SectionHeading';
import { useTranslation } from '../../hooks/useTranslation';

const SCAM_ICONS = {
  upi: Smartphone,
  otp: KeyRound,
  jobs: Briefcase,
  phishing: Globe,
  investment: TrendingUp,
  lottery: Gift,
};

export default function ScamAwarenessSection() {
  const { t } = useTranslation();

  return (
    <section id="awareness" className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={t.scamAwareness.eyebrow}
          title={t.scamAwareness.heading}
          subtitle={t.scamAwareness.subtitle}
        />

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {t.scamAwareness.items.map((item, idx) => {
            const Icon = SCAM_ICONS[item.id] || AlertTriangle;
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.05 }}
              >
                <GlassCard hover className="flex h-full flex-col justify-between p-6">
                  <div>
                    <div className="flex items-center gap-3 mb-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--medium)]/30 bg-[var(--medium)]/10 text-[var(--medium)]">
                        <Icon className="h-5 w-5" strokeWidth={1.9} />
                      </div>
                      <h3 className="text-base font-bold text-[var(--text-primary)]">
                        {item.title}
                      </h3>
                    </div>

                    <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
                      {item.explanation}
                    </p>

                    <div className="mt-4 rounded-xl border border-[var(--border)] bg-[var(--surface-elevated)]/65 p-3">
                      <p className="text-xs font-semibold text-[var(--medium)]">
                        {t.scamAwareness.warningLabel}
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--text-primary)]">
                        {item.warningSign}
                      </p>
                    </div>
                  </div>

                  <div className="mt-5 pt-3 border-t border-[var(--border)]">
                    <Link
                      to="/safety-center"
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-[var(--primary)] hover:opacity-80 transition-opacity"
                    >
                      <span>{t.common.learnMore}</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </div>
                </GlassCard>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
