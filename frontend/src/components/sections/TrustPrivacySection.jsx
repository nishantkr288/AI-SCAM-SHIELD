import { CheckCircle, Eye, Fingerprint, Lock } from 'lucide-react';
import { motion } from 'framer-motion';
import GlassCard from '../GlassCard';
import SectionHeading from '../SectionHeading';
import { useTranslation } from '../../hooks/useTranslation';

const TRUST_ICONS = [Eye, Fingerprint, Lock, CheckCircle];

export default function TrustPrivacySection() {
  const { t } = useTranslation();

  return (
    <section className="py-16 sm:py-24 border-t border-[var(--border)] bg-[var(--background-secondary)]/55">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={t.trust.eyebrow}
          title={t.trust.heading}
          subtitle={t.trust.subtitle}
        />

        <div className="mt-12 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {t.trust.items.map((item, idx) => {
            const Icon = TRUST_ICONS[idx] || Lock;
            return (
              <motion.div
                key={item.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.4, delay: idx * 0.06 }}
              >
                <GlassCard className="h-full p-6">
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--primary)]/30 bg-[var(--primary)]/10 text-[var(--primary)]">
                    <Icon className="h-5 w-5" strokeWidth={1.9} />
                  </div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[var(--text-secondary)]">
                    {item.description}
                  </p>
                </GlassCard>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
