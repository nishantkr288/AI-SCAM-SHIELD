import { getGeminiConfigStatus } from '../config/env.js';

export const getHealthStatus = (_req, res) => {
  res.status(200).json({
    success: true,
    message: 'AI Scam Shield API is running.',
    status: 'healthy',
    timestamp: new Date().toISOString(),
  });
};

export const getAiHealthStatus = (_req, res) => {
  const { configured, model } = getGeminiConfigStatus();

  res.status(configured ? 200 : 503).json({
    success: configured,
    provider: 'google-gemini',
    status: configured ? 'ready' : 'not_configured',
    configured,
    model,
    message: configured
      ? 'Google Gemini AI integration is configured.'
      : 'Google Gemini API key is not configured on the server.',
    timestamp: new Date().toISOString(),
  });
};
