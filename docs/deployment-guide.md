# AI Scam Shield — Deployment Guide

## Target Platforms

- **Frontend:** Vercel (Root Directory: `frontend`, Build Command: `npm run build`, Output Directory: `dist`)
- **Backend:** Render Web Service (Root Directory: `backend`, Build Command: `npm install`, Start Command: `npm start`)
- **Database & Auth:** Firebase Authentication + Cloud Firestore

## Production Checklist (Pre-Deployment)

1. Configure required backend environment variables in Render (`PORT`, `NODE_ENV`, `FRONTEND_URL`, `GEMINI_API_KEY`, `GEMINI_MODEL`, `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`, `USD_TO_INR_RATE`, `GST_RATE`, and **only `FAMPAY_API_KEY`** to enable FamGateway UPI checkout). Google Gemini is the only external AI integration; no Web Risk, URLhaus, or PhishTank keys are required.
2. Set `FRONTEND_URL` on the backend to the exact Vercel production origin for strict CORS.
3. Set `VITE_API_BASE_URL` on the frontend to the Render backend `/api` URL (never put `GEMINI_API_KEY` or `FAMPAY_API_KEY` in any `VITE_` variable). `frontend/vercel.json` is configured for SPA routing.
4. Verify `GET /api/health` and `GET /api/health/ai` return `200 OK` (`GEMINI_MODEL` defaults to `gemini-3.8-flash`; use a model available to your Gemini API account).
5. Deploy `firestore.rules` and `firestore.indexes.json` to Firebase.
6. Configure FamGateway webhook URL to `https://<your-render-domain>/api/payments/webhook/fampay` (FamGateway signs `X-FamGateway-Signature` using `FAMPAY_API_KEY`, so no separate webhook secret is required).
