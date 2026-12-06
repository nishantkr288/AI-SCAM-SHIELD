import admin from 'firebase-admin';
import { env, isFirebaseAdminConfigured } from './env.js';
import { logger } from '../utils/logger.js';

let firebaseApp = null;

export const getFirebaseAdminApp = () => {
  if (firebaseApp) return firebaseApp;
  if (admin.apps.length > 0) {
    firebaseApp = admin.apps[0];
    return firebaseApp;
  }

  if (!isFirebaseAdminConfigured()) {
    return null;
  }

  try {
    firebaseApp = admin.initializeApp({
      credential: admin.credential.cert({
        projectId: env.FIREBASE_PROJECT_ID,
        clientEmail: env.FIREBASE_CLIENT_EMAIL,
        privateKey: env.FIREBASE_PRIVATE_KEY,
      }),
    });
    return firebaseApp;
  } catch (err) {
    logger.error('Failed to initialize Firebase Admin SDK', {
      code: err?.code || 'FIREBASE_INIT_ERROR',
    });
    return null;
  }
};

export const getFirebaseAuth = () => {
  const app = getFirebaseAdminApp();
  return app ? admin.auth(app) : null;
};

export const getFirestoreDb = () => {
  const app = getFirebaseAdminApp();
  return app ? admin.firestore(app) : null;
};
