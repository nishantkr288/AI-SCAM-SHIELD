import dotenv from 'dotenv';
import { z } from 'zod';

dotenv.config();

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535).default(5000),
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  FRONTEND_URL: z.string().url().default('http://localhost:5173'),
  GEMINI_API_KEY: z.string().optional().default(''),
  GEMINI_MODEL: z.string().optional().default(''),
  FIREBASE_PROJECT_ID: z.string().optional().default(''),
  FIREBASE_CLIENT_EMAIL: z.string().optional().default(''),
  FIREBASE_PRIVATE_KEY: z.string().optional().default(''),
  USD_TO_INR_RATE: z.coerce.number().positive().default(86),
  GST_RATE: z.coerce.number().min(0).max(1).default(0.18),
  FAMPAY_API_BASE_URL: z.string().optional().default('https://famgateway.in'),
  FAMPAY_API_KEY: z.string().optional().default(''),
  FAMPAY_WEBHOOK_SECRET: z.string().optional().default(''),
  GEMINI_TEXT_TIMEOUT_MS: z.coerce.number().int().min(5000).max(120000).default(60000),
  GEMINI_IMAGE_TIMEOUT_MS: z.coerce.number().int().min(5000).max(120000).default(90000),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const rawEnv = parsed.data;

export const DEFAULT_GEMINI_MODEL = 'gemini-flash-latest';

export const env = {
  ...rawEnv,
  GEMINI_API_KEY: rawEnv.GEMINI_API_KEY.trim(),
  GEMINI_MODEL: rawEnv.GEMINI_MODEL.trim() || DEFAULT_GEMINI_MODEL,
  FIREBASE_PROJECT_ID: rawEnv.FIREBASE_PROJECT_ID.trim(),
  FIREBASE_CLIENT_EMAIL: rawEnv.FIREBASE_CLIENT_EMAIL.trim(),
  FIREBASE_PRIVATE_KEY: rawEnv.FIREBASE_PRIVATE_KEY.replace(/\\n/g, '\n').trim(),
  FAMPAY_API_BASE_URL:
    rawEnv.FAMPAY_API_BASE_URL.trim().replace(/\/$/, '') || 'https://famgateway.in',
  FAMPAY_API_KEY: rawEnv.FAMPAY_API_KEY.trim(),
  FAMPAY_WEBHOOK_SECRET:
    rawEnv.FAMPAY_WEBHOOK_SECRET.trim() || rawEnv.FAMPAY_API_KEY.trim(),
  FAMPAY_MERCHANT_NAME:
    (process.env.FAMPAY_MERCHANT_NAME || 'NISHANT KUMAR').trim(),
};

/**
 * Checks whether Gemini API credentials are configured without exposing secrets.
 */
export const getGeminiConfigStatus = (overrideEnv) => {
  const apiKey = (overrideEnv?.GEMINI_API_KEY ?? process.env.GEMINI_API_KEY ?? '').trim();
  const model =
    (
      overrideEnv?.GEMINI_MODEL ??
      process.env.GEMINI_MODEL ??
      env.GEMINI_MODEL
    ).trim() || DEFAULT_GEMINI_MODEL;

  return {
    configured: apiKey.length > 0,
    model,
  };
};

export const isFirebaseAdminConfigured = (overrideEnv) => {
  const projectId = (
    overrideEnv?.FIREBASE_PROJECT_ID ??
    process.env.FIREBASE_PROJECT_ID ??
    env.FIREBASE_PROJECT_ID
  ).trim();
  const clientEmail = (
    overrideEnv?.FIREBASE_CLIENT_EMAIL ??
    process.env.FIREBASE_CLIENT_EMAIL ??
    env.FIREBASE_CLIENT_EMAIL
  ).trim();
  const privateKey = (
    overrideEnv?.FIREBASE_PRIVATE_KEY ??
    process.env.FIREBASE_PRIVATE_KEY ??
    env.FIREBASE_PRIVATE_KEY
  ).trim();

  return Boolean(projectId && clientEmail && privateKey);
};

export const isPaymentGatewayConfigured = (overrideEnv) => {
  const apiKey = (
    overrideEnv?.FAMPAY_API_KEY ??
    process.env.FAMPAY_API_KEY ??
    env.FAMPAY_API_KEY
  ).trim();

  return Boolean(apiKey);
};
