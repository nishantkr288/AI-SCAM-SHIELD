import {
  computeRuleScore,
  extractDeterministicIndicators,
  sanitizeText,
} from './scamIndicators.js';
import {
  extractUrlIndicators,
  validateAndNormalizeUrl,
} from './urlSafetyService.js';
import {
  analyzeScreenshotWithGemini,
  analyzeWithGemini,
  GeminiServiceError,
} from './geminiService.js';

export const RISK_LEVELS = {
  LOW: 'LOW',
  MEDIUM: 'MEDIUM',
  HIGH: 'HIGH',
  CRITICAL: 'CRITICAL',
  UNKNOWN: 'UNKNOWN',
};

export const mapScoreToRiskLevel = (score) => {
  if (typeof score !== 'number' || Number.isNaN(score)) {
    return RISK_LEVELS.UNKNOWN;
  }
  if (score >= 80) return RISK_LEVELS.CRITICAL;
  if (score >= 60) return RISK_LEVELS.HIGH;
  if (score >= 30) return RISK_LEVELS.MEDIUM;
  return RISK_LEVELS.LOW;
};

const isBenignScamType = (scamType = '') =>
  /^(no clear scam|none|benign|legitimate|safe|not a scam)/i.test(scamType.trim());

export const calculateRiskScore = ({ deterministicIndicators, aiAnalysis }) => {
  const ruleScore = computeRuleScore(deterministicIndicators);

  const indicatorCount = aiAnalysis.riskIndicators?.length || 0;
  const phraseCount = aiAnalysis.suspiciousPhrases?.length || 0;
  const benign = isBenignScamType(aiAnalysis.detectedScamType);

  let aiScore = 0;

  if (!benign) {
    const confidenceBase =
      aiAnalysis.confidence === 'HIGH'
        ? 26
        : aiAnalysis.confidence === 'MEDIUM'
          ? 17
          : 9;

    const indicatorPoints = Math.min(12, indicatorCount * 4);
    const phrasePoints = Math.min(7, phraseCount * 2);
    aiScore = confidenceBase + indicatorPoints + phrasePoints;
  } else {
    aiScore = Math.min(8, indicatorCount * 3);
  }

  return Math.max(0, Math.min(100, Math.round(ruleScore + aiScore)));
};

const mergeIndicators = (deterministicIndicators, aiIndicators = []) => {
  const formattedRules = deterministicIndicators.map((item) => ({
    source: 'rule',
    description: item.label,
    evidence: item.evidence,
    reason: item.reason,
  }));

  const formattedAi = aiIndicators.map((item) => ({
    source: 'ai',
    description: item.description,
    evidence: item.evidence,
    reason: item.reason,
  }));

  return [...formattedRules, ...formattedAi];
};

const buildInconclusiveResponse = ({ type, deterministicIndicators, reason }) => ({
  analysisStatus: 'INCONCLUSIVE',
  contentType: type,
  riskScore: null,
  riskLevel: RISK_LEVELS.UNKNOWN,
  summary:
    'Unable to complete full AI contextual analysis. Do not treat this content as safe.',
  detectedScamType: 'Inconclusive',
  indicators: mergeIndicators(deterministicIndicators, []),
  suspiciousPhrases: [],
  explanation: reason,
  recommendedActions: [
    'Treat the content or link with caution until verified through an official channel.',
    'Do not click links, share OTPs/PINs, or send money.',
    'Try running the analysis again in a few moments.',
  ],
  evidenceLimitations:
    'Automated AI analysis was unavailable or returned an unverified response; only preliminary rule checks ran.',
  disclaimer:
    'This assessment is an automated risk indicator and not a guarantee of safety or proof of fraud.',
});

/**
 * Hybrid Risk Engine for text, email, and URL analysis.
 */
