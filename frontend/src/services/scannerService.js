import {
  analyzeEmail,
  analyzeMessage,
  analyzeScreenshot,
  analyzeUrl,
  sendAssistantMessage,
} from './api';

const extractApiError = (err, fallbackMessage) => {
  const apiMessage = err?.response?.data?.error?.message;
  if (apiMessage) return apiMessage;
  if (err?.code === 'ECONNABORTED') {
    return 'AI analysis timed out. Please try again.';
  }
  if (!err?.response) {
    return 'Unable to reach the AI Scam Shield backend. Please ensure the server is running.';
  }
  return fallbackMessage;
};

export const createIdempotencyKey = () => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
};

export const scannerService = {
  async scanMessage(
    content,
    language = 'en',
    idempotencyKey = createIdempotencyKey()
  ) {
    try {
      const response = await analyzeMessage(
        content.trim(),
        idempotencyKey,
        language
      );
      if (!response?.success || !response?.data) {
        throw new Error('Unexpected response from analysis service.');
      }
      return response.data;
    } catch (err) {
      throw new Error(
        extractApiError(err, 'Failed to analyze message. Please try again.')
      );
    }
  },

  async scanEmail(
    { subject, sender, body },
    language = 'en',
    idempotencyKey = createIdempotencyKey()
  ) {
    try {
      const response = await analyzeEmail({
        subject: subject?.trim() || '',
        sender: sender?.trim() || '',
        body: body.trim(),
        idempotencyKey,
        language,
      });
      if (!response?.success || !response?.data) {
        throw new Error('Unexpected response from analysis service.');
      }
      return response.data;
    } catch (err) {
      throw new Error(
        extractApiError(err, 'Failed to analyze email. Please try again.')
      );
    }
  },

  async scanUrl(
    url,
    language = 'en',
    idempotencyKey = createIdempotencyKey()
  ) {
    try {
      const response = await analyzeUrl(url.trim(), idempotencyKey, language);
      if (!response?.success || !response?.data) {
        throw new Error('Unexpected response from URL scanner.');
      }
      return response.data;
    } catch (err) {
      throw new Error(
        extractApiError(err, 'Failed to analyze URL. Please try again.')
      );
    }
  },

  async scanScreenshot(
    file,
    onUploadProgress,
    language = 'en',
    idempotencyKey = createIdempotencyKey()
  ) {
    try {
      const response = await analyzeScreenshot(
        file,
        idempotencyKey,
        onUploadProgress,
        language
      );
      if (!response?.success || !response?.data) {
        throw new Error('Unexpected response from screenshot scanner.');
      }
      return response.data;
    } catch (err) {
      throw new Error(
        extractApiError(err, 'Failed to analyze screenshot. Please try again.')
      );
    }
  },

  async askAssistant(
    { message, conversationId = '', history = [], language = 'en', imageFile = null },
    idempotencyKey = createIdempotencyKey()
  ) {
    try {
      const response = await sendAssistantMessage({
        message: message.trim(),
        conversationId,
        history,
        idempotencyKey,
        language,
        imageFile,
      });
      if (!response?.success || !response?.data) {
        throw new Error('Unexpected response from AI Safety Assistant.');
      }
      return response.data;
    } catch (err) {
      throw new Error(
        extractApiError(err, 'Failed to reach AI Safety Assistant. Please try again.')
      );
    }
  },
};
