import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import { env } from './config/env.js';
import { apiRateLimiter } from './middleware/rateLimit.middleware.js';
import { notFoundHandler, errorHandler } from './middleware/error.middleware.js';
import healthRoutes from './routes/health.routes.js';
import pricingRoutes from './routes/pricing.routes.js';
import { createAnalyzeRoutes } from './routes/analyze.routes.js';
import { createWalletRoutes } from './routes/wallet.routes.js';
import { createPaymentRoutes } from './routes/payment.routes.js';
import { createAssistantRoutes } from './routes/assistant.routes.js';
import { createScansRoutes } from './routes/scans.routes.js';

export const createApp = (options = {}) => {
  const app = express();

  app.use(helmet());

  const allowedOrigins = env.FRONTEND_URL.split(',').map((origin) => origin.trim());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes(origin)) {
          return callback(null, true);
        }
        const corsError = new Error('Origin not allowed by CORS');
        corsError.statusCode = 403;
        corsError.code = 'CORS_FORBIDDEN';
        return callback(corsError);
      },
      credentials: true,
    })
  );

  app.use(
    express.json({
      limit: '100kb',
      verify: (req, _res, buf) => {
        req.rawBody = buf.toString('utf8');
      },
    })
  );
  app.use(express.urlencoded({ extended: false, limit: '100kb' }));

  app.use('/api', apiRateLimiter);
  app.use('/api', healthRoutes);
  app.use('/api', pricingRoutes);
  app.use('/api', createAnalyzeRoutes(options.analyzeDeps));
  app.use('/api', createWalletRoutes(options.walletDeps));
  app.use('/api', createPaymentRoutes(options.paymentDeps));
  app.use('/api', createAssistantRoutes(options.assistantDeps));
  app.use('/api', createScansRoutes(options.scansDeps));

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
};
