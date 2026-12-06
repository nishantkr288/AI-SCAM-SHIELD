import crypto from 'node:crypto';
import { getFirestoreDb } from '../config/firebaseAdmin.js';
import { FREE_TRIAL_CREDITS } from '../config/pricing.js';

export class WalletError extends Error {
  constructor(code, message, statusCode = 400, details = undefined) {
    super(message);
    this.name = 'WalletError';
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

export const TRANSACTION_TYPES = {
  FREE_TRIAL: 'FREE_TRIAL',
  PURCHASE: 'PURCHASE',
  PROMOTIONAL_BONUS: 'PROMOTIONAL_BONUS',
  COUPON_BONUS: 'COUPON_BONUS',
  SCAN_USAGE: 'SCAN_USAGE',
  REFUND: 'REFUND',
  ADMIN_ADJUSTMENT: 'ADMIN_ADJUSTMENT',
};

const getDbOrThrow = (dbOverride) => {
  const db = dbOverride || getFirestoreDb();
  if (!db) {
    throw new WalletError(
      'DATABASE_UNAVAILABLE',
      'Firestore database is not configured on the server.',
      503
    );
  }
  return db;
};

/**
 * Atomically initializes a verified user's profile and wallet, and awards
 * the one-time 10-credit FREE_TRIAL reward if not previously claimed.
 */
export const ensureUserAndClaimTrial = async (
  { uid, email, emailVerified, displayName = '' },
  { db: dbOverride } = {}
) => {
  if (!uid) {
    throw new WalletError('UNAUTHORIZED', 'Authenticated user ID is required.', 401);
  }
  if (!emailVerified) {
    throw new WalletError(
      'EMAIL_VERIFICATION_REQUIRED',
      'Free trial credits are awarded only after email verification.',
      403
    );
  }

  const db = getDbOrThrow(dbOverride);
  const now = new Date().toISOString();

  return db.runTransaction(async (tx) => {
    const userRef = db.collection('users').doc(uid);
    const walletRef = db.collection('wallets').doc(uid);
    const trialLockRef = db.collection('trialClaims').doc(uid);

    const [userSnap, walletSnap, trialLockSnap] = await Promise.all([
      tx.get(userRef),
      tx.get(walletRef),
      tx.get(trialLockRef),
    ]);

    const existingUser = userSnap.exists ? userSnap.data() : null;
    const existingWallet = walletSnap.exists ? walletSnap.data() : null;
    const trialAlreadyClaimed = Boolean(
      existingUser?.trialClaimed || trialLockSnap.exists
    );

    let balance = existingWallet ? Number(existingWallet.balance || 0) : 0;
    const totalPurchased = existingWallet
      ? Number(existingWallet.totalPurchased || 0)
      : 0;
    const totalUsed = existingWallet ? Number(existingWallet.totalUsed || 0) : 0;
    let awardedTrialNow = false;

    if (!trialAlreadyClaimed) {
      const balanceBefore = balance;
      balance += FREE_TRIAL_CREDITS;
      awardedTrialNow = true;

      const txId = `trial_${uid}`;
      const ledgerRef = db.collection('creditTransactions').doc(txId);

      tx.set(trialLockRef, {
        uid,
        claimedAt: now,
        credits: FREE_TRIAL_CREDITS,
      });

      tx.set(ledgerRef, {
        transactionId: txId,
        uid,
        type: TRANSACTION_TYPES.FREE_TRIAL,
        credits: FREE_TRIAL_CREDITS,
        balanceBefore,
        balanceAfter: balance,
        status: 'SUCCESS',
        description: 'One-time free trial credit reward',
        referenceId: `trial_${uid}`,
        createdAt: now,
      });
    }

    const userDoc = {
      uid,
      displayName: displayName || existingUser?.displayName || '',
      email: email || existingUser?.email || '',
      emailVerified: true,
      preferredLanguage: existingUser?.preferredLanguage || 'en',
      createdAt: existingUser?.createdAt || now,
      updatedAt: now,
      trialClaimed: true,
      accountStatus: existingUser?.accountStatus || 'active',
    };

    const walletDoc = {
      uid,
      balance,
      totalPurchased,
      totalUsed,
      updatedAt: now,
    };

    tx.set(userRef, userDoc, { merge: true });
    tx.set(walletRef, walletDoc, { merge: true });

    return {
      user: userDoc,
      wallet: walletDoc,
      trialAwarded: awardedTrialNow,
      freeTrialCredits: FREE_TRIAL_CREDITS,
    };
  });
};

/**
 * Atomically checks sufficient balance, enforces idempotency for a scan request,
 * and deducts the reserved credits.
 */
export const reserveCreditsForScan = async (
  { uid, scanType, creditsToReserve, idempotencyKey },
  { db: dbOverride } = {}
) => {
  const amount = Math.max(1, Math.floor(Number(creditsToReserve) || 1));
  const safeKey = (idempotencyKey || crypto.randomUUID()).trim();
  const db = getDbOrThrow(dbOverride);
  const now = new Date().toISOString();

  return db.runTransaction(async (tx) => {
    const walletRef = db.collection('wallets').doc(uid);
    const idempotencyRef = db.collection('scanRequests').doc(`${uid}_${safeKey}`);

    const [walletSnap, idemSnap] = await Promise.all([
      tx.get(walletRef),
      tx.get(idempotencyRef),
    ]);

    if (idemSnap.exists) {
      const existingReq = idemSnap.data();
      if (existingReq.status === 'COMPLETED' && existingReq.result) {
        return {
          alreadyCompleted: true,
          cachedResult: existingReq.result,
          idempotencyKey: safeKey,
        };
      }
      throw new WalletError(
        'DUPLICATE_SCAN_IN_PROGRESS',
        'A scan with this request key is already in progress or was already processed.',
        409
      );
    }

    if (!walletSnap.exists) {
      throw new WalletError(
        'INSUFFICIENT_CREDITS',
        'Insufficient credits. Please purchase credits or claim your free trial.',
        402,
        { requiredCredits: amount, currentBalance: 0 }
      );
    }

    const wallet = walletSnap.data();
    const currentBalance = Number(wallet.balance || 0);

    if (currentBalance < amount) {
      throw new WalletError(
        'INSUFFICIENT_CREDITS',
        `Insufficient credits. This scan requires at least ${amount} credit(s), but your balance is ${currentBalance}.`,
        402,
        { requiredCredits: amount, currentBalance }
      );
    }

    const nextBalance = currentBalance - amount;
    const nextTotalUsed = Number(wallet.totalUsed || 0) + amount;
    const txId = `scan_res_${crypto.randomUUID()}`;

    tx.set(
      walletRef,
      {
        uid,
        balance: nextBalance,
        totalUsed: nextTotalUsed,
        updatedAt: now,
      },
      { merge: true }
    );

    tx.set(db.collection('creditTransactions').doc(txId), {
      transactionId: txId,
      uid,
      type: TRANSACTION_TYPES.SCAN_USAGE,
      scanType,
      credits: -amount,
      balanceBefore: currentBalance,
      balanceAfter: nextBalance,
      status: 'SUCCESS',
      description: `Reserved credits for ${scanType} scan`,
      referenceId: safeKey,
      createdAt: now,
    });

    tx.set(idempotencyRef, {
      uid,
      idempotencyKey: safeKey,
      scanType,
      reservedCredits: amount,
      status: 'RESERVED',
      createdAt: now,
      updatedAt: now,
    });

    return {
      alreadyCompleted: false,
      idempotencyKey: safeKey,
      reservedCredits: amount,
      balanceAfterReserve: nextBalance,
    };
  });
};

/**
 * Reconciles any difference between reserved credits and actual computed cost,
 * and records scanHistory, usageCosts, and final idempotency state.
 */
export const finalizeScanAndRecordUsage = async (
  {
    uid,
    idempotencyKey,
    scanType,
    reservedCredits,
    costBreakdown,
    analysisResult,
  },
  { db: dbOverride } = {}
) => {
  const db = getDbOrThrow(dbOverride);
  const now = new Date().toISOString();
  const scanId = `scan_${crypto.randomUUID()}`;
  const usageId = `usage_${crypto.randomUUID()}`;
  const finalCredits = costBreakdown.creditsToCharge;
  const delta = finalCredits - reservedCredits;

  return db.runTransaction(async (tx) => {
    const walletRef = db.collection('wallets').doc(uid);
    const idempotencyRef = db.collection('scanRequests').doc(`${uid}_${idempotencyKey}`);
    const walletSnap = await tx.get(walletRef);

    const wallet = walletSnap.exists ? walletSnap.data() : { balance: 0, totalUsed: 0 };
    let finalBalance = Number(wallet.balance || 0);
    let finalTotalUsed = Number(wallet.totalUsed || 0);
    let actualCharged = reservedCredits;

    if (delta > 0 && finalBalance >= delta) {
      const prevBal = finalBalance;
      finalBalance -= delta;
      finalTotalUsed += delta;
      actualCharged = finalCredits;

      const adjTxId = `scan_adj_${crypto.randomUUID()}`;
      tx.set(db.collection('creditTransactions').doc(adjTxId), {
        transactionId: adjTxId,
        uid,
        type: TRANSACTION_TYPES.SCAN_USAGE,
        scanType,
        scanId,
        credits: -delta,
        balanceBefore: prevBal,
        balanceAfter: finalBalance,
        status: 'SUCCESS',
        description: `Additional usage reconciliation for ${scanType} scan`,
        referenceId: scanId,
        createdAt: now,
      });
    } else if (delta < 0) {
      const prevBal = finalBalance;
      const refundDelta = Math.abs(delta);
      finalBalance += refundDelta;
      finalTotalUsed = Math.max(0, finalTotalUsed - refundDelta);
      actualCharged = finalCredits;

      const refTxId = `scan_diff_${crypto.randomUUID()}`;
      tx.set(db.collection('creditTransactions').doc(refTxId), {
        transactionId: refTxId,
        uid,
        type: TRANSACTION_TYPES.REFUND,
        scanType,
        scanId,
        credits: refundDelta,
        balanceBefore: prevBal,
        balanceAfter: finalBalance,
        status: 'REFUNDED',
        description: `Unused reserved credit reconciliation for ${scanType} scan`,
        referenceId: scanId,
        createdAt: now,
      });
    }

    tx.set(
      walletRef,
      {
        uid,
        balance: finalBalance,
        totalUsed: finalTotalUsed,
        updatedAt: now,
      },
      { merge: true }
    );

    // Store safe scan report metadata only (never store raw message/email bodies or screenshots)
    tx.set(db.collection('scanHistory').doc(scanId), {
      scanId,
      uid,
      scanType,
      riskScore: analysisResult.riskScore,
      riskLevel: analysisResult.riskLevel,
      detectedScamType: analysisResult.detectedScamType || '',
      summary: analysisResult.summary || '',
      indicators: Array.isArray(analysisResult.indicators)
        ? analysisResult.indicators.slice(0, 12)
        : [],
      suspiciousPhrases: Array.isArray(analysisResult.suspiciousPhrases)
        ? analysisResult.suspiciousPhrases.slice(0, 15)
        : [],
      explanation: analysisResult.explanation || '',
      recommendedActions: Array.isArray(analysisResult.recommendedActions)
        ? analysisResult.recommendedActions.slice(0, 8)
        : [],
      evidenceLimitations: analysisResult.evidenceLimitations || '',
      analysisStatus: analysisResult.analysisStatus,
      creditsCharged: actualCharged,
      disclaimer: analysisResult.disclaimer || '',
      createdAt: now,
    });

    // Store financial usage cost record (no scanned content)
    tx.set(db.collection('usageCosts').doc(usageId), {
      usageId,
      uid,
      scanId,
      operationType: costBreakdown.operationType || scanType,
      scanType,
      model: costBreakdown.model,
      inputTokens: costBreakdown.tokenUsage.inputTokens,
      outputTokens: costBreakdown.tokenUsage.outputTokens,
      thinkingTokens: costBreakdown.tokenUsage.thinkingTokens,
      apiCostINR: costBreakdown.apiCostINR,
      imageProcessingCostINR: costBreakdown.imageProcessingCostINR || 0,
      infrastructureCostINR: costBreakdown.infrastructureCostINR,
      paymentFeeAllocationINR: costBreakdown.paymentFeeAllocationINR || 0,
      totalCostINR: costBreakdown.totalCostINR,
      revenueBeforeGSTINR: costBreakdown.revenueBeforeGSTINR ?? actualCharged,
      grossProfitINR: costBreakdown.grossProfitINR ?? null,
      grossProfitMarginPercent: costBreakdown.grossProfitMarginPercent ?? null,
      belowMinMargin: Boolean(costBreakdown.belowMinMargin),
      creditsCharged: actualCharged,
      isEstimated: costBreakdown.isEstimated,
      pricingVersion: costBreakdown.pricingVersion,
      createdAt: now,
    });

    tx.set(
      idempotencyRef,
      {
        status: 'COMPLETED',
        scanId,
        creditsCharged: actualCharged,
        result: analysisResult,
        updatedAt: now,
      },
      { merge: true }
    );

    return {
      scanId,
      creditsCharged: actualCharged,
      balanceAfter: finalBalance,
    };
  });
};

/**
 * Refunds reserved credits if Gemini fails or returns an unverified response.
 */
export const refundScanCredits = async (
  { uid, idempotencyKey, scanType, reservedCredits, reason },
  { db: dbOverride } = {}
) => {
  const db = getDbOrThrow(dbOverride);
  const now = new Date().toISOString();
  const txId = `refund_${crypto.randomUUID()}`;

  return db.runTransaction(async (tx) => {
    const walletRef = db.collection('wallets').doc(uid);
    const idempotencyRef = db.collection('scanRequests').doc(`${uid}_${idempotencyKey}`);
    const walletSnap = await tx.get(walletRef);

    const wallet = walletSnap.exists ? walletSnap.data() : { balance: 0, totalUsed: 0 };
    const prevBalance = Number(wallet.balance || 0);
    const nextBalance = prevBalance + reservedCredits;
    const nextTotalUsed = Math.max(0, Number(wallet.totalUsed || 0) - reservedCredits);

    tx.set(
      walletRef,
      {
        uid,
        balance: nextBalance,
        totalUsed: nextTotalUsed,
        updatedAt: now,
      },
      { merge: true }
    );

    tx.set(db.collection('creditTransactions').doc(txId), {
      transactionId: txId,
      uid,
      type: TRANSACTION_TYPES.REFUND,
      scanType,
      credits: reservedCredits,
      balanceBefore: prevBalance,
      balanceAfter: nextBalance,
      status: 'REFUNDED',
      description: `Automatic refund for failed ${scanType} analysis (${reason})`,
      referenceId: idempotencyKey,
      createdAt: now,
    });

    tx.set(
      idempotencyRef,
      {
        status: 'REFUNDED',
        updatedAt: now,
      },
      { merge: true }
    );

    return {
      refundedCredits: reservedCredits,
      balanceAfter: nextBalance,
    };
  });
};

export const queryByUidOrdered = async (
  db,
  collectionName,
  uid,
  limitCount,
  orderField = 'createdAt'
) => {
  try {
    const snap = await db
      .collection(collectionName)
      .where('uid', '==', uid)
      .orderBy(orderField, 'desc')
      .limit(limitCount)
      .get();
    return snap.docs.map((d) => d.data());
  } catch (err) {
    if (err?.code === 9 || /requires an index/i.test(String(err?.message || ''))) {
      const snap = await db
        .collection(collectionName)
        .where('uid', '==', uid)
        .limit(Math.max(limitCount, 200))
        .get();
      return snap.docs
        .map((d) => d.data())
        .sort((a, b) =>
          String(b[orderField] || '').localeCompare(String(a[orderField] || ''))
        )
        .slice(0, limitCount);
    }
    throw err;
  }
};

/**
 * Fetches wallet summary, recent transactions, and scan history for the dashboard.
 */
export const getDashboardAndWalletData = async (uid, { db: dbOverride } = {}) => {
  const db = getDbOrThrow(dbOverride);

  const [userSnap, walletSnap, transactions, scanHistory] = await Promise.all([
    db.collection('users').doc(uid).get(),
    db.collection('wallets').doc(uid).get(),
    queryByUidOrdered(db, 'creditTransactions', uid, 20),
    queryByUidOrdered(db, 'scanHistory', uid, 15),
  ]);

  const user = userSnap.exists ? userSnap.data() : null;
  const wallet = walletSnap.exists
    ? walletSnap.data()
    : { uid, balance: 0, totalPurchased: 0, totalUsed: 0 };

  const riskOverview = scanHistory.reduce(
    (acc, scan) => {
      const level = scan.riskLevel || 'UNKNOWN';
      acc[level] = (acc[level] || 0) + 1;
      acc.total += 1;
      return acc;
    },
    { total: 0, LOW: 0, MEDIUM: 0, HIGH: 0, CRITICAL: 0, UNKNOWN: 0 }
  );

  return {
    user,
    wallet,
    transactions,
    scanHistory,
    riskOverview,
  };
};

/**
 * Fetches paginated, filterable scan history owned by the authenticated user.
 */
export const getScanHistoryPage = async (
  { uid, scanType = '', riskLevel = '', page = 1, limit = 10 },
  { db: dbOverride } = {}
) => {
  const db = getDbOrThrow(dbOverride);
  const safeLimit = Math.max(1, Math.min(50, Number(limit) || 10));
  const safePage = Math.max(1, Number(page) || 1);

  let items = await queryByUidOrdered(db, 'scanHistory', uid, 200);

  if (scanType) {
    items = items.filter((item) => item.scanType === scanType);
  }
  if (riskLevel) {
    items = items.filter((item) => item.riskLevel === riskLevel);
  }

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const offset = (safePage - 1) * safeLimit;
  const paginated = items.slice(offset, offset + safeLimit);

  return {
    items: paginated,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
};

/**
 * Fetches a single scan report owned by the authenticated user.
 */
export const getScanReportById = async (
  { uid, scanId },
  { db: dbOverride } = {}
) => {
  if (!scanId || typeof scanId !== 'string') {
    throw new WalletError('INVALID_SCAN_ID', 'Invalid scan ID.', 400);
  }
  const db = getDbOrThrow(dbOverride);
  const snap = await db.collection('scanHistory').doc(scanId).get();

  if (!snap.exists) {
    throw new WalletError('SCAN_NOT_FOUND', 'Scan report not found.', 404);
  }

  const report = snap.data();
  if (report.uid !== uid) {
    throw new WalletError(
      'FORBIDDEN',
      'You do not have permission to access this scan report.',
      403
    );
  }

  return report;
};

/**
 * Updates only safe user-editable profile fields (displayName, preferredLanguage)
 * in Firestore and optionally syncs Firebase Auth displayName.
 */
export const updateUserProfile = async (
  { uid, displayName, preferredLanguage },
  { db: dbOverride, auth: authOverride } = {}
) => {
  if (!uid) {
    throw new WalletError('UNAUTHORIZED', 'Authentication required.', 401);
  }
  const db = getDbOrThrow(dbOverride);
  const now = new Date().toISOString();
  const updates = { updatedAt: now };

  if (displayName !== undefined) {
    const cleanName = String(displayName).trim();
    if (!cleanName || cleanName.length < 2 || cleanName.length > 80) {
      throw new WalletError(
        'VALIDATION_ERROR',
        'Full name must be between 2 and 80 characters.',
        400
      );
    }
    updates.displayName = cleanName;
  }

  if (preferredLanguage !== undefined) {
    if (!['en', 'hi', 'hinglish'].includes(preferredLanguage)) {
      throw new WalletError(
        'VALIDATION_ERROR',
        'Language must be en, hi, or hinglish.',
        400
      );
    }
    updates.preferredLanguage = preferredLanguage;
  }

  const userRef = db.collection('users').doc(uid);
  const snap = await userRef.get();
  if (!snap.exists) {
    await userRef.set({
      uid,
      displayName: updates.displayName || '',
      preferredLanguage: updates.preferredLanguage || 'en',
      createdAt: now,
      updatedAt: now,
      trialClaimed: false,
      accountStatus: 'active',
    });
  } else {
    await userRef.set(updates, { merge: true });
  }

  if (updates.displayName && authOverride?.updateUser) {
    await authOverride.updateUser(uid, { displayName: updates.displayName });
  }

  const updatedSnap = await userRef.get();
  return updatedSnap.data();
};

const normalizeLedgerEntry = (tx) => {
  const credits = Number(tx.credits || 0);
  const balanceAfter =
    tx.balanceAfter !== undefined && tx.balanceAfter !== null
      ? Number(tx.balanceAfter)
      : null;
  const balanceBefore =
    tx.balanceBefore !== undefined && tx.balanceBefore !== null
      ? Number(tx.balanceBefore)
      : balanceAfter !== null
      ? balanceAfter - credits
      : null;
  const status =
    tx.status ||
    (tx.type === TRANSACTION_TYPES.REFUND ? 'REFUNDED' : 'SUCCESS');

  return {
    ...tx,
    credits,
    balanceBefore,
    balanceAfter,
    status,
  };
};

/**
 * Queries authenticated user's credit transaction ledger from Firestore with
 * server-side filtering (type/status), search by ID, date range, and pagination.
 */
export const getWalletTransactions = async (
  {
    uid,
    filter = 'all',
    search = '',
    dateFrom = '',
    dateTo = '',
    page = 1,
    limit = 10,
  },
  { db: dbOverride } = {}
) => {
  if (!uid) {
    throw new WalletError('UNAUTHORIZED', 'Authentication required.', 401);
  }
  const db = getDbOrThrow(dbOverride);
  const safeLimit = Math.max(1, Math.min(50, Number(limit) || 10));
  const safePage = Math.max(1, Number(page) || 1);

  const rawItems = await queryByUidOrdered(db, 'creditTransactions', uid, 500);
  let items = rawItems.map((d) => normalizeLedgerEntry(d));

  const normalizedFilter = String(filter || 'all').toLowerCase();
  if (normalizedFilter === 'purchases') {
    items = items.filter((t) => t.type === TRANSACTION_TYPES.PURCHASE);
  } else if (normalizedFilter === 'usage') {
    items = items.filter((t) => t.type === TRANSACTION_TYPES.SCAN_USAGE);
  } else if (normalizedFilter === 'trial') {
    items = items.filter((t) => t.type === TRANSACTION_TYPES.FREE_TRIAL);
  } else if (normalizedFilter === 'bonus') {
    items = items.filter((t) =>
      [TRANSACTION_TYPES.PROMOTIONAL_BONUS, TRANSACTION_TYPES.COUPON_BONUS].includes(t.type)
    );
  } else if (normalizedFilter === 'refunds') {
    items = items.filter(
      (t) => t.type === TRANSACTION_TYPES.REFUND || t.status === 'REFUNDED'
    );
  } else if (normalizedFilter === 'success') {
    items = items.filter((t) => t.status === 'SUCCESS');
  } else if (normalizedFilter === 'pending') {
    items = items.filter((t) => t.status === 'PENDING');
  } else if (normalizedFilter === 'failed') {
    items = items.filter((t) => t.status === 'FAILED');
  }

  const q = String(search || '').trim().toLowerCase();
  if (q) {
    items = items.filter((t) =>
      [t.transactionId, t.referenceId, t.scanId, t.orderId, t.description]
        .filter(Boolean)
        .some((val) => String(val).toLowerCase().includes(q))
    );
  }

  if (dateFrom) {
    const fromMs = Date.parse(dateFrom);
    if (!Number.isNaN(fromMs)) {
      items = items.filter((t) => Date.parse(t.createdAt || '') >= fromMs);
    }
  }
  if (dateTo) {
    const parsedTo = new Date(dateTo);
    if (!Number.isNaN(parsedTo.getTime())) {
      // Include the full end date when YYYY-MM-DD is passed
      if (/^\d{4}-\d{2}-\d{2}$/.test(String(dateTo).trim())) {
        parsedTo.setUTCHours(23, 59, 59, 999);
      }
      const toMs = parsedTo.getTime();
      items = items.filter((t) => Date.parse(t.createdAt || '') <= toMs);
    }
  }

  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / safeLimit));
  const offset = (safePage - 1) * safeLimit;
  const paginated = items.slice(offset, offset + safeLimit);

  return {
    items: paginated,
    pagination: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages,
    },
  };
};

