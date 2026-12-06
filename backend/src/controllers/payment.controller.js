import { z } from 'zod';
import {
  buildCheckoutQuote,
  createCheckoutOrder,
  FamPayAdapterError,
  getOrderForUser,
  getPaymentOrdersForUser,
  getPaymentStatus,
  initiateOrderPayment,
  PaymentError,
  processFamPayWebhook,
  refreshOrderPaymentStatus,
} from '../services/paymentService.js';
import { generatePaymentInvoicePdf } from '../services/pdfReportService.js';
import { CouponError } from '../services/couponService.js';

const quoteOrOrderSchema = z
  .object({
    packId: z.enum(['starter', 'popular', 'pro']).optional(),
    customCredits: z.coerce.number().int().optional(),
    couponCode: z.string().trim().max(12).optional().default(''),
  })
  .refine((d) => Boolean(d.packId || d.customCredits), {
    message: 'Please select a credit pack or enter a custom credit amount.',
  });

const sanitizeOrderForClient = (order) => {
  if (!order || typeof order !== 'object') return order;
  const { upiId: _hiddenUpiId, checkoutUrl: _hiddenCheckoutUrl, ...safeOrder } = order;
  return {
    ...safeOrder,
    merchantName: safeOrder.merchantName || 'NISHANT KUMAR',
  };
};

const handleKnownError = (res, err, next) => {
  if (
    err instanceof PaymentError ||
    err instanceof CouponError ||
    err instanceof FamPayAdapterError
  ) {
    return res.status(err.statusCode).json({
      success: false,
      error: { code: err.code, message: err.message },
    });
  }
  return next(err);
};

export const createPaymentControllers = (deps = {}) => {
  const fetchStatus = deps.getPaymentStatus || getPaymentStatus;
  const quoteFn = deps.buildCheckoutQuote || buildCheckoutQuote;
  const createOrderFn = deps.createCheckoutOrder || createCheckoutOrder;
  const getOrderFn = deps.getOrderForUser || getOrderForUser;
  const listOrdersFn = deps.getPaymentOrdersForUser || getPaymentOrdersForUser;
  const initiateFn = deps.initiateOrderPayment || initiateOrderPayment;
  const refreshFn = deps.refreshOrderPaymentStatus || refreshOrderPaymentStatus;
  const webhookFn = deps.processFamPayWebhook || processFamPayWebhook;
  const invoicePdfFn = deps.generatePaymentInvoicePdf || generatePaymentInvoicePdf;

  const status = (_req, res) =>
    res.status(200).json({
      success: true,
      data: fetchStatus(),
      timestamp: new Date().toISOString(),
    });

  const quote = async (req, res, next) => {
    const parsed = quoteOrOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      const msg =
        parsed.error.flatten().formErrors[0] || 'Invalid checkout quote request.';
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: msg },
      });
    }

    try {
      const result = await quoteFn(
        {
          uid: req.user.uid,
          packId: parsed.data.packId || '',
          customCredits: parsed.data.customCredits ?? null,
          couponCode: parsed.data.couponCode,
        },
        deps.paymentDeps
      );
      return res.status(200).json({
        success: true,
        data: result,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      return handleKnownError(res, err, next);
    }
  };

  const createOrder = async (req, res, next) => {
    const parsed = quoteOrOrderSchema.safeParse(req.body);
    if (!parsed.success) {
      const msg =
        parsed.error.flatten().formErrors[0] || 'Invalid credit order request.';
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: msg },
      });
    }

    try {
      const order = await createOrderFn(
        {
          uid: req.user.uid,
          packId: parsed.data.packId || '',
          customCredits: parsed.data.customCredits ?? null,
          couponCode: parsed.data.couponCode,
        },
        deps.paymentDeps
      );
      return res.status(201).json({
        success: true,
        data: order,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      return handleKnownError(res, err, next);
    }
  };

  const getOrder = async (req, res, next) => {
    try {
      const order = await getOrderFn(
        { uid: req.user.uid, orderId: req.params.orderId },
        deps.paymentDeps
      );
      return res.status(200).json({
        success: true,
        data: sanitizeOrderForClient(order),
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      return handleKnownError(res, err, next);
    }
  };

  const initiate = async (req, res, next) => {
    try {
      const order = await initiateFn(
        { uid: req.user.uid, orderId: req.params.orderId },
        deps.paymentDeps
      );
      return res.status(200).json({
        success: true,
        data: sanitizeOrderForClient(order),
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      return handleKnownError(res, err, next);
    }
  };

  const refresh = async (req, res, next) => {
    try {
      const order = await refreshFn(
        { uid: req.user.uid, orderId: req.params.orderId },
        deps.paymentDeps
      );
      return res.status(200).json({
        success: true,
        data: order,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      return handleKnownError(res, err, next);
    }
  };

  const webhook = async (req, res, next) => {
    const signatureHeader =
      req.headers['x-famgateway-signature'] || req.headers['x-signature'] || '';
    try {
      const result = await webhookFn(
        {
          rawBody: req.rawBody,
          payload: req.body,
          signatureHeader,
        },
        deps.paymentDeps
      );
      return res.status(200).json({ success: true, ...result });
    } catch (err) {
      return handleKnownError(res, err, next);
    }
  };

  const listOrders = async (req, res, next) => {
    try {
      const orders = await listOrdersFn(req.user.uid, deps.paymentDeps);
      return res.status(200).json({
        success: true,
        data: orders,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      return handleKnownError(res, err, next);
    }
  };

  const downloadInvoice = async (req, res, next) => {
    try {
      const order = await getOrderFn(
        { uid: req.user.uid, orderId: req.params.orderId },
        deps.paymentDeps
      );
      if (order.status !== 'PAID') {
        return res.status(400).json({
          success: false,
          error: {
            code: 'INVOICE_UNAVAILABLE',
            message: 'Payment receipt is available only for verified paid orders.',
          },
        });
      }

      const pdfBuffer = await invoicePdfFn({
        order,
        customer: {
          displayName: req.user.displayName,
          email: req.user.email,
        },
      });
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="AI-Scam-Shield-Receipt-${order.orderId}.pdf"`
      );
      return res.status(200).send(pdfBuffer);
    } catch (err) {
      return handleKnownError(res, err, next);
    }
  };

  return {
    status,
    quote,
    createOrder,
    listOrders,
    getOrder,
    initiate,
    refresh,
    downloadInvoice,
    webhook,
  };
};
