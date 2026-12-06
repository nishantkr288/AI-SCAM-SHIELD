import { Router } from 'express';
import {
  requireAuth as defaultRequireAuth,
  requireVerifiedEmail as defaultRequireVerifiedEmail,
} from '../middleware/auth.middleware.js';
import { createScansControllers } from '../controllers/scans.controller.js';

export const createScansRoutes = (deps = {}) => {
  const router = Router();
  const requireAuth = deps.requireAuth || defaultRequireAuth;
  const requireVerifiedEmail =
    deps.requireVerifiedEmail || defaultRequireVerifiedEmail;
  const { listHistory, getReport, downloadPdf } = createScansControllers(deps);

  router.get('/scans/history', requireAuth, requireVerifiedEmail, listHistory);
  router.get('/scans/:scanId', requireAuth, requireVerifiedEmail, getReport);
  router.get('/scans/:scanId/pdf', requireAuth, requireVerifiedEmail, downloadPdf);

  return router;
};

export default createScansRoutes();
