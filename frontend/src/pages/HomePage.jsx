import HeroSection from '../components/sections/HeroSection';
import QuickScanSection from '../components/sections/QuickScanSection';
import FeaturesSection from '../components/sections/FeaturesSection';
import HowItWorksSection from '../components/sections/HowItWorksSection';
import ScamAwarenessSection from '../components/sections/ScamAwarenessSection';
import TrustPrivacySection from '../components/sections/TrustPrivacySection';
import FinalCtaSection from '../components/sections/FinalCtaSection';

export default function HomePage() {
  return (
    <>
      <HeroSection />
      <QuickScanSection />
      <FeaturesSection />
      <HowItWorksSection />
      <ScamAwarenessSection />
      <TrustPrivacySection />
      <FinalCtaSection />
    </>
  );
}
