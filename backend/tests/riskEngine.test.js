import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeContent,
  calculateRiskScore,
  mapScoreToRiskLevel,
  RISK_LEVELS,
} from '../src/services/riskEngine.js';
import {
  analyzeWithGemini,
  GeminiServiceError,
} from '../src/services/geminiService.js';
import { extractDeterministicIndicators } from '../src/services/scamIndicators.js';

const makeValidAiAnalysis = (overrides = {}) => ({
  summary: 'Potential phishing attempt requesting urgent account verification.',
  detectedScamType: 'Phishing',
  riskIndicators: [
    {
      description: 'Urgent verification demand',
      evidence: 'Verify immediately',
      reason: 'Pressures the recipient to act without checking.',
    },
  ],
  suspiciousPhrases: ['Verify immediately'],
  explanation: 'The text uses urgency and requests sensitive details.',
  recommendedActions: ['Do not click links or share OTPs.'],
  confidence: 'HIGH',
  evidenceLimitations: 'Cannot verify external link destination from text alone.',
  ...overrides,
});

test('mapScoreToRiskLevel maps LOW, MEDIUM, HIGH, CRITICAL thresholds accurately', () => {
  assert.equal(mapScoreToRiskLevel(0), RISK_LEVELS.LOW);
  assert.equal(mapScoreToRiskLevel(29), RISK_LEVELS.LOW);
  assert.equal(mapScoreToRiskLevel(30), RISK_LEVELS.MEDIUM);
  assert.equal(mapScoreToRiskLevel(59), RISK_LEVELS.MEDIUM);
  assert.equal(mapScoreToRiskLevel(60), RISK_LEVELS.HIGH);
  assert.equal(mapScoreToRiskLevel(79), RISK_LEVELS.HIGH);
  assert.equal(mapScoreToRiskLevel(80), RISK_LEVELS.CRITICAL);
  assert.equal(mapScoreToRiskLevel(100), RISK_LEVELS.CRITICAL);
  assert.equal(mapScoreToRiskLevel(null), RISK_LEVELS.UNKNOWN);
});

test('extractDeterministicIndicators detects multiple scam signals and email mismatch', () => {
  const indicators = extractDeterministicIndicators({
    type: 'email',
    subject: 'Urgent: Bank account suspended',
    sender: 'support-alerts@gmail.com',
    content:
      'Your account is suspended. Share your OTP and pay processing fee via http://bit.ly/test123 immediately.',
  });

  const ids = indicators.map((i) => i.id);
  assert.ok(ids.includes('URGENT_LANGUAGE'));
  assert.ok(ids.includes('CREDENTIAL_REQUEST'));
  assert.ok(ids.includes('PAYMENT_REQUEST'));
  assert.ok(ids.includes('SHORTENED_URL'));
  assert.ok(ids.includes('EMAIL_SENDER_MISMATCH'));
});

test('calculateRiskScore combines deterministic rules and validated AI findings across levels', () => {
  const lowScore = calculateRiskScore({
    deterministicIndicators: [],
    aiAnalysis: makeValidAiAnalysis({
      detectedScamType: 'No Clear Scam Pattern',
      riskIndicators: [],
      suspiciousPhrases: [],
      confidence: 'LOW',
    }),
  });
  assert.equal(mapScoreToRiskLevel(lowScore), RISK_LEVELS.LOW);

  const mediumScore = calculateRiskScore({
    deterministicIndicators: [{ weight: 14 }],
    aiAnalysis: makeValidAiAnalysis({
      confidence: 'MEDIUM',
      riskIndicators: [{ description: 'a', evidence: 'b', reason: 'c' }],
      suspiciousPhrases: ['urgent'],
    }),
  });
  assert.equal(mapScoreToRiskLevel(mediumScore), RISK_LEVELS.MEDIUM);

  const highScore = calculateRiskScore({
    deterministicIndicators: [{ weight: 14 }, { weight: 20 }],
    aiAnalysis: makeValidAiAnalysis({
      confidence: 'HIGH',
      riskIndicators: [
        { description: 'a', evidence: 'b', reason: 'c' },
        { description: 'd', evidence: 'e', reason: 'f' },
      ],
      suspiciousPhrases: ['urgent', 'verify'],
    }),
  });
  assert.equal(mapScoreToRiskLevel(highScore), RISK_LEVELS.HIGH);

  const criticalScore = calculateRiskScore({
    deterministicIndicators: [{ weight: 24 }, { weight: 18 }, { weight: 14 }],
    aiAnalysis: makeValidAiAnalysis({
      confidence: 'HIGH',
      riskIndicators: [
        { description: 'a', evidence: 'b', reason: 'c' },
        { description: 'd', evidence: 'e', reason: 'f' },
        { description: 'g', evidence: 'h', reason: 'i' },
      ],
      suspiciousPhrases: ['otp', 'urgent', 'suspended', 'fee'],
    }),
  });
  assert.equal(mapScoreToRiskLevel(criticalScore), RISK_LEVELS.CRITICAL);
});

test('analyzeContent returns UNKNOWN/INCONCLUSIVE when Gemini fails or times out', async () => {
  const result = await analyzeContent(
    {
      type: 'message',
      content: 'Urgent: Your bank account is suspended. Verify immediately.',
    },
    {
      geminiAnalyzer: async () => {
        throw new GeminiServiceError(
          'GEMINI_TIMEOUT',
          'AI analysis timed out. Please try again.',
          504
        );
      },
    }
  );

  assert.equal(result.analysisStatus, 'INCONCLUSIVE');
  assert.equal(result.riskLevel, RISK_LEVELS.UNKNOWN);
  assert.equal(result.riskScore, null);
  assert.ok(result.indicators.length >= 1);
});

test('analyzeWithGemini rejects malformed JSON and invalid schema safely', async () => {
  await assert.rejects(
    () =>
      analyzeWithGemini(
        {
          type: 'message',
          content: 'Test message content for malformed JSON check.',
          deterministicIndicators: [],
        },
        {
          clientFactory: () => ({
            models: {
              generateContent: async () => ({ text: 'not-valid-json{' }),
            },
          }),
        }
      ),
    (err) => err instanceof GeminiServiceError && err.code === 'AI_INVALID_RESPONSE'
  );

  await assert.rejects(
    () =>
      analyzeWithGemini(
        {
          type: 'message',
          content: 'Test message content for invalid schema check.',
          deterministicIndicators: [],
        },
        {
          clientFactory: () => ({
            models: {
              generateContent: async () => ({
                text: JSON.stringify({ summary: 'Missing required fields' }),
              }),
            },
          }),
        }
      ),
    (err) => err instanceof GeminiServiceError && err.code === 'AI_INVALID_RESPONSE'
  );
});

test('analyzeWithGemini handles timeout cleanly via AbortController', async () => {
  await assert.rejects(
    () =>
      analyzeWithGemini(
        {
          type: 'message',
          content: 'Test message content for timeout handling.',
          deterministicIndicators: [],
        },
        {
          timeoutMs: 25,
          clientFactory: () => ({
            models: {
              generateContent: ({ config }) =>
                new Promise((_resolve, reject) => {
                  config.abortSignal.addEventListener('abort', () => {
                    const abortErr = new Error('The operation was aborted');
                    abortErr.name = 'AbortError';
                    reject(abortErr);
                  });
                }),
            },
          }),
        }
      ),
    (err) => err instanceof GeminiServiceError && err.code === 'AI_TIMEOUT'
  );
});