export const analyzeContent = async (
  { type, content, subject = '', sender = '', language = 'en' },
  { geminiAnalyzer = analyzeWithGemini } = {}
) => {
  let normalizedContent = sanitizeText(content);
  const normalizedSubject = sanitizeText(subject);
  const normalizedSender = sanitizeText(sender);
  let deterministicIndicators = [];

  if (type === 'url') {
    const urlMeta = validateAndNormalizeUrl(normalizedContent);
    normalizedContent = urlMeta.normalizedUrl;
    deterministicIndicators = extractUrlIndicators(urlMeta);
  } else {
    deterministicIndicators = extractDeterministicIndicators({
      type,
      content: normalizedContent,
      subject: normalizedSubject,
      sender: normalizedSender,
    });
  }

  if (normalizedContent.length < 8) {
    return buildInconclusiveResponse({
      type,
      deterministicIndicators,
      reason: 'Submitted content is too short to perform reliable scam analysis.',
    });
  }

  let geminiResult;
  try {
    geminiResult = await geminiAnalyzer({
      type,
      content: normalizedContent,
      subject: normalizedSubject,
      sender: normalizedSender,
      deterministicIndicators,
      language,
    });
  } catch (err) {
    if (err instanceof GeminiServiceError && err.code === 'GEMINI_NOT_CONFIGURED') {
      throw err;
    }

    return buildInconclusiveResponse({
      type,
      deterministicIndicators,
      reason:
        err?.message ||
        'AI analysis could not be completed due to a temporary service issue.',
    });
  }

  const { analysis, model, usageMetadata = null } = geminiResult;
  const riskScore = calculateRiskScore({
    deterministicIndicators,
    aiAnalysis: analysis,
  });
  const riskLevel = mapScoreToRiskLevel(riskScore);

  return {
    analysisStatus: 'COMPLETE',
    contentType: type,
    riskScore,
    riskLevel,
    summary: analysis.summary,
    detectedScamType: analysis.detectedScamType,
    indicators: mergeIndicators(deterministicIndicators, analysis.riskIndicators),
    suspiciousPhrases: analysis.suspiciousPhrases,
    explanation: analysis.explanation,
    recommendedActions: analysis.recommendedActions,
    confidence: analysis.confidence,
    evidenceLimitations: analysis.evidenceLimitations,
    model,
    usageMetadata,
    disclaimer:
      'Risk scores use initial product thresholds combining rule-based signals and AI analysis; always verify sensitive requests via official channels.',
  };
};

/**
 * Multimodal Risk Engine for uploaded screenshots.
 */
export const analyzeScreenshot = async (
  { buffer, mimeType, language = 'en' },
  { geminiScreenshotAnalyzer = analyzeScreenshotWithGemini } = {}
) => {
  let geminiResult;
  try {
    geminiResult = await geminiScreenshotAnalyzer({ buffer, mimeType, language });
  } catch (err) {
    if (err instanceof GeminiServiceError && err.code === 'GEMINI_NOT_CONFIGURED') {
      throw err;
    }

    return buildInconclusiveResponse({
      type: 'screenshot',
      deterministicIndicators: [],
      reason:
        err?.message ||
        'Screenshot AI analysis could not be completed due to a temporary service issue.',
    });
  }

  const { analysis, model, usageMetadata = null } = geminiResult;
  const extractedText = sanitizeText(analysis.extractedText || '');
  const deterministicIndicators = extractedText
    ? extractDeterministicIndicators({ type: 'message', content: extractedText })
    : [];

  const riskScore = calculateRiskScore({
    deterministicIndicators,
    aiAnalysis: analysis,
  });
  const riskLevel = mapScoreToRiskLevel(riskScore);

  return {
    analysisStatus: 'COMPLETE',
    contentType: 'screenshot',
    riskScore,
    riskLevel,
    summary: analysis.summary,
    detectedScamType: analysis.detectedScamType,
    extractedText,
    indicators: mergeIndicators(deterministicIndicators, analysis.riskIndicators),
    suspiciousPhrases: analysis.suspiciousPhrases,
    explanation: analysis.explanation,
    recommendedActions: analysis.recommendedActions,
    confidence: analysis.confidence,
    evidenceLimitations: analysis.evidenceLimitations,
    model,
    usageMetadata,
    disclaimer:
      'Risk scores use initial product thresholds combining multimodal AI analysis and rule-based signals; always verify sensitive requests via official channels.',
  };
};
