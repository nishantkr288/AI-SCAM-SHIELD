# AI Scam Shield — API Documentation

All API endpoints return consistent JSON responses.

## Health Endpoints

### `GET /api/health`

Verifies that the backend Express server is running.

**Response (`200 OK`):**

```json
{
  "success": true,
  "message": "AI Scam Shield API is running.",
  "status": "healthy",
  "timestamp": "2026-12-06T08:30:00.000Z"
}
```

### `GET /api/health/ai`

Checks whether Google Gemini API credentials are configured on the backend without exposing any secret values.

**Response (`200 OK` when configured, `503 Service Unavailable` when missing):**

```json
{
  "success": true,
  "provider": "google-gemini",
  "status": "ready",
  "configured": true,
  "model": "gemini-2.5-flash",
  "message": "Google Gemini AI integration is configured.",
  "timestamp": "2026-12-06T09:00:00.000Z"
}
```

## Analysis Endpoints (Phase 3)

> Note: Google Gemini (`@google/genai`) is the only external AI integration. No Web Risk, URLhaus, or PhishTank integrations are used.

### `POST /api/analyze/message`

Analyzes a suspicious SMS, WhatsApp, or chat message using deterministic scam indicators and Google Gemini contextual analysis.

**Request Body:**

```json
{
  "content": "Urgent: Your bank account is suspended. Share your OTP immediately."
}
```

- `content`: Required string, 10–5000 characters.

**Response (`200 OK`):**

```json
{
  "success": true,
  "data": {
    "analysisStatus": "COMPLETE",
    "contentType": "message",
    "riskScore": 82,
    "riskLevel": "CRITICAL",
    "summary": "Potential OTP scam requesting urgent account verification.",
    "detectedScamType": "OTP Scam",
    "indicators": [],
    "suspiciousPhrases": [],
    "explanation": "...",
    "recommendedActions": [],
    "confidence": "HIGH",
    "evidenceLimitations": "...",
    "model": "gemini-2.5-flash",
    "disclaimer": "..."
  },
  "timestamp": "2026-12-06T09:00:00.000Z"
}
```

- Returns `400 Bad Request` (`VALIDATION_ERROR`) for empty, too-short, or oversized input.
- Returns `503 Service Unavailable` (`GEMINI_NOT_CONFIGURED`) if `GEMINI_API_KEY` is not set.
- Returns `200 OK` with `analysisStatus: "INCONCLUSIVE"` and `riskLevel: "UNKNOWN"` if Gemini times out or returns an invalid response.

### `POST /api/analyze/email`

Analyzes a suspicious email using subject, sender address, and body content.

**Request Body:**

```json
{
  "subject": "Urgent: Account Suspended",
  "sender": "alerts@example.com",
  "body": "Please verify your account immediately."
}
```

- `subject`: Optional string, max 300 characters.
- `sender`: Optional valid email address, max 254 characters.
- `body`: Required string, 10–10000 characters.

## Pricing, Wallet, Dashboard & Payment Endpoints (Phase 4)

### `GET /api/pricing`
Returns public one-time credit packs (`Starter`: 100, `Popular`: 250, `Pro`: 500), configurable GST rate (`0.18`), free trial credits (`10`), and tool-wise estimated credit usage.

### `POST /api/wallet/bootstrap` (Protected, Verified Email Required)
Atomically initializes user/wallet documents and awards the one-time 10-credit `FREE_TRIAL` reward if not previously claimed.

### `GET /api/wallet` (Protected)
Returns the authenticated user's wallet balance, trial status, and recent `creditTransactions`.

### `GET /api/dashboard` (Protected)
Returns user profile, wallet summary, recent `scanHistory`, `riskOverview` counts, and recent transactions.

### `GET /api/payments/status`
Reports FamPay UPI gateway configuration status (`configured`, `supportedMethods`, `supportsQrGeneration`, `supportsWebhook`).

### `POST /api/payments/quote` & `POST /api/payments/orders` (Protected, Verified Email Required)
Calculates server-side checkout quotes or creates an immutable `paymentOrders/{orderId}` snapshot for a predefined pack (`packId`) or custom credit amount (`customCredits`), applying bulk offers, optional 6-character `couponCode`, 10% gross margin viability checks, and 18% GST.

### `GET /api/payments/orders/:orderId` & `POST /api/payments/orders/:orderId/initiate` (Protected)
Fetches the user's checkout order or initiates FamPay UPI QR/intent payment (returns `503 PAYMENT_GATEWAY_NOT_CONFIGURED` when FamPay credentials are not set).

### `POST /api/payments/orders/:orderId/refresh` (Protected)
Queries FamPay order status and atomically credits the wallet if `PAID`.

### `POST /api/payments/webhook/fampay`
Verifies `X-FamGateway-Signature` / `X-Signature` HMAC-SHA256 signature, enforces idempotency via `paymentEvents`, and fulfills verified `PAID` orders atomically.

## Phase 5 Endpoints (Advanced Scanners, Assistant & Reports)

### `POST /api/analyze/url` (Protected, Verified Email Required)
Performs string-only structural URL inspection (no network fetch/redirects; blocks `file:`, `javascript:`, `data:`, localhost, and private/metadata IP ranges) combined with Gemini contextual analysis.

### `POST /api/analyze/screenshot` (Protected, Verified Email Required)
Accepts `multipart/form-data` field `screenshot` (PNG, JPG, JPEG, WEBP; max 5 MB). Validates MIME type and file magic bytes in memory without storing images, then runs multimodal Gemini analysis.

### `POST /api/assistant/chat` (Protected, Verified Email Required)
Provides digital safety guidance via Gemini with prompt-injection defenses and per-response credit charging/refunding.

### `GET /api/scans/history` (Protected)
Returns paginated, filterable (`scanType`, `riskLevel`) scan history owned by the authenticated user.

### `GET /api/scans/:scanId` & `GET /api/scans/:scanId/pdf` (Protected)
Returns the detailed scan report JSON or a downloadable branded PDF report (`application/pdf`) for scans owned by the authenticated user.
