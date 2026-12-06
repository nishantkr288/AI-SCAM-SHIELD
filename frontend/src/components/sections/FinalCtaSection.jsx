import { useNavigate } from 'react-router-dom';
import { ArrowRight, ShieldCheck } from 'lucide-react';
import PrimaryButton from '../PrimaryButton';
import { useTranslation } from '../../hooks/useTranslation';

export default function FinalCtaSection() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const handleCta = () => {
    const el = document.getElementById('quick-scan');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    navigate('/#quick-scan');
  };

  return (
    <section className="py-16 sm:py-24">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="relative overflow-hidden rounded-3xl border border-[var(--border-strong)] bg-gradient-to-br from-[var(--surface)] via-[var(--surface-elevated)] to-[var(--surface)] p-8 sm:p-12 lg:p-16 text-center shadow-[0_24px_60px_rgba(0,0,0,0.28)]">
          <div
            className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 h-64 w-96 rounded-full bg-[#00D4FF]/15 blur-[90px]"
            aria-hidden="true"
          />

          <div className="relative">
            <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border border-[var(--primary)]/35 bg-[var(--primary)]/12 text-[var(--primary)]">
              <ShieldCheck className="h-6 w-6" strokeWidth={2} />
            </div>

            <h2 className="text-3xl sm:text-4xl font-bold tracking-tight text-[var(--text-primary)]">
              {t.cta.heading}
            </h2>
            <p className="mt-4 mx-auto max-w-2xl text-base sm:text-lg text-[var(--text-secondary)]">
              {t.cta.description}
            </p>

            <div className="mt-8 flex justify-center">
              <PrimaryButton size="lg" onClick={handleCta}>
                <span>{t.cta.button}</span>
                <ArrowRight className="h-4 w-4" />
              </PrimaryButton>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
