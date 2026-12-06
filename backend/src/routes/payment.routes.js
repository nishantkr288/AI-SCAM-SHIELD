import { Router } from 'express';
import {
  requireAuth as defaultRequireAuth,
  requireVerifiedEmail as defaultRequireVerifiedEmail,
} from '../middleware/auth.middleware.js';
import { createPaymentControllers } from '../controllers/payment.controller.js';

export const createPaymentRoutes = (deps = {}) => {
  const router = Router();
  const requireAuth = deps.requireAuth || defaultRequireAuth;
  const requireVerifiedEmail =
    deps.requireVerifiedEmail || defaultRequireVerifiedEmail;
  const {
    status,
    quote,
    createOrder,
    listOrders,
    getOrder,
    initiate,
    refresh,
    downloadInvoice,
    webhook,
  } = createPaymentControllers(deps);

  router.get('/payments/status', status);
  router.post('/payments/quote', requireAuth, requireVerifiedEmail, quote);
  router.get('/payments/orders', requireAuth, requireVerifiedEmail, listOrders);
  router.post('/payments/orders', requireAuth, requireVerifiedEmail, createOrder);
  router.get('/payments/orders/:orderId', requireAuth, requireVerifiedEmail, getOrder);
  router.get('/payments/orders/:orderId/invoice', requireAuth, requireVerifiedEmail, downloadInvoice);
  router.post('/payments/orders/:orderId/initiate', requireAuth, requireVerifiedEmail, initiate);
  router.post('/payments/orders/:orderId/refresh', requireAuth, requireVerifiedEmail, refresh);
  router.post('/payments/webhook/fampay', webhook);

  return router;
};

export default createPaymentRoutes();