/**
 * Appends a completed user + AI Safety Assistant turn to `assistantConversations/{conversationId}`
 * in Firestore (owner-scoped).
 */
export const saveAssistantConversationTurn = async (
  {
    uid,
    conversationId = '',
    userMessage,
    hasImage = false,
    assistantReply,
    safetyReminders = [],
    suggestedFollowUps = [],
    billing = null,
  },
  { db: dbOverride } = {}
) => {
  if (!uid) {
    throw new WalletError('UNAUTHORIZED', 'Authentication required.', 401);
  }
  const db = getDbOrThrow(dbOverride);
  const now = new Date().toISOString();
  let convId = String(conversationId || '').trim() || `conv_${crypto.randomUUID()}`;

  const convRef = db.collection('assistantConversations').doc(convId);
  const existingSnap = await convRef.get();
  let existing = existingSnap.exists ? existingSnap.data() : null;

  if (existing && existing.uid !== uid) {
    // Never overwrite another user's conversation; create a fresh thread
    convId = `conv_${crypto.randomUUID()}`;
    existing = null;
  }

  const prevMessages = Array.isArray(existing?.messages) ? existing.messages : [];
  const nextMessages = [
    ...prevMessages,
    {
      role: 'user',
      content: String(userMessage || '').slice(0, 2000),
      hasImage: Boolean(hasImage),
      createdAt: now,
    },
    {
      role: 'assistant',
      content: String(assistantReply || ''),
      safetyReminders: Array.isArray(safetyReminders) ? safetyReminders.slice(0, 6) : [],
      suggestedFollowUps: Array.isArray(suggestedFollowUps)
        ? suggestedFollowUps.slice(0, 4)
        : [],
      billing: billing || null,
      createdAt: now,
    },
  ].slice(-60);

  const title =
    existing?.title ||
    String(userMessage || 'Safety Conversation').trim().slice(0, 70);

  const docData = {
    conversationId: convId,
    uid,
    title,
    lastMessagePreview: String(assistantReply || '').trim().slice(0, 140),
    messageCount: nextMessages.length,
    messages: nextMessages,
    createdAt: existing?.createdAt || now,
    updatedAt: now,
  };

  await db.collection('assistantConversations').doc(convId).set(docData, { merge: true });
  return docData;
};

