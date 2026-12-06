import { Sparkles } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import FeaturesSection from '../components/sections/FeaturesSection';
import FinalCtaSection from '../components/sections/FinalCtaSection';
import { useTranslation } from '../hooks/useTranslation';

export default function FeaturesPage() {
  const { t } = useTranslation();

  return (
    <>
      <PageHeader
        icon={Sparkles}
        badge={t.pages.features.badge}
        title={t.pages.features.title}
        subtitle={t.pages.features.subtitle}
      />
      <FeaturesSection />
      <FinalCtaSection />
    </>
  );
}
