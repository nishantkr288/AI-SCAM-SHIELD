import { Router } from 'express';
import {
  requireAuth as defaultRequireAuth,
  requireVerifiedEmail as defaultRequireVerifiedEmail,
} from '../middleware/auth.middleware.js';
import { createWalletControllers } from '../controllers/wallet.controller.js';

export const createWalletRoutes = (deps = {}) => {
  const router = Router();
  const requireAuth = deps.requireAuth || defaultRequireAuth;
  const requireVerifiedEmail = deps.requireVerifiedEmail || defaultRequireVerifiedEmail;
  const { bootstrap, getWallet, getDashboard, getTransactions, updateProfile } =
    createWalletControllers(deps);

  router.post('/wallet/bootstrap', requireAuth, requireVerifiedEmail, bootstrap);
  router.get('/wallet', requireAuth, requireVerifiedEmail, getWallet);
  router.get('/wallet/transactions', requireAuth, requireVerifiedEmail, getTransactions);
  router.get('/dashboard', requireAuth, requireVerifiedEmail, getDashboard);
  router.patch('/wallet/profile', requireAuth, requireVerifiedEmail, updateProfile);

  return router;
};

export default createWalletRoutes();
