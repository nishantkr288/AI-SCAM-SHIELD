import net from 'node:net';

const SHORTENER_HOSTS = new Set([
  'bit.ly',
  'tinyurl.com',
  't.co',
  'goo.gl',
  'rb.gy',
  'cutt.ly',
  'is.gd',
  'ow.ly',
  'shorturl.at',
]);

const RISKY_TLDS = new Set(['tk', 'ml', 'ga', 'cf', 'gq', 'top', 'xyz', 'click', 'work']);

const BRAND_KEYWORDS = [
  'paypal',
  'amazon',
  'hdfc',
  'sbi',
  'icici',
  'axisbank',
  'paytm',
  'phonepe',
  'google',
  'microsoft',
  'apple',
  'netflix',
  'uidai',
  'incometax',
  'fedex',
  'dhl',
];

const REDIRECT_PARAM_NAMES = new Set([
  'redirect',
  'redirect_uri',
  'redirect_url',
  'url',
  'next',
  'target',
  'dest',
  'destination',
  'return',
  'return_to',
  'continue',
]);

export class UrlValidationError extends Error {
  constructor(code, message, statusCode = 400) {
    super(message);
    this.name = 'UrlValidationError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

const isPrivateOrReservedIPv4 = (ip) => {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true; // link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a >= 224) return true; // multicast / reserved
  return false;
};

const isPrivateOrReservedIPv6 = (ip) => {
  const normalized = ip.toLowerCase().replace(/^\[|\]$/g, '');
  if (normalized === '::1' || normalized === '::') return true;
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // ULA
  if (normalized.startsWith('fe80')) return true; // link-local
  if (normalized.startsWith('::ffff:')) {
    const v4 = normalized.slice(7);
    if (net.isIPv4(v4)) return isPrivateOrReservedIPv4(v4);
  }
  return false;
};

const isBlockedHostname = (hostname) => {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal'
  ) {
    return true;
  }

  // Reject single-label non-TLD hostnames or numeric/hex IP obfuscations
  if (/^(0x[0-9a-f]+|\d+)$/i.test(host)) {
    return true;
  }

  const ipVersion = net.isIP(host);
  if (ipVersion === 4) return isPrivateOrReservedIPv4(host);
  if (ipVersion === 6) return isPrivateOrReservedIPv6(host);

  return false;
};

/**
 * Safely parses, validates, and normalizes a submitted URL string without
 * making any network request, DNS resolution, or redirect follow.
 */
export const validateAndNormalizeUrl = (rawUrl) => {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) {
    throw new UrlValidationError('INVALID_URL', 'Website URL is required.');
  }
  if (trimmed.length > 2048) {
    throw new UrlValidationError(
      'URL_TOO_LONG',
      'Website URL must not exceed 2048 characters.'
    );
  }
  if (/[\s\u0000-\u001F]/.test(trimmed)) {
    throw new UrlValidationError(
      'INVALID_URL',
      'Website URL contains invalid whitespace or control characters.'
    );
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new UrlValidationError(
      'INVALID_URL',
      'Please provide a valid URL starting with http:// or https://.'
    );
  }

  const protocol = parsed.protocol.toLowerCase();
  if (protocol !== 'http:' && protocol !== 'https:') {
    throw new UrlValidationError(
      'UNSUPPORTED_URL_SCHEME',
      `Protocol "${protocol}" is not permitted. Only http:// and https:// URLs are supported.`
    );
  }

  if (!parsed.hostname || isBlockedHostname(parsed.hostname)) {
    throw new UrlValidationError(
      'RESTRICTED_URL_TARGET',
      'Localhost, private IP addresses, and internal network URLs cannot be analyzed.'
    );
  }

  return {
    normalizedUrl: parsed.href,
    protocol,
    hostname: parsed.hostname.toLowerCase(),
    pathname: parsed.pathname,
    searchParams: parsed.searchParams,
    hasAuthInfo: Boolean(parsed.username || parsed.password),
  };
};

/**
 * Extracts deterministic URL scam indicators purely from URL structure.
 */
