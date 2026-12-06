import { useNavigate } from 'react-router-dom';
import {
  Bot,
  Camera,
  FileText,
  Globe,
  Mail,
  MessageSquare,
} from 'lucide-react';
import FeatureCard from '../FeatureCard';
import SectionHeading from '../SectionHeading';
import { useTranslation } from '../../hooks/useTranslation';

const FEATURE_META = {
  'message-detector': { icon: MessageSquare, color: '#00D4FF' },
  'url-scanner': { icon: Globe, color: '#4263FF' },
  'email-analyzer': { icon: Mail, color: '#8B5CF6' },
  'screenshot-detection': { icon: Camera, color: '#00D4FF' },
  'ai-assistant': { icon: Bot, color: '#4263FF' },
  'threat-reports': { icon: FileText, color: '#8B5CF6' },
};

export default function FeaturesSection() {
  const { t } = useTranslation();
  const navigate = useNavigate();

  return (
    <section id="features-section" className="py-16 sm:py-24">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={t.features.eyebrow}
          title={t.features.heading}
          subtitle={t.features.subtitle}
        />

        <div className="mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
          {t.features.items.map((item, idx) => {
            const meta = FEATURE_META[item.id] || {
              icon: MessageSquare,
              color: '#00D4FF',
            };
            return (
              <FeatureCard
                key={item.id}
                index={idx}
                icon={meta.icon}
                title={item.title}
                description={item.description}
                tag={item.tag}
                accentColor={meta.color}
                learnMoreLabel={t.common.learnMore}
                featured={idx === 0 || idx === 5}
                onLearnMore={() => navigate('/features')}
              />
            );
          })}
        </div>
      </div>
    </section>
  );
}
