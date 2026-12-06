import { ShieldAlert } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import ScamAwarenessSection from '../components/sections/ScamAwarenessSection';
import TrustPrivacySection from '../components/sections/TrustPrivacySection';
import FinalCtaSection from '../components/sections/FinalCtaSection';
import { useTranslation } from '../hooks/useTranslation';

export default function SafetyCenterPage() {
  const { t } = useTranslation();

  return (
    <>
      <PageHeader
        icon={ShieldAlert}
        badge={t.pages.safetyCenter.badge}
        title={t.pages.safetyCenter.title}
        subtitle={t.pages.safetyCenter.subtitle}
      />
      <ScamAwarenessSection />
      <TrustPrivacySection />
      <FinalCtaSection />
    </>
  );
}
