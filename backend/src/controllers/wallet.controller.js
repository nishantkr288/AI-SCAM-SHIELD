import { z } from 'zod';
import { getFirebaseAuth } from '../config/firebaseAdmin.js';
import {
  ensureUserAndClaimTrial,
  getDashboardAndWalletData,
  getWalletTransactions,
  updateUserProfile,
  WalletError,
} from '../services/walletService.js';

const updateProfileSchema = z
  .object({
    displayName: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80).optional(),
    preferredLanguage: z.enum(['en', 'hi', 'hinglish']).optional(),
  })
  .refine((d) => d.displayName !== undefined || d.preferredLanguage !== undefined, {
    message: 'No profile updates provided.',
  });

export const createWalletControllers = (deps = {}) => {
  const bootstrapUser = deps.ensureUserAndClaimTrial || ensureUserAndClaimTrial;
  const fetchDashboard = deps.getDashboardAndWalletData || getDashboardAndWalletData;
  const fetchTransactions = deps.getWalletTransactions || getWalletTransactions;
  const updateProfileFn = deps.updateUserProfile || updateUserProfile;
  const getAuth = deps.getFirebaseAuth || getFirebaseAuth;

  const bootstrap = async (req, res, next) => {
    try {
      const result = await bootstrapUser(req.user, deps.walletDeps);
      return res.status(200).json({
        success: true,
        data: result,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      if (err instanceof WalletError) {
        return res.status(err.statusCode).json({
          success: false,
          error: { code: err.code, message: err.message, details: err.details },
        });
      }
      return next(err);
    }
  };

  const getWallet = async (req, res, next) => {
    try {
      const data = await fetchDashboard(req.user.uid, deps.walletDeps);
      return res.status(200).json({
        success: true,
        data: {
          wallet: data.wallet,
          trialClaimed: Boolean(data.user?.trialClaimed),
          transactions: data.transactions,
        },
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

  const getDashboard = async (req, res, next) => {
    try {
      const data = await fetchDashboard(req.user.uid, deps.walletDeps);
      return res.status(200).json({
        success: true,
        data,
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

  const updateProfile = async (req, res, next) => {
    const parsed = updateProfileSchema.safeParse(req.body);
    if (!parsed.success) {
      const msg =
        Object.values(parsed.error.flatten().fieldErrors).flat()[0] ||
        parsed.error.flatten().formErrors[0] ||
        'Invalid profile data.';
      return res.status(400).json({
        success: false,
        error: { code: 'VALIDATION_ERROR', message: msg },
      });
    }

    try {
      const user = await updateProfileFn(
        {
          uid: req.user.uid,
          displayName: parsed.data.displayName,
          preferredLanguage: parsed.data.preferredLanguage,
        },
        {
          ...(deps.walletDeps || {}),
          auth: deps.walletDeps?.auth || getAuth(),
        }
      );
      return res.status(200).json({
        success: true,
        data: user,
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

  const getTransactions = async (req, res, next) => {
    try {
      const data = await fetchTransactions(
        {
          uid: req.user.uid,
          filter: req.query.filter || 'all',
          search: req.query.search || '',
          dateFrom: req.query.dateFrom || '',
          dateTo: req.query.dateTo || '',
          page: req.query.page || 1,
          limit: req.query.limit || 10,
        },
        deps.walletDeps
      );
      return res.status(200).json({
        success: true,
        data,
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

  return { bootstrap, getWallet, getDashboard, getTransactions, updateProfile };
};
