import axios from 'axios';
import { firebaseAuth } from '../config/firebase';

const API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api';

const AI_REQUEST_TIMEOUT_MS = 95000;

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 12000,
  headers: {
    'Content-Type': 'application/json',
  },
});

apiClient.interceptors.request.use(async (config) => {
  const user = firebaseAuth?.currentUser;
  if (user) {
    try {
      const token = await user.getIdToken();
      config.headers.Authorization = `Bearer ${token}`;
    } catch {
      // Proceed without token if unavailable
    }
  }
  return config;
});

export const checkBackendHealth = async () => {
  const response = await apiClient.get('/health');
  return response.data;
};

export const checkAiHealth = async () => {
  const response = await apiClient.get('/health/ai');
  return response.data;
};

export const getPublicPricing = async () => {
  const response = await apiClient.get('/pricing');
  return response.data;
};

export const bootstrapWallet = async () => {
  const response = await apiClient.post('/wallet/bootstrap');
  return response.data;
};

export const getWallet = async () => {
  const response = await apiClient.get('/wallet');
  return response.data;
};

export const getWalletTransactions = async ({
  filter = 'all',
  search = '',
  dateFrom = '',
  dateTo = '',
  page = 1,
  limit = 10,
} = {}) => {
  const response = await apiClient.get('/wallet/transactions', {
    params: { filter, search, dateFrom, dateTo, page, limit },
  });
  return response.data;
};

export const getDashboardData = async () => {
  const response = await apiClient.get('/dashboard');
  return response.data;
};

export const updateUserProfile = async ({ displayName, preferredLanguage }) => {
  const response = await apiClient.patch('/wallet/profile', {
    ...(displayName !== undefined ? { displayName } : {}),
    ...(preferredLanguage !== undefined ? { preferredLanguage } : {}),
  });
  return response.data;
};

export const getPaymentStatus = async () => {
  const response = await apiClient.get('/payments/status');
  return response.data;
};

export const getCheckoutQuote = async ({
  packId,
  customCredits,
  couponCode = '',
}) => {
  const response = await apiClient.post('/payments/quote', {
    ...(packId ? { packId } : { customCredits }),
    couponCode,
  });
  return response.data;
};

export const listPaymentOrders = async () => {
  const response = await apiClient.get('/payments/orders');
  return response.data;
};

export const createPaymentOrder = async ({
  packId,
  customCredits,
  couponCode = '',
}) => {
  const response = await apiClient.post('/payments/orders', {
    ...(packId ? { packId } : { customCredits }),
    couponCode,
  });
  return response.data;
};

export const getPaymentOrder = async (orderId) => {
  const response = await apiClient.get(
    `/payments/orders/${encodeURIComponent(orderId)}`
  );
  return response.data;
};

export const initiateOrderPayment = async (orderId) => {
  const response = await apiClient.post(
    `/payments/orders/${encodeURIComponent(orderId)}/initiate`
  );
  return response.data;
};

export const refreshOrderPaymentStatus = async (orderId) => {
  const response = await apiClient.post(
    `/payments/orders/${encodeURIComponent(orderId)}/refresh`
  );
  return response.data;
};

export const downloadPaymentInvoicePdf = async (orderId) => {
  const response = await apiClient.get(
    `/payments/orders/${encodeURIComponent(orderId)}/invoice`,
    { responseType: 'blob' }
  );
  return response.data;
};

export const analyzeMessage = async (content, idempotencyKey, language = 'en') => {
  const response = await apiClient.post(
    '/analyze/message',
    { content, idempotencyKey, language },
    {
      timeout: AI_REQUEST_TIMEOUT_MS,
      headers: idempotencyKey ? { 'X-Idempotency-Key': idempotencyKey } : {},
    }
  );
  return response.data;
};

export const analyzeEmail = async ({
  subject,
  sender,
  body,
  idempotencyKey,
  language = 'en',
}) => {
  const response = await apiClient.post(
    '/analyze/email',
    { subject, sender, body, idempotencyKey, language },
    {
      timeout: AI_REQUEST_TIMEOUT_MS,
      headers: idempotencyKey ? { 'X-Idempotency-Key': idempotencyKey } : {},
    }
  );
  return response.data;
};

export const analyzeUrl = async (url, idempotencyKey, language = 'en') => {
  const response = await apiClient.post(
    '/analyze/url',
    { url, idempotencyKey, language },
    {
      timeout: AI_REQUEST_TIMEOUT_MS,
      headers: idempotencyKey ? { 'X-Idempotency-Key': idempotencyKey } : {},
    }
  );
  return response.data;
};

export const analyzeScreenshot = async (
  file,
  idempotencyKey,
  onUploadProgress,
  language = 'en'
) => {
  const formData = new FormData();
  formData.append('screenshot', file);
  formData.append('language', language);

  const response = await apiClient.post('/analyze/screenshot', formData, {
    timeout: AI_REQUEST_TIMEOUT_MS,
    headers: {
      'Content-Type': 'multipart/form-data',
      ...(idempotencyKey ? { 'X-Idempotency-Key': idempotencyKey } : {}),
    },
    onUploadProgress,
  });
  return response.data;
};

export const listAssistantConversations = async () => {
  const response = await apiClient.get('/assistant/conversations');
  return response.data;
};

export const getAssistantConversation = async (conversationId) => {
  const response = await apiClient.get(
    `/assistant/conversations/${encodeURIComponent(conversationId)}`
  );
  return response.data;
};

export const sendAssistantMessage = async ({
  message,
  conversationId = '',
  history,
  idempotencyKey,
  language = 'en',
  imageFile = null,
}) => {
  if (imageFile) {
    const formData = new FormData();
    formData.append('message', message);
    if (conversationId) formData.append('conversationId', conversationId);
    formData.append('history', JSON.stringify(history || []));
    formData.append('language', language);
    formData.append('image', imageFile);

    const response = await apiClient.post('/assistant/chat', formData, {
      timeout: AI_REQUEST_TIMEOUT_MS,
      headers: {
        'Content-Type': 'multipart/form-data',
        ...(idempotencyKey ? { 'X-Idempotency-Key': idempotencyKey } : {}),
      },
    });
    return response.data;
  }

  const response = await apiClient.post(
    '/assistant/chat',
    { message, conversationId, history, idempotencyKey, language },
    {
      timeout: AI_REQUEST_TIMEOUT_MS,
      headers: idempotencyKey ? { 'X-Idempotency-Key': idempotencyKey } : {},
    }
  );
  return response.data;
};

export const getScanHistory = async ({
  scanType = '',
  riskLevel = '',
  page = 1,
  limit = 10,
} = {}) => {
  const response = await apiClient.get('/scans/history', {
    params: { scanType, riskLevel, page, limit },
  });
  return response.data;
};

export const getScanReport = async (scanId) => {
  const response = await apiClient.get(`/scans/${encodeURIComponent(scanId)}`);
  return response.data;
};

export const downloadScanReportPdf = async (scanId) => {
  const response = await apiClient.get(
    `/scans/${encodeURIComponent(scanId)}/pdf`,
    { responseType: 'blob' }
  );
  return response.data;
};
