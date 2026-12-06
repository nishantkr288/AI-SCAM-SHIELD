import crypto from 'node:crypto';
import { env, isPaymentGatewayConfigured } from '../config/env.js';

export class FamPayAdapterError extends Error {
  constructor(code, message, statusCode = 502) {
    super(message);
    this.name = 'FamPayAdapterError';
    this.code = code;
    this.statusCode = statusCode;
  }
}

const getCredentials = (override = {}) => {
  const apiKey = (
    override.apiKey ??
    process.env.FAMPAY_API_KEY ??
    env.FAMPAY_API_KEY
  ).trim();
  const baseUrl = (
    override.baseUrl ??
    process.env.FAMPAY_API_BASE_URL ??
    env.FAMPAY_API_BASE_URL ??
    'https://famgateway.in'
  )
    .trim()
    .replace(/\/$/, '') || 'https://famgateway.in';
  const webhookSecret = (
    override.webhookSecret ??
    process.env.FAMPAY_WEBHOOK_SECRET ??
    env.FAMPAY_WEBHOOK_SECRET ??
    apiKey
  ).trim();

  return { baseUrl, apiKey, webhookSecret };
};

/**
 * Creates a dynamic UPI order via FamGateway:
 * POST https://famgateway.in/api/create-order
 * Only FAMPAY_API_KEY is required.
 */
const parseUpiPayeeName = (upiIntent) => {
  if (!upiIntent || typeof upiIntent !== 'string') return '';
  try {
    const queryIndex = upiIntent.indexOf('?');
    if (queryIndex === -1) return '';
    const params = new URLSearchParams(upiIntent.slice(queryIndex + 1));
    return (params.get('pn') || '').trim();
  } catch {
    return '';
  }
};

export const createFamPayOrder = async (
  {
    orderId,
    totalPayableINR,
    customerName = '',
    customerEmail = '',
    redirectUrl = '',
    webhookUrl = '',
  },
  { fetchFn = fetch, credentials } = {}
) => {
  const creds = getCredentials(credentials);
  if (!creds.apiKey) {
    throw new FamPayAdapterError(
      'PAYMENT_GATEWAY_NOT_CONFIGURED',
      'FamPay API key (FAMPAY_API_KEY) is not configured. No payment was initiated.',
      503
    );
  }

  const body = {
    amount: Number(Number(totalPayableINR).toFixed(2)),
    ...(customerName ? { customer_name: customerName } : {}),
    ...(customerEmail ? { customer_email: customerEmail } : {}),
    ...(redirectUrl ? { redirect_url: redirectUrl } : {}),
    ...(webhookUrl ? { webhook_url: webhookUrl } : {}),
  };

  const response = await fetchFn(`${creds.baseUrl}/api/create-order`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Api-Key': creds.apiKey,
    },
    body: JSON.stringify(body),
  });

  const json = await response.json().catch(() => null);
  const data = json?.data || json;

  if (!response.ok || json?.status !== 'success' || !data?.order_id) {
    throw new FamPayAdapterError(
      'FAMPAY_CREATE_FAILED',
      json?.message || 'Unable to create payment order with FamGateway.',
      response.status === 401 ? 502 : response.status >= 400 && response.status < 500 ? 400 : 502
    );
  }

  const merchantName = (
    data.merchant_name ||
    data.payee_name ||
    parseUpiPayeeName(data.upi_intent) ||
    env.FAMPAY_MERCHANT_NAME ||
    'NISHANT KUMAR'
  ).trim();

  return {
    provider: 'fampay',
    providerOrderId: data.order_id,
    merchantName,
    payableAmountINR: Number(data.payable_amount ?? data.amount ?? totalPayableINR),
    qrUrl: data.qr_url || `${creds.baseUrl}/api/qr-image.php?order_id=${encodeURIComponent(data.order_id)}`,
    qrPayload: data.upi_intent || null,
    // FamGateway payment sessions expire in 5 minutes (300 seconds)
    expiresAt: new Date(Date.now() + 5 * 60 * 1000).toISOString(),
  };
};

/**
 * Checks authoritative order status via FamGateway:
 * GET https://famgateway.in/api/verify-order.php?api_key=...&order_id=...
 */
export const fetchFamPayOrderStatus = async (
  providerOrderId,
  { fetchFn = fetch, credentials } = {}
) => {
  const creds = getCredentials(credentials);
  if (!creds.apiKey) {
    throw new FamPayAdapterError(
      'PAYMENT_GATEWAY_NOT_CONFIGURED',
      'FamPay API key (FAMPAY_API_KEY) is not configured.',
      503
    );
  }

  const url = `${creds.baseUrl}/api/verify-order.php?api_key=${encodeURIComponent(
    creds.apiKey
  )}&order_id=${encodeURIComponent(providerOrderId)}`;

  const response = await fetchFn(url, { method: 'GET' });
  const json = await response.json().catch(() => null);

  if (!response.ok && response.status !== 408) {
    throw new FamPayAdapterError(
      'FAMPAY_STATUS_FAILED',
      json?.message || 'Unable to verify payment status with FamGateway.',
      502
    );
  }

  const rawStatus = String(json?.status || 'pending').toLowerCase();
  const data = json?.data || {};

  let txnStatus = 'PENDING';
  if (rawStatus === 'success') txnStatus = 'PAID';
  else if (rawStatus === 'expired' || response.status === 408) txnStatus = 'EXPIRED';

  return {
    providerOrderId: data.order_id || providerOrderId,
    txnStatus,
    amountINR: Number(data.amount || 0),
    transactionId: data.transaction_id || null,
    utr: data.utr || null,
    senderName: data.sender_name || null,
    paymentTimeIst: data.payment_time_ist || null,
  };
};

/**
 * Verifies FamGateway webhook HMAC-SHA256 signature (X-FamGateway-Signature)
 * using FAMPAY_API_KEY as the secret (per FamGateway docs Section 6).
 */
export const verifyFamPayWebhookSignature = ({
  rawBody,
  payload,
  signatureHeader,
  secret,
}) => {
  const creds = getCredentials({ webhookSecret: secret });
  const signingSecret = creds.webhookSecret || creds.apiKey;
  if (!signingSecret || !signatureHeader) return false;

  const bodyToSign =
    typeof rawBody === 'string' && rawBody.length > 0
      ? rawBody
      : JSON.stringify(payload || {});

  const expected = crypto
    .createHmac('sha256', signingSecret)
    .update(bodyToSign)
    .digest('hex');

  const sigBuf = Buffer.from(String(signatureHeader).trim(), 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length) return false;
  return crypto.timingSafeEqual(sigBuf, expBuf);
};

export const getFamPayCapabilityStatus = () => {
  const configured = isPaymentGatewayConfigured();
  return {
    configured,
    provider: 'fampay',
    supportedMethods: configured ? ['UPI_QR', 'UPI_INTENT', 'HOSTED_CHECKOUT'] : [],
    supportsQrGeneration: configured,
    supportsWebhook: configured,
    supportsRefunds: false, // FamGateway is non-custodial; refunds are manual via FamApp
    message: configured
      ? 'FamPay (FamGateway) UPI gateway is configured and ready.'
      : 'FamPay API key (FAMPAY_API_KEY) is not configured in backend/.env. Checkout initiation is disabled.',
  };
};
