import { getFirebaseAuth } from '../config/firebaseAdmin.js';

export const createAuthMiddleware = (deps = {}) => {
  const getAuth = deps.getFirebaseAuth || getFirebaseAuth;

  const requireAuth = async (req, res, next) => {
    const authHeader = req.headers.authorization || '';
    const match = authHeader.match(/^Bearer\s+(.+)$/i);

    if (!match || !match[1]) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication token is required.',
        },
      });
    }

    const auth = getAuth();
    if (!auth) {
      return res.status(503).json({
        success: false,
        error: {
          code: 'AUTH_SERVICE_UNAVAILABLE',
          message: 'Authentication service is not configured on the server.',
        },
      });
    }

    try {
      const decoded = await auth.verifyIdToken(match[1].trim());
      req.user = {
        uid: decoded.uid,
        email: decoded.email || '',
        emailVerified: Boolean(decoded.email_verified),
        displayName: decoded.name || '',
      };
      return next();
    } catch {
      return res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_TOKEN',
          message: 'Invalid or expired authentication token.',
        },
      });
    }
  };

  const requireVerifiedEmail = (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'UNAUTHORIZED',
          message: 'Authentication required.',
        },
      });
    }

    if (!req.user.emailVerified) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'EMAIL_VERIFICATION_REQUIRED',
          message: 'Please verify your email address before using this feature.',
        },
      });
    }

    return next();
  };

  return { requireAuth, requireVerifiedEmail };
};

export const { requireAuth, requireVerifiedEmail } = createAuthMiddleware();
