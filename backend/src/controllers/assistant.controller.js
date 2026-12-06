import crypto from 'node:crypto';
import { assistantChatSchema } from '../validators/analyze.validator.js';
import {
  chatWithAssistantGemini,
  GeminiServiceError,
} from '../services/geminiService.js';
import {
  ImageValidationError,
  validateScreenshotBuffer,
} from '../services/imageValidationService.js';
import { ASSISTANT_LIMITS, getPricingConfig } from '../config/pricing.js';
import { calculateScanCreditCost } from '../services/creditCostService.js';
import { logger } from '../utils/logger.js';
import {
  finalizeScanAndRecordUsage,
  getAssistantConversationById,
  listAssistantConversations,
  refundScanCredits,
  reserveCreditsForScan,
  saveAssistantConversationTurn,
  WalletError,
} from '../services/walletService.js';

export const createAssistantControllers = (deps = {}) => {
  const chatFn = deps.chatWithAssistantGemini || chatWithAssistantGemini;
  const reserveCredits = deps.reserveCreditsForScan || reserveCreditsForScan;
  const finalizeScan = deps.finalizeScanAndRecordUsage || finalizeScanAndRecordUsage;
  const refundCredits = deps.refundScanCredits || refundScanCredits;
  const saveConvTurn = deps.saveAssistantConversationTurn || saveAssistantConversationTurn;
  const listConvs = deps.listAssistantConversations || listAssistantConversations;
  const getConvById = deps.getAssistantConversationById || getAssistantConversationById;

  const chat = async (req, res, next) => {
    let parsedHistory = [];
    if (typeof req.body?.history === 'string') {
      try {
        parsedHistory = JSON.parse(req.body.history);
      } catch {
        parsedHistory = [];
      }
    } else if (Array.isArray(req.body?.history)) {
      parsedHistory = req.body.history;
    }

    const parsed = assistantChatSchema.safeParse({
      message: req.body?.message,
      conversationId: req.body?.conversationId,
      history: parsedHistory,
      language: req.body?.language,
    });

    if (!parsed.success) {
      const firstError =
        Object.values(parsed.error.flatten().fieldErrors).flat()[0] ||
        'Invalid assistant message.';
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: firstError },
      });
    }

    const estimatedInputTokens = Math.ceil(
      (String(parsed.data.message || '').length +
        parsed.data.history.reduce((sum, h) => sum + String(h?.content || '').length, 0)) /
        4
    );
    if (estimatedInputTokens > ASSISTANT_LIMITS.maxInputTokens) {
      return res.status(400).json({
        success: false,
        error: {
          code: 'INPUT_TOKEN_LIMIT_EXCEEDED',
          message: `Message exceeds the ${ASSISTANT_LIMITS.maxInputTokens}-token input limit. Please shorten your prompt.`,
        },
      });
    }

    let imageBuffer = null;
    let imageMimeType = null;
    if (req.file) {
      try {
        const validated = validateScreenshotBuffer(req.file);
        imageBuffer = req.file.buffer;
        imageMimeType = validated.mimeType;
      } catch (err) {
        if (err instanceof ImageValidationError) {
          return res.status(err.statusCode).json({
            success: false,
            error: { code: err.code, message: err.message },
          });
        }
        return next(err);
      }
    }

    const uid = req.user.uid;
    const pricingConfig = getPricingConfig();
    const minimumReserve = pricingConfig.tools.assistant.minimumReserveCredits || 1;
    const idempotencyKey = String(
      req.headers['x-idempotency-key'] ||
        req.body?.idempotencyKey ||
        crypto.randomUUID()
    ).trim();

    let reservation;
    try {
      reservation = await reserveCredits(
        {
          uid,
          scanType: 'assistant',
          creditsToReserve: minimumReserve,
          idempotencyKey,
        },
        deps.walletDeps
      );
    } catch (err) {
      if (err instanceof WalletError) {
        return res.status(err.statusCode).json({
          success: false,
          error: { code: err.code, message: err.message, details: err.details },
        });
      }
      return next(err);
    }

    if (reservation.alreadyCompleted && reservation.cachedResult) {
      return res.status(200).json({
        success: true,
        data: reservation.cachedResult,
        idempotentReplay: true,
        timestamp: new Date().toISOString(),
      });
    }

    try {
      const result = await chatFn({
        message: parsed.data.message,
        history: parsed.data.history,
        language: parsed.data.language,
        imageBuffer,
        imageMimeType,
      });

      const costBreakdown = calculateScanCreditCost(
        {
          scanType: 'assistant',
          model: result.model,
          usageMetadata: result.usageMetadata || null,
          hasImage: Boolean(imageBuffer),
        },
        pricingConfig
      );

      if (costBreakdown.belowMinMargin) {
        logger.warn('AI Assistant operation below 10% minimum margin threshold', {
          model: costBreakdown.model,
          totalCostINR: costBreakdown.totalCostINR,
          revenueBeforeGSTINR: costBreakdown.revenueBeforeGSTINR,
          grossProfitMarginPercent: costBreakdown.grossProfitMarginPercent,
        });
      }

      const publicResult = {
        reply: result.reply,
        summary: String(result.reply || '').slice(0, 240),
        safetyReminders: result.safetyReminders,
        suggestedFollowUps: result.suggestedFollowUps,
        analysisStatus: 'COMPLETE',
        riskScore: null,
        riskLevel: 'LOW',
        detectedScamType: 'Safety Guidance',
      };

      const billing = await finalizeScan(
        {
          uid,
          idempotencyKey: reservation.idempotencyKey,
          scanType: 'assistant',
          reservedCredits: reservation.reservedCredits,
          costBreakdown,
          analysisResult: publicResult,
        },
        deps.walletDeps
      );

      const billingPayload = {
        creditsCharged: billing.creditsCharged,
        balanceAfter: billing.balanceAfter,
        tokenUsage: costBreakdown.tokenUsage,
        model: costBreakdown.model,
      };

      let savedConversationId = parsed.data.conversationId || '';
      try {
        const savedConv = await saveConvTurn(
          {
            uid,
            conversationId: parsed.data.conversationId,
            userMessage: parsed.data.message,
            hasImage: Boolean(imageBuffer),
            assistantReply: result.reply,
            safetyReminders: result.safetyReminders,
            suggestedFollowUps: result.suggestedFollowUps,
            billing: billingPayload,
          },
          deps.walletDeps
        );
        savedConversationId = savedConv.conversationId;
      } catch (convErr) {
        logger.warn('Failed to persist assistant conversation turn', {
          error: convErr?.message,
        });
      }

      return res.status(200).json({
        success: true,
        data: {
          conversationId: savedConversationId,
          reply: result.reply,
          safetyReminders: result.safetyReminders,
          suggestedFollowUps: result.suggestedFollowUps,
          billing: billingPayload,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      try {
        await refundCredits(
          {
            uid,
            idempotencyKey: reservation.idempotencyKey,
            scanType: 'assistant',
            reservedCredits: reservation.reservedCredits,
            reason: err?.code || 'Assistant failure',
          },
          deps.walletDeps
        );
      } catch {
        // Best-effort refund
      }

      if (err instanceof GeminiServiceError) {
        return res.status(err.statusCode).json({
          success: false,
          error: { code: err.code, message: err.message },
        });
      }
      return next(err);
    }
  };

  const listConversations = async (req, res, next) => {
    try {
      const items = await listConvs(req.user.uid, deps.walletDeps);
      return res.status(200).json({
        success: true,
        data: items,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      if (err instanceof WalletError) {
        return res.status(err.statusCode).json({
          success: false,
          error: { code: err.code, message: err.message },
        });
      }
      return next(err);
    }
  };

  const getConversation = async (req, res, next) => {
    try {
      const conv = await getConvById(
        { uid: req.user.uid, conversationId: req.params.conversationId },
        deps.walletDeps
      );
      return res.status(200).json({
        success: true,
        data: conv,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      if (err instanceof WalletError) {
        return res.status(err.statusCode).json({
          success: false,
          error: { code: err.code, message: err.message },
        });
      }
      return next(err);
    }
  };

  return { chat, listConversations, getConversation };
};
