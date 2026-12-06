import { BrainCircuit, ShieldAlert, ShieldCheck, Upload } from 'lucide-react';
import SectionHeading from '../SectionHeading';
import WorkflowStep from '../WorkflowStep';
import { useTranslation } from '../../hooks/useTranslation';

const STEP_ICONS = [Upload, BrainCircuit, ShieldAlert, ShieldCheck];

export default function HowItWorksSection() {
  const { t } = useTranslation();

  return (
    <section
      id="how-it-works-section"
      className="py-16 sm:py-24 border-y border-[var(--border)] bg-[var(--background-secondary)]/55"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          eyebrow={t.howItWorks.eyebrow}
          title={t.howItWorks.heading}
          subtitle={t.howItWorks.subtitle}
        />

        <div className="mt-14 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {t.howItWorks.steps.map((step, idx) => (
            <WorkflowStep
              key={step.number}
              index={idx}
              number={step.number}
              title={step.title}
              description={step.description}
              icon={STEP_ICONS[idx] || Upload}
              isLast={idx === t.howItWorks.steps.length - 1}
            />
          ))}
        </div>
      </div>
    </section>
  );
}
