# AI Scam Shield — Database Schema (Phase 4)

Cloud Firestore is the primary database. Security rules in `firestore.rules` enforce owner-only reads where appropriate and deny all client-side writes (`allow write: if false`). All financial, wallet, trial, and usage records are written exclusively by the trusted Node.js backend via `firebase-admin` transactions.

## Collections

### `users/{uid}`
- `uid` (string)
- `displayName` (string)
- `email` (string)
- `emailVerified` (boolean)
- `trialClaimed` (boolean)
- `accountStatus` (string)
- `createdAt`, `updatedAt` (ISO 8601 strings)

### `wallets/{uid}`
- `uid` (string)
- `balance` (number)
- `totalPurchased` (number)
- `totalUsed` (number)
- `updatedAt` (ISO 8601 string)

### `creditTransactions/{transactionId}`
Immutable credit ledger. Types: `FREE_TRIAL`, `PURCHASE`, `SCAN_USAGE`, `REFUND`, `ADMIN_ADJUSTMENT`.
- `transactionId`, `uid`, `type`, `credits` (+/-), `balanceAfter`, `description`, `referenceId`, `createdAt`

### `scanHistory/{scanId}`
Stores safe scan report metadata only (never stores raw message/email bodies or uploaded screenshots).
- `scanId`, `uid`, `scanType`, `riskScore`, `riskLevel`, `detectedScamType`, `summary`, `indicators`, `suspiciousPhrases`, `explanation`, `recommendedActions`, `evidenceLimitations`, `analysisStatus`, `creditsCharged`, `disclaimer`, `createdAt`

### `usageCosts/{usageId}`
Stores token and INR cost accounting per successful scan (no scanned content).
- `usageId`, `uid`, `scanId`, `scanType`, `model`, `inputTokens`, `outputTokens`, `thinkingTokens`, `apiCostINR`, `infrastructureCostINR`, `totalCostINR`, `creditsCharged`, `isEstimated`, `pricingVersion`, `createdAt`

### `trialClaims/{uid}` & `scanRequests/{requestId}` (Backend-Only)
- Internal atomic lock collections used for one-time free trial enforcement and scan idempotency. Client reads and writes are completely denied.

### `paymentOrders/{orderId}`
Immutable checkout order snapshots (owner-only read, backend-only writes).
- `orderId`, `uid`, `baseAmount`, `bulkDiscount`, `couponDiscount`, `taxableAmount`, `gstRate`, `gstAmount`, `totalPayable`, `baseCredits`, `bonusCredits`, `totalCredits`, `couponCode`, `status`, `provider`, `providerOrderId`, `providerPaymentId`, `expiresAt`, `createdAt`, `updatedAt`

### `paymentEvents/{eventId}`, `coupons/{code}`, `couponRedemptions/{redemptionId}` (Backend-Only)
- Webhook audit log, 6-character coupon definitions, and atomic per-user redemption records. Client reads and writes are denied.
