import crypto from 'node:crypto';
import {
  analyzeEmailSchema,
  analyzeMessageSchema,
  analyzeUrlSchema,
} from '../validators/analyze.validator.js';
import { analyzeContent, analyzeScreenshot as runScreenshotEngine } from '../services/riskEngine.js';
import { GeminiServiceError } from '../services/geminiService.js';
import { UrlValidationError } from '../services/urlSafetyService.js';
import {
  ImageValidationError,
  validateScreenshotBuffer,
} from '../services/imageValidationService.js';
import { getPricingConfig } from '../config/pricing.js';
import { calculateScanCreditCost } from '../services/creditCostService.js';
import {
  finalizeScanAndRecordUsage,
  refundScanCredits,
  reserveCreditsForScan,
  WalletError,
} from '../services/walletService.js';

const sendValidationError = (res, zodError) => {
  const flat = zodError.flatten();
  const firstFieldError = Object.values(flat.fieldErrors).flat()[0];
  const message =
    firstFieldError || flat.formErrors[0] || 'Invalid request payload.';

  return res.status(400).json({
    success: false,
    error: {
      code: 'VALIDATION_ERROR',
      message,
      details: flat.fieldErrors,
    },
  });
};

export const createAnalyzeControllers = (deps = {}) => {
  const runAnalysis = deps.analyzeContent || analyzeContent;
  const runScreenshot = deps.analyzeScreenshot || runScreenshotEngine;
  const reserveCredits = deps.reserveCreditsForScan || reserveCreditsForScan;
  const finalizeScan = deps.finalizeScanAndRecordUsage || finalizeScanAndRecordUsage;
  const refundCredits = deps.refundScanCredits || refundScanCredits;

  const executeChargedScan = async ({
    req,
    res,
    next,
    scanType,
    executor,
  }) => {
    const uid = req.user.uid;
    const pricingConfig = getPricingConfig();
    const toolConfig = pricingConfig.tools[scanType] || pricingConfig.tools.message;
    const minimumReserve = toolConfig.minimumReserveCredits || 1;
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
          scanType,
          creditsToReserve: minimumReserve,
          idempotencyKey,
        },
        deps.walletDeps
      );
    } catch (err) {
      if (err instanceof WalletError) {
        return res.status(err.statusCode).json({
          success: false,
          error: {
            code: err.code,
            message: err.message,
            details: err.details,
          },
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
      const result = await executor();

      if (result.analysisStatus !== 'COMPLETE') {
        const refundInfo = await refundCredits(
          {
            uid,
            idempotencyKey: reservation.idempotencyKey,
            scanType,
            reservedCredits: reservation.reservedCredits,
            reason: 'AI analysis inconclusive',
          },
          deps.walletDeps
        );

        return res.status(200).json({
          success: true,
          data: {
            ...result,
            billing: {
              creditsCharged: 0,
              refundedCredits: refundInfo.refundedCredits,
              balanceAfter: refundInfo.balanceAfter,
            },
          },
          timestamp: new Date().toISOString(),
        });
      }

      const costBreakdown = calculateScanCreditCost(
        {
          scanType,
          model: result.model,
          usageMetadata: result.usageMetadata || null,
        },
        pricingConfig
      );

      const { usageMetadata: _omit, ...publicResult } = result;

      const billing = await finalizeScan(
        {
          uid,
          idempotencyKey: reservation.idempotencyKey,
          scanType,
          reservedCredits: reservation.reservedCredits,
          costBreakdown,
          analysisResult: publicResult,
        },
        deps.walletDeps
      );

      return res.status(200).json({
        success: true,
        data: {
          ...publicResult,
          billing: {
            scanId: billing.scanId,
            creditsCharged: billing.creditsCharged,
            balanceAfter: billing.balanceAfter,
            isEstimatedCost: costBreakdown.isEstimated,
          },
        },
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      try {
        await refundCredits(
          {
            uid,
            idempotencyKey: reservation.idempotencyKey,
            scanType,
            reservedCredits: reservation.reservedCredits,
            reason: err?.code || 'Analysis failure',
          },
          deps.walletDeps
        );
      } catch {
        // Best-effort refund
      }

      if (err instanceof UrlValidationError) {
        return res.status(err.statusCode).json({
          success: false,
          error: { code: err.code, message: err.message },
        });
      }

      if (err instanceof GeminiServiceError && err.code === 'GEMINI_NOT_CONFIGURED') {
        return res.status(503).json({
          success: false,
          error: { code: err.code, message: err.message },
        });
      }
      return next(err);
    }
  };

  const analyzeMessage = async (req, res, next) => {
    const parsed = analyzeMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendValidationError(res, parsed.error);
    }

    return executeChargedScan({
      req,
      res,
      next,
      scanType: 'message',
      executor: () =>
        runAnalysis(
          {
            type: 'message',
            content: parsed.data.content,
            language: parsed.data.language,
          },
          deps.riskEngineDeps
        ),
    });
  };

  const analyzeEmail = async (req, res, next) => {
    const parsed = analyzeEmailSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendValidationError(res, parsed.error);
    }

    return executeChargedScan({
      req,
      res,
      next,
      scanType: 'email',
      executor: () =>
        runAnalysis(
          {
            type: 'email',
            subject: parsed.data.subject,
            sender: parsed.data.sender,
            content: parsed.data.body,
            language: parsed.data.language,
          },
          deps.riskEngineDeps
        ),
    });
  };

  const analyzeUrl = async (req, res, next) => {
    const parsed = analyzeUrlSchema.safeParse(req.body);
    if (!parsed.success) {
      return sendValidationError(res, parsed.error);
    }

    return executeChargedScan({
      req,
      res,
      next,
      scanType: 'url',
      executor: () =>
        runAnalysis(
          {
            type: 'url',
            content: parsed.data.url,
            language: parsed.data.language,
          },
          deps.riskEngineDeps
        ),
    });
  };

  const analyzeScreenshot = async (req, res, next) => {
    let validatedImage;
    try {
      validatedImage = validateScreenshotBuffer(req.file);
    } catch (err) {
      if (err instanceof ImageValidationError) {
        return res.status(err.statusCode).json({
          success: false,
          error: { code: err.code, message: err.message },
        });
      }
      return next(err);
    }

    const language = ['en', 'hi', 'hinglish'].includes(req.body?.language)
      ? req.body.language
      : 'en';

    return executeChargedScan({
      req,
      res,
      next,
      scanType: 'screenshot',
      executor: () =>
        runScreenshot(
          {
            buffer: req.file.buffer,
            mimeType: validatedImage.mimeType,
            language,
          },
          deps.riskEngineDeps
        ),
    });
  };

  return { analyzeMessage, analyzeEmail, analyzeUrl, analyzeScreenshot };
};
