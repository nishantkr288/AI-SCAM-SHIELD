import { Lock } from 'lucide-react';
import LegalPageLayout from '../components/LegalPageLayout';
import { useTranslation } from '../hooks/useTranslation';

const PRIVACY_SECTIONS = [
  {
    id: 'introduction',
    title: '1. Introduction',
    paragraphs: [
      'AI Scam Shield ("we", "our", "the Platform") is committed to protecting your privacy and keeping your account data fully secure. This Privacy Policy explains how your information is protected, processed, and kept safe when you use our platform.',
    ],
  },
  {
    id: 'password-security',
    title: '2. Password Security (#Hash Protection) & Change Password',
    paragraphs: [
      'Your account security is our highest priority. Every password you create is protected using strong cryptographic hashing (#hash) and is never stored or readable in plain text anywhere on our servers.',
      'You remain in full control of your credentials: you can securely change your password anytime from Account Settings or reset a forgotten password through the Forgot Password flow.',
    ],
  },
  {
    id: 'account-auth-data',
    title: '3. Account and Profile Data',
    paragraphs: [
      'We collect only the minimal account details required to operate your security workspace—such as your registered email address, display name, email verification status, and preferred language. We never sell or rent your personal information.',
    ],
  },
  {
    id: 'scan-content',
    title: '4. Scan Content and Uploaded Screenshots',
    paragraphs: [
      'When you submit a suspicious message, email, URL, AI Safety Assistant query, or screenshot (PNG, JPG, JPEG, or WEBP up to 5 MB), it is transmitted over encrypted HTTPS solely to generate your real-time scam risk analysis.',
      'Raw message bodies, raw email bodies, and uploaded screenshot binaries are NOT saved in your scan history. Only sanitized analysis summaries, risk scores, indicator explanations, and recommended safety actions are kept for your downloadable reports.',
    ],
  },
  {
    id: 'payment-security',
    title: '5. Payment and Credit Wallet Security',
    paragraphs: [
      'All credit purchases are handled over encrypted checkout sessions. We never ask for or store your UPI PIN, bank password, or card credentials. Only your order reference, credit quantity, payment status, and receipt details are maintained so you can track your Credit Wallet and download receipts.',
    ],
  },
  {
    id: 'cookies-storage',
    title: '6. Session & Language Preferences',
    paragraphs: [
      'We use secure browser session storage and localStorage strictly to keep your authenticated session active and remember your chosen response language (English, Hindi, or Hinglish) once signed in. Logged-out visitors default to English.',
    ],
  },
  {
    id: 'data-security',
    title: '7. Full End-to-End Platform Safeguards',
    bullets: [
      'Encrypted HTTPS transport across all pages and API requests.',
      'Cryptographically hashed (#hash) password protection with self-service Change Password support.',
      'Mandatory email verification before accessing scanners, AI Assistant, or credit purchases.',
      'Strict per-user ownership checks on scan history, PDF reports, credit ledger, and payment receipts.',
    ],
  },
  {
    id: 'user-rights',
    title: '8. Account Controls & Deletion Requests',
    paragraphs: [
      'You can update your profile name, change your password, or adjust your language preference directly in Account Settings. To request account deletion, reach out via our Contact / Support page.',
    ],
  },
  {
    id: 'policy-updates',
    title: '9. Policy Updates & Contact',
    paragraphs: [
      'We may update this Privacy Policy as platform features evolve. For privacy questions, please use the Contact / Support page or email [Operator Support Email — configure before public launch].',
    ],
  },
];

export default function PrivacyPage() {
  const { t } = useTranslation();

  return (
    <LegalPageLayout
      icon={Lock}
      badge={t.pages.privacy.badge}
      title={t.pages.privacy.title}
      subtitle="Your data is kept fully secure with encrypted transmission, cryptographically hashed (#hash) passwords, and self-service password controls."
      sections={PRIVACY_SECTIONS}
    />
  );
}
