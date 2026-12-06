import { Router } from 'express';
import multer from 'multer';
import {
  requireAuth as defaultRequireAuth,
  requireVerifiedEmail as defaultRequireVerifiedEmail,
} from '../middleware/auth.middleware.js';
import { createAssistantControllers } from '../controllers/assistant.controller.js';
import { MAX_SCREENSHOT_BYTES } from '../services/imageValidationService.js';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_SCREENSHOT_BYTES + 1024,
    files: 1,
  },
});

const optionalImageUpload = (req, res, next) => {
  if (!req.is('multipart/form-data')) {
    return next();
  }
  upload.single('image')(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      const code = err.code === 'LIMIT_FILE_SIZE' ? 'IMAGE_TOO_LARGE' : 'UPLOAD_ERROR';
      return res.status(400).json({
        success: false,
        error: {
          code,
          message:
            err.code === 'LIMIT_FILE_SIZE'
              ? `Image must not exceed ${Math.round(MAX_SCREENSHOT_BYTES / (1024 * 1024))} MB.`
              : 'Invalid image upload.',
        },
      });
    }
    if (err) return next(err);
    return next();
  });
};

export const createAssistantRoutes = (deps = {}) => {
  const router = Router();
  const requireAuth = deps.requireAuth || defaultRequireAuth;
  const requireVerifiedEmail =
    deps.requireVerifiedEmail || defaultRequireVerifiedEmail;
  const { chat, listConversations, getConversation } = createAssistantControllers(deps);

  router.get(
    '/assistant/conversations',
    requireAuth,
    requireVerifiedEmail,
    listConversations
  );
  router.get(
    '/assistant/conversations/:conversationId',
    requireAuth,
    requireVerifiedEmail,
    getConversation
  );
  router.post(
    '/assistant/chat',
    requireAuth,
    requireVerifiedEmail,
    optionalImageUpload,
    chat
  );

  return router;
};

export default createAssistantRoutes();
