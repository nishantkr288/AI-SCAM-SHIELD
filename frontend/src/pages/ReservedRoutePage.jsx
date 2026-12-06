import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import GlassCard from '../components/GlassCard';
import PrimaryButton from '../components/PrimaryButton';
import { useTranslation } from '../hooks/useTranslation';

export default function ReservedRoutePage({ routeLabel }) {
  const { t } = useTranslation();

  return (
    <>
      <PageHeader
        icon={ShieldCheck}
        badge={t.pages.reserved.badge}
        title={routeLabel || t.pages.reserved.title}
        subtitle={t.pages.reserved.subtitle}
      />

      <section className="py-14 sm:py-20">
        <div className="mx-auto max-w-xl px-4 sm:px-6 lg:px-8 text-center">
          <GlassCard className="p-8">
            <p className="text-sm leading-relaxed text-[var(--text-secondary)]">
              {t.common.comingSoonNote}
            </p>
            <div className="mt-6 flex justify-center">
              <Link to="/">
                <PrimaryButton>
                  <ArrowLeft className="h-4 w-4" />
                  <span>{t.common.backHome}</span>
                </PrimaryButton>
              </Link>
            </div>
          </GlassCard>
        </div>
      </section>
    </>
  );
}
