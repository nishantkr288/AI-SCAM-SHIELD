import { Router } from 'express';
import multer from 'multer';
import {
  requireAuth as defaultRequireAuth,
  requireVerifiedEmail as defaultRequireVerifiedEmail,
} from '../middleware/auth.middleware.js';
import { createAnalyzeControllers } from '../controllers/analyze.controller.js';
import { MAX_SCREENSHOT_BYTES } from '../services/imageValidationService.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_SCREENSHOT_BYTES + 1024, // allow imageValidationService to return clean 400
    files: 1,
  },
});

const handleUploadMiddleware = (req, res, next) => {
  upload.single('screenshot')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      const code = err.code === 'LIMIT_FILE_SIZE' ? 'IMAGE_TOO_LARGE' : 'UPLOAD_ERROR';
      return res.status(400).json({
        success: false,
        error: {
          code,
          message:
            err.code === 'LIMIT_FILE_SIZE'
              ? `Screenshot must not exceed ${Math.round(MAX_SCREENSHOT_BYTES / (1024 * 1024))} MB.`
              : 'Invalid file upload.',
        },
      });
    }
    if (err) return next(err);
    return next();
  });
};

export const createAnalyzeRoutes = (deps = {}) => {
  const router = Router();
  const requireAuth = deps.requireAuth || defaultRequireAuth;
  const requireVerifiedEmail =
    deps.requireVerifiedEmail || defaultRequireVerifiedEmail;
  const { analyzeMessage, analyzeEmail, analyzeUrl, analyzeScreenshot } =
    createAnalyzeControllers(deps);

  router.post('/analyze/message', requireAuth, requireVerifiedEmail, analyzeMessage);
  router.post('/analyze/email', requireAuth, requireVerifiedEmail, analyzeEmail);
  router.post('/analyze/url', requireAuth, requireVerifiedEmail, analyzeUrl);
  router.post(
    '/analyze/screenshot',
    requireAuth,
    requireVerifiedEmail,
    handleUploadMiddleware,
    analyzeScreenshot
  );

  return router;
};

export default createAnalyzeRoutes();
