import { Zap } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import HowItWorksSection from '../components/sections/HowItWorksSection';
import TrustPrivacySection from '../components/sections/TrustPrivacySection';
import FinalCtaSection from '../components/sections/FinalCtaSection';
import { useTranslation } from '../hooks/useTranslation';

export default function HowItWorksPage() {
  const { t } = useTranslation();

  return (
    <>
      <PageHeader
        icon={Zap}
        badge={t.pages.howItWorks.badge}
        title={t.pages.howItWorks.title}
        subtitle={t.pages.howItWorks.subtitle}
      />
      <HowItWorksSection />
      <TrustPrivacySection />
      <FinalCtaSection />
    </>
  );
}
