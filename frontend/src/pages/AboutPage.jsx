import { Bot, Eye, Lock, Shield, Sparkles, Target } from 'lucide-react';
import PageHeader from '../components/PageHeader';
import GlassCard from '../components/GlassCard';
import TrustPrivacySection from '../components/sections/TrustPrivacySection';
import FinalCtaSection from '../components/sections/FinalCtaSection';

const ABOUT_BLOCKS = [
  {
    icon: Shield,
    title: 'What AI Scam Shield Is',
    body: 'AI Scam Shield is an AI-assisted digital threat analysis platform designed to help everyday users inspect suspicious SMS messages, WhatsApp forwards, emails, website URLs, and screenshots before clicking, replying, or sending money.',
  },
  {
    icon: Target,
    title: 'Why Digital Scams Are a Serious Problem',
    body: 'Modern phishing, fake KYC alerts, UPI collect traps, impersonation emails, and lookalike domains rely on urgency and social engineering. Even cautious users can be caught off guard without a fast way to verify red flags.',
  },
  {
    icon: Sparkles,
    title: 'Our Mission',
    body: 'Our mission is to make digital safety accessible and understandable. Instead of opaque "blocked" warnings, AI Scam Shield explains why a message or link looks risky and what safe steps to take next.',
  },
  {
    icon: Eye,
    title: 'Multi-Channel Scam Inspection',
    body: 'Users can scan suspicious text messages, email headers and bodies, web URLs, and uploaded screenshots from one unified workspace—and download structured PDF scan reports for personal records.',
  },
  {
    icon: Bot,
    title: 'AI Safety Assistant',
    body: 'Our AI Safety Assistant lets users ask follow-up questions in English, Hindi, or Hinglish—using text, voice input, or uploaded screenshots—to better understand suspicious situations in plain language.',
  },
  {
    icon: Lock,
    title: 'Responsible AI & Privacy-First Design',
    body: 'We pair Google Gemini analysis with rule-based heuristics and explainable risk scoring. Raw message bodies, email bodies, and uploaded screenshots are never persisted in scan history records, and every automated result includes clear limitation disclaimers.',
  },
];

export default function AboutPage() {
  return (
    <>
      <PageHeader
        icon={Shield}
        badge="About AI Scam Shield"
        title="Detect. Explain. Prevent Digital Scams."
        subtitle="Building transparent, privacy-conscious AI safety tools that help people spot phishing, impersonation, and financial fraud early."
      />

      <section className="py-14 sm:py-20">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8 space-y-10">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {ABOUT_BLOCKS.map(({ icon: Icon, title, body }) => (
              <GlassCard key={title} className="p-6 sm:p-7 flex flex-col">
                <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--primary)]/30 bg-[var(--primary)]/10 text-[var(--primary)]">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-lg font-bold text-[var(--text-primary)]">{title}</h2>
                <p className="mt-2.5 text-sm leading-relaxed text-[var(--text-secondary)]">
                  {body}
                </p>
              </GlassCard>
            ))}
          </div>

          <GlassCard className="p-7 sm:p-9">
            <h2 className="text-xl font-bold text-[var(--text-primary)]">
              Product Vision &amp; Transparency
            </h2>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[var(--text-secondary)]">
              AI Scam Shield is built around honest, explainable cybersecurity guidance. No automated system can guarantee 100% detection of every evolving scam, so we combine AI reasoning with clear red-flag breakdowns and encourage users to independently verify sensitive banking, OTP, and account requests through official channels.
            </p>
          </GlassCard>
        </div>
      </section>

      <TrustPrivacySection />
      <FinalCtaSection />
    </>
  );
}