export const extractUrlIndicators = (urlMeta) => {
  const indicators = [];
  const { protocol, hostname, normalizedUrl, searchParams, hasAuthInfo } = urlMeta;
  const labels = hostname.split('.').filter(Boolean);
  const tld = labels[labels.length - 1] || '';

  if (protocol === 'http:') {
    indicators.push({
      id: 'INSECURE_HTTP',
      label: 'Unencrypted HTTP Protocol',
      category: 'transport_security',
      weight: 12,
      evidence: `Protocol: ${protocol}`,
      reason: 'Legitimate banking, shopping, and login pages use HTTPS encryption.',
    });
  }

  if (hasAuthInfo) {
    indicators.push({
      id: 'URL_EMBEDDED_CREDENTIALS',
      label: 'Embedded Username/Authority Trick (@)',
      category: 'deceptive_url',
      weight: 26,
      evidence: normalizedUrl.slice(0, 80),
      reason: 'Attackers use @ in URLs to disguise the real destination domain.',
    });
  }

  if (net.isIP(hostname.replace(/^\[|\]$/g, '')) !== 0) {
    indicators.push({
      id: 'PUBLIC_IP_URL',
      label: 'Direct IP Address Instead of Domain',
      category: 'suspicious_url',
      weight: 22,
      evidence: `Host: ${hostname}`,
      reason: 'Trusted consumer services rarely ask users to log in via raw IP addresses.',
    });
  }

  if (labels.some((l) => l.startsWith('xn--'))) {
    indicators.push({
      id: 'PUNYCODE_DOMAIN',
      label: 'Punycode / Internationalized Domain (xn--)',
      category: 'homograph_risk',
      weight: 22,
      evidence: `Hostname: ${hostname}`,
      reason: 'Punycode domains can visually mimic familiar brands using lookalike characters.',
    });
  }

  if (SHORTENER_HOSTS.has(hostname) || SHORTENER_HOSTS.has(hostname.replace(/^www\./, ''))) {
    indicators.push({
      id: 'SHORTENED_URL',
      label: 'URL Shortener Hides Destination',
      category: 'obfuscated_link',
      weight: 16,
      evidence: `Shortener domain: ${hostname}`,
      reason: 'Shortened links obscure the final landing page before clicking.',
    });
  }

  if (labels.length >= 4) {
    indicators.push({
      id: 'EXCESSIVE_SUBDOMAINS',
      label: 'Deeply Nested Subdomains',
      category: 'deceptive_structure',
      weight: 14,
      evidence: `Hostname: ${hostname}`,
      reason: 'Phishing links often stack brand names as subdomains on an unrelated root domain.',
    });
  }

  const rootAndSub = labels.slice(0, -1).join('.');
  const matchedBrand = BRAND_KEYWORDS.find((b) => rootAndSub.includes(b));
  if (
    matchedBrand &&
    (rootAndSub.includes('-') || labels.length >= 3 || RISKY_TLDS.has(tld))
  ) {
    indicators.push({
      id: 'BRAND_LOOKALIKE_PATTERN',
      label: 'Possible Brand Lookalike Domain Pattern',
      category: 'impersonation',
      weight: 20,
      evidence: `Domain contains "${matchedBrand}" in ${hostname}`,
      reason: 'Scammers register hyphenated or subdomain variations of well-known brands.',
    });
  }

  if (RISKY_TLDS.has(tld)) {
    indicators.push({
      id: 'UNUSUAL_TLD',
      label: 'High-Abuse Top-Level Domain',
      category: 'domain_pattern',
      weight: 12,
      evidence: `TLD: .${tld}`,
      reason: 'Low-cost or free TLDs are disproportionately used in disposable phishing campaigns.',
    });
  }

  for (const [key, value] of searchParams.entries()) {
    if (REDIRECT_PARAM_NAMES.has(key.toLowerCase()) && /https?:\/\//i.test(value)) {
      indicators.push({
        id: 'SUSPICIOUS_REDIRECT_PARAM',
        label: 'Open Redirect Query Parameter',
        category: 'redirect_risk',
        weight: 16,
        evidence: `${key}=${value.slice(0, 60)}`,
        reason: 'Redirect parameters can bounce users from a seemingly familiar domain to a phishing site.',
      });
      break;
    }
  }

  if (normalizedUrl.length > 120) {
    indicators.push({
      id: 'UNUSUALLY_LONG_URL',
      label: 'Unusually Long URL Structure',
      category: 'obfuscated_link',
      weight: 8,
      evidence: `Length: ${normalizedUrl.length} characters`,
      reason: 'Excessively long URLs are sometimes used to push deceptive parameters out of view.',
    });
  }

  return indicators;
};
