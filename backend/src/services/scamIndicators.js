const FREE_WEBMAIL_DOMAINS = new Set([
  'gmail.com',
  'yahoo.com',
  'hotmail.com',
  'outlook.com',
  'live.com',
  'aol.com',
  'proton.me',
  'protonmail.com',
  'icloud.com',
]);

const SHORTENED_URL_REGEX =
  /https?:\/\/(?:www\.)?(?:bit\.ly|tinyurl\.com|t\.co|goo\.gl|rb\.gy|cutt\.ly|is\.gd|ow\.ly)\/\S+/i;

const IP_OR_PUNYCODE_URL_REGEX =
  /https?:\/\/(?:\d{1,3}(?:\.\d{1,3}){3}|xn--[a-z0-9-]+)(?::\d+)?\S*/i;

const INDICATOR_RULES = [
  {
    id: 'URGENT_LANGUAGE',
    label: 'Urgent or Threatening Language',
    category: 'psychological_pressure',
    weight: 14,
    pattern:
      /\b(urgent|immediately|act now|within 24 hours|account suspended|account blocked|legal action|last warning|final notice|expire[sd]? today|verify immediately)\b/i,
    reason: 'Scammers often create artificial urgency or fear of penalties to rush victims.',
  },
  {
    id: 'CREDENTIAL_REQUEST',
    label: 'Sensitive Credential or OTP Request',
    category: 'credential_harvesting',
    weight: 24,
    pattern:
      /\b(share (?:your )?otp|enter (?:your )?(?:otp|pin|cvv|password)|one[- ]time password|upi pin|atm pin|netbanking password|card number|cvv)\b/i,
    reason: 'Legitimate institutions never ask you to share OTPs, PINs, or passwords.',
  },
  {
    id: 'PAYMENT_REQUEST',
    label: 'Suspicious Payment or Fee Request',
    category: 'financial_request',
    weight: 18,
    pattern:
      /\b(processing fee|registration fee|security deposit|pay via upi|gift card|crypto transfer|wire transfer|claim fee|customs fee|unlock fee|send money to receive)\b/i,
    reason: 'Requests for upfront fees, gift cards, or UPI payments to unlock funds are common scam tactics.',
  },
  {
    id: 'REWARD_OR_LOTTERY',
    label: 'Unsolicited Prize or Reward Claim',
    category: 'lure',
    weight: 16,
    pattern:
      /\b(you have won|congratulations.*won|lucky draw|lottery winner|jackpot|unclaimed prize|claim your reward|free iphone|cash prize)\b/i,
    reason: 'Unexpected prize or lottery notifications are frequently used to lure victims into paying fees or sharing details.',
  },
  {
    id: 'IMPERSONATION_SIGNAL',
    label: 'Institutional or Brand Impersonation Cue',
    category: 'impersonation',
    weight: 12,
    pattern:
      /\b(rbi|income tax department|kyc update|bank manager|customer support|customs officer|courier detained|fedex|dhl|paytm|phonepe|google pay|sbi|hdfc|icici)\b/i,
    reason: 'Messages referencing banks, government bodies, or major services require independent verification.',
  },
  {
    id: 'APP_INSTALL_REQUEST',
    label: 'Remote Access or Unknown App Request',
    category: 'malware_risk',
    weight: 22,
    pattern:
      /\b(download apk|install anydesk|teamviewer|quicksupport|rustdesk|screen share app|remote support app|\.apk\b)\b/i,
    reason: 'Scammers use remote-access tools or APK files to gain control over a victim’s device.',
  },
  {
    id: 'SHORTENED_URL',
    label: 'Shortened URL Detected',
    category: 'obfuscated_link',
    weight: 12,
    pattern: SHORTENED_URL_REGEX,
    reason: 'URL shorteners hide the true destination domain, making it harder to verify legitimacy.',
  },
  {
    id: 'UNUSUAL_DOMAIN_OR_IP_URL',
    label: 'IP-Based or Punycode URL',
    category: 'suspicious_url',
    weight: 20,
    pattern: IP_OR_PUNYCODE_URL_REGEX,
    reason: 'Direct IP addresses or punycode domains are uncommon for legitimate customer portals.',
  },
  {
    id: 'UNOFFICIAL_CHANNEL',
    label: 'Redirect to Unofficial Messaging Channel',
    category: 'channel_shift',
    weight: 10,
    pattern:
      /\b(contact on whatsapp|message on telegram|ping me on telegram|whatsapp number|t\.me\/)\b/i,
    reason: 'Moving conversations to unverified personal messaging apps bypasses official support trails.',
  },
];

/**
 * Normalizes and sanitizes untrusted user text without altering semantic meaning.
 */
export const sanitizeText = (value = '') =>
  String(value)
    .replace(/\u0000/g, '')
    .replace(/[\u0001-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/\r\n/g, '\n')
    .trim();

const extractSnippet = (text, match) => {
  if (!match) return '';
  const idx = match.index ?? 0;
  const start = Math.max(0, idx - 20);
  const end = Math.min(text.length, idx + match[0].length + 25);
  return text.slice(start, end).trim();
};

/**
 * Extracts deterministic scam indicator signals from normalized content.
 * Indicators are treated as signals, not standalone proof of fraud.
 */
export const extractDeterministicIndicators = ({
  type = 'message',
  content = '',
  subject = '',
  sender = '',
}) => {
  const combinedText = [subject, content].filter(Boolean).join('\n');
  const indicators = [];

  for (const rule of INDICATOR_RULES) {
    const match = combinedText.match(rule.pattern);
    if (match) {
      indicators.push({
        id: rule.id,
        label: rule.label,
        category: rule.category,
        weight: rule.weight,
        evidence: extractSnippet(combinedText, match),
        reason: rule.reason,
      });
    }
  }

  if (type === 'email' && sender) {
    const domain = sender.split('@')[1]?.toLowerCase().trim() || '';
    const claimsOfficial =
      /\b(bank|rbi|income tax|support|security team|billing|account verification|official)\b/i.test(
        combinedText
      );
    if (domain && FREE_WEBMAIL_DOMAINS.has(domain) && claimsOfficial) {
      indicators.push({
        id: 'EMAIL_SENDER_MISMATCH',
        label: 'Free Webmail Sender for Official Claim',
        category: 'sender_anomaly',
        weight: 18,
        evidence: `Sender domain: ${domain}`,
        reason:
          'Official banks, government agencies, and enterprises typically do not send security notices from free public webmail domains.',
      });
    }
  }

  return indicators;
};

/**
 * Computes a bounded deterministic rule score (0-55) from extracted indicators.
 * A single weak keyword alone is damped so it does not trigger high risk on its own.
 */
export const computeRuleScore = (indicators = []) => {
  if (!indicators.length) return 0;

  const rawSum = indicators.reduce((sum, item) => sum + (item.weight || 0), 0);

  if (indicators.length === 1) {
    return Math.min(22, Math.round(rawSum * 0.75));
  }

  return Math.min(55, rawSum);
};
