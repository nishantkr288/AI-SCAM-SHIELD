import { cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import { env, isFirebaseAdminConfigured } from './env.js';
import { logger } from '../utils/logger.js';

let firebaseApp = null;

export const getFirebaseAdminApp = () => {
  if (firebaseApp) return firebaseApp;
  const existingApps = getApps();
  if (existingApps.length > 0) {
    firebaseApp = existingApps[0];
    return firebaseApp;
  }

  if (!isFirebaseAdminConfigured()) {
    return null;
  }

  try {
    firebaseApp = initializeApp({
      credential: cert({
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
  return app ? getAuth(app) : null;
};

export const getFirestoreDb = () => {
  const app = getFirebaseAdminApp();
  return app ? getFirestore(app) : null;
};