/**
 * Lists recent AI Safety Assistant conversations owned by the authenticated user.
 */
export const listAssistantConversations = async (uid, { db: dbOverride } = {}) => {
  if (!uid) {
    throw new WalletError('UNAUTHORIZED', 'Authentication required.', 401);
  }
  const db = getDbOrThrow(dbOverride);
  const docs = await queryByUidOrdered(
    db,
    'assistantConversations',
    uid,
    25,
    'updatedAt'
  );
  return docs.map((c) => ({
    conversationId: c.conversationId,
    title: c.title || 'Safety Conversation',
    lastMessagePreview: c.lastMessagePreview || '',
    messageCount: Number(c.messageCount || c.messages?.length || 0),
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
  }));
};

/**
 * Fetches a single AI Safety Assistant conversation owned by the authenticated user.
 */
export const getAssistantConversationById = async (
  { uid, conversationId },
  { db: dbOverride } = {}
) => {
  if (!conversationId || typeof conversationId !== 'string') {
    throw new WalletError('INVALID_CONVERSATION_ID', 'Invalid conversation ID.', 400);
  }
  const db = getDbOrThrow(dbOverride);
  const snap = await db.collection('assistantConversations').doc(conversationId).get();
  if (!snap.exists) {
    throw new WalletError('CONVERSATION_NOT_FOUND', 'Conversation not found.', 404);
  }
  const conv = snap.data();
  if (conv.uid !== uid) {
    throw new WalletError(
      'FORBIDDEN',
      'You do not have permission to access this conversation.',
      403
    );
  }
  return conv;
};
