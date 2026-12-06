import { FileText } from 'lucide-react';
import LegalPageLayout from '../components/LegalPageLayout';
import { useTranslation } from '../hooks/useTranslation';

const TERMS_SECTIONS = [
  {
    id: 'acceptance',
    title: '1. Acceptance of Terms',
    paragraphs: [
      'By accessing or using AI Scam Shield, you agree to be bound by these Terms & Conditions. If you do not agree, do not use the platform.',
    ],
  },
  {
    id: 'service-description',
    title: '2. Service Description',
    paragraphs: [
      'AI Scam Shield provides AI-assisted risk analysis tools for messages, emails, URLs, screenshots, an AI Safety Assistant, downloadable PDF scan reports, and a credit-based usage wallet.',
    ],
  },
  {
    id: 'eligibility',
    title: '3. Eligibility',
    paragraphs: [
      'You must be legally capable of entering into a binding agreement in your jurisdiction to create an account or purchase credits.',
    ],
  },
  {
    id: 'registration',
    title: '4. Account Registration',
    paragraphs: [
      'You must provide accurate registration details and maintain the confidentiality of your login credentials.',
    ],
  },
  {
    id: 'email-verification',
    title: '5. Email Verification',
    paragraphs: [
      'Email verification is mandatory. Unverified accounts cannot access scanners, the AI Safety Assistant, credit purchases, or protected dashboard APIs.',
    ],
  },
  {
    id: 'account-security',
    title: '6. Account Security',
    paragraphs: [
      'You are responsible for all activity occurring under your account. Notify us immediately if you suspect unauthorized access.',
    ],
  },
  {
    id: 'free-trial',
    title: '7. Free Trial Credits',
    paragraphs: [
      'Eligible newly registered accounts receive a one-time reward of 10 free trial credits only after successful email verification. Duplicate accounts or repeated verification attempts will not receive additional trial credits.',
    ],
  },
  {
    id: 'paid-credits',
    title: '8. Paid Credit Purchases',
    paragraphs: [
      'Credits have a base purchase value of 1 credit = ₹1 INR, subject to applicable bulk discounts, promotional coupons, and Goods and Services Tax (GST) displayed at checkout before payment.',
    ],
  },
  {
    id: 'credit-usage',
    title: '9. Credit Usage and Deductions',
    paragraphs: [
      'Credits are consumed by eligible AI operations (Message, Email, URL, Screenshot scans, and AI Safety Assistant queries). If an AI request fails or times out on the server, reserved credits are automatically refunded to your wallet.',
    ],
  },
  {
    id: 'promotional-bonus',
    title: '10. Promotional Credits and Bonus Offers',
    paragraphs: [
      'Bulk purchase tiers or promotional campaigns may award bonus credits. Bonus credits have no cash value and cannot be withdrawn or transferred.',
    ],
  },
  {
    id: 'coupons',
    title: '11. Coupons and Discounts',
    paragraphs: [
      'Eligible coupon codes are validated server-side at checkout and are subject to minimum purchase thresholds, expiry dates, and redemption limits.',
    ],
  },
  {
    id: 'payment-processing',
    title: '12. Payment Processing',
    paragraphs: [
      'Payments are processed via our configured UPI payment gateway. Credits are added to your wallet only after server-side payment verification or verified webhook confirmation.',
    ],
  },
  {
    id: 'refund-policy',
    title: '13. No-Refund Policy with Applicable Legal Exceptions',
    paragraphs: [
      'Credit purchases are final and non-refundable once successfully credited to an account, except where a refund or reversal is required by applicable law or where a duplicate, incorrect or failed payment needs correction.',
    ],
  },
  {
    id: 'availability',
    title: '14. Service Availability',
    paragraphs: [
      'We strive for high availability, but AI analysis depends on third-party infrastructure (including Google Gemini and Firebase) and may experience temporary latency or downtime.',
    ],
  },
  {
    id: 'ai-limitations',
    title: '15. AI-Generated Results and Limitations',
    paragraphs: [
      'AI risk assessments are informational only and can make mistakes. AI Scam Shield does not guarantee detection of every scam, phishing link, or fraudulent communication. You must independently verify suspicious messages, links, OTP requests, and payment instructions directly through official channels.',
    ],
  },
  {
    id: 'user-responsibilities',
    title: '16. User Responsibilities',
    paragraphs: [
      'You are solely responsible for decisions taken based on scan outputs and for ensuring you have the right to submit any text or screenshots for inspection.',
    ],
  },
  {
    id: 'prohibited-usage',
    title: '17. Prohibited Usage',
    bullets: [
      'Attempting to bypass authentication, email verification, rate limits, or credit deductions.',
      'Submitting unlawful, abusive, or malware-hosting payloads designed to attack the platform.',
      'Reverse-engineering, scraping, or reselling API access without written authorization.',
    ],
  },
  {
    id: 'intellectual-property',
    title: '18. Intellectual Property',
    paragraphs: [
      'All platform code, UI designs, branding, and risk-scoring workflows remain the intellectual property of AI Scam Shield and its operators.',
    ],
  },
  {
    id: 'liability',
    title: '19. Limitation of Liability',
    paragraphs: [
      'To the maximum extent permitted by applicable law, AI Scam Shield is provided "as is" without warranties of any kind, and we are not liable for indirect, incidental, or financial losses arising from scams or reliance on informational AI outputs.',
    ],
  },
  {
    id: 'termination',
    title: '20. Suspension and Account Termination',
    paragraphs: [
      'We may suspend or terminate accounts that violate these Terms, abuse free trial mechanisms, or engage in fraudulent payment activity.',
    ],
  },
  {
    id: 'changes',
    title: '21. Changes to Terms',
    paragraphs: [
      'We may revise these Terms & Conditions from time to time. Continued use after updates constitutes acceptance of the revised terms.',
    ],
  },
  {
    id: 'governing-law',
    title: '22. Governing Law and Dispute Resolution',
    paragraphs: [
      '[Jurisdiction & Governing Law Placeholder — configure verified legal entity jurisdiction and dispute resolution venue after legal review.]',
    ],
  },
  {
    id: 'contact',
    title: '23. Contact Information',
    paragraphs: [
      'For questions regarding these Terms, please contact us via the Contact page or [Operator Support Email — configure before public launch].',
    ],
  },
];

export default function TermsPage() {
  const { t } = useTranslation();

  return (
    <LegalPageLayout
      icon={FileText}
      badge={t.pages.terms.badge}
      title={t.pages.terms.title}
      subtitle="Clear terms governing account verification, credits, UPI payments, AI risk guidance limitations, and acceptable platform use."
      sections={TERMS_SECTIONS}
    />
  );
}
