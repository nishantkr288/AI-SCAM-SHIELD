# AI Scam Shield

**Detect. Explain. Prevent Digital Scams.**

AI Scam Shield is a full-stack AI-powered cybersecurity web application that identifies digital scams across suspicious messages, emails, website URLs, and screenshots, explains detected risk indicators in plain language, and provides actionable safety guidance.

## Key Features

- **Multi-Channel Scam Scanners:** Message Scanner (`/scan/message`), Email Threat Analyzer (`/scan/email`), Website URL Scanner (`/scan/url` with SSRF protection—never fetches untrusted URLs), and Screenshot Scanner (`/scan/screenshot` with MIME & magic-byte validation).
- **AI Safety Assistant (`/assistant`):** Multi-turn cybersecurity guidance in English, Hindi, and Hinglish, with continuous voice input, screenshot attachment support (up to 5 MB), and persistent saved conversation history.
- **Explainable Risk Engine & PDF Reports:** Deterministic rules + structured Google Gemini analysis producing 0–100 risk scores (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`, or `UNKNOWN`), indicator breakdowns, actionable recommendations, and downloadable PDF scan reports.
- **Mandatory Email Verification & Free Trial:** Full-screen verification gate (`/verify-email`) with backend `EMAIL_VERIFICATION_REQUIRED` enforcement and atomic one-time 10-credit trial reward after verification.
- **Credit Wallet, Ledger & UPI Checkout:** Auditable Firestore credit ledger with server-side filters, search, date range, pagination, custom (₹10+) & predefined credit packs, bulk discounts, 6-character coupons, FamGateway UPI checkout, webhook verification, and downloadable payment receipts.

## Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS v4, React Router DOM, Framer Motion, Three.js / React Three Fiber, Lucide React, Recharts, Axios, Firebase Web SDK
- **Backend:** Node.js, Express.js, `@google/genai`, `firebase-admin`, Helmet, Express Rate Limit, Zod, Multer, PDFKit
- **Database & Auth:** Firebase Authentication & Cloud Firestore
- **Deployment Targets:** Vercel (Frontend), Render Web Service (Single Backend), Firebase (Auth + Firestore)

## Folder Structure

```text
ai-scam-shield/
├── frontend/               # React + Vite frontend
├── backend/                # Single Express.js REST API
├── docs/                   # Architecture, API, DB, and deployment docs
├── firestore.rules         # Cloud Firestore security rules
├── firestore.indexes.json  # Cloud Firestore composite indexes
├── README.md
└── .gitignore
```

## Prerequisites

- Node.js v20+ (tested on v22.12.0)
- npm 10+
- Git

## Environment Configuration

1. Copy `backend/.env.example` to `backend/.env` and configure:
   - `GEMINI_API_KEY`, `GEMINI_MODEL`
   - `FIREBASE_PROJECT_ID`, `FIREBASE_CLIENT_EMAIL`, `FIREBASE_PRIVATE_KEY`
   - `FAMPAY_API_KEY`, `FAMPAY_API_BASE_URL`, `FAMPAY_MERCHANT_NAME`
   - `FRONTEND_URL`, `USD_TO_INR_RATE`, `GST_RATE`
2. Copy `frontend/.env.example` to `frontend/.env` and configure `VITE_API_BASE_URL` and Firebase Web SDK keys.

> Never commit `.env` or `.env.local` files to version control.

## Local Development Setup

### Backend

```bash
cd backend
npm install
npm test
npm start
```

The backend runs on `http://localhost:5000` by default and exposes `GET /api/health` and `GET /api/health/ai`.

### Frontend

```bash
cd frontend
npm install
npm run build
npm run dev
```

The frontend runs on `http://localhost:5173` by default.

## External AI Integration

AI Scam Shield uses **only the Google Gemini API** (via the official `@google/genai` SDK on the backend) for AI-powered scam analysis. There are no Google Web Risk, URLhaus, PhishTank, or other external threat-intelligence API integrations.

## Problem Statement

Digital scams arrive through messages, emails, suspicious websites, and screenshots. People often lack a fast way to evaluate warning signs and understand what to do next. AI Scam Shield provides explainable risk analysis and practical safety recommendations across these channels.

## Project Architecture

The project has a React/Vite single-page frontend and a single Express REST API backend. Firebase Authentication handles user identity, and Cloud Firestore stores account, wallet, ledger, scan metadata, and payment records. Backend-only integrations (Gemini, Firebase Admin, and the optional FamGateway payment API) keep their credentials out of the browser bundle. See [docs/architecture.md](docs/architecture.md) for details.

Key source areas include `backend/src/{config,controllers,middleware,routes,services,utils,validators}`, `backend/tests`, `frontend/src/{components,context,hooks,layouts,pages,services,tests,translations,utils}`, and `docs/`. Firestore rules and indexes are maintained in the repository root.

## Testing and Quality Checks

Run commands from the relevant project directory:

```bash
# Backend tests
cd backend
npm test

# Frontend tests, lint, and production build
cd ../frontend
npm test
npm run lint
npm run build
```

## Deployment

### Backend on Render

Create a Render Web Service from this repository with **Root Directory** `backend`, **Build Command** `npm install`, and **Start Command** `npm start`. Configure the backend variables listed in `backend/.env.example` in the Render dashboard. Set `NODE_ENV=production` and set `FRONTEND_URL` to the exact production frontend origin (comma-separated origins are supported). Provide Gemini and Firebase Admin credentials only in Render's environment settings. FamGateway is optional and requires `FAMPAY_API_KEY`.

### Frontend on Vercel

Import this repository into Vercel and set **Root Directory** to `frontend`; use **Build Command** `npm run build` and **Output Directory** `dist`. Configure `VITE_API_BASE_URL` as the deployed backend API base URL ending in `/api`, and provide the Firebase Web SDK configuration variables from `frontend/.env.example`. The Vercel rewrite in `frontend/vercel.json` supports client-side routes. Vite variables are included in browser code and must never contain backend secrets.

Deploy `firestore.rules` and `firestore.indexes.json` to Firebase as described in [docs/deployment-guide.md](docs/deployment-guide.md). These are deployment instructions, not confirmation that the application has been deployed.

## Security Notes

- Never commit `.env` files, API keys, Firebase service-account credentials, payment credentials, tokens, private keys, or certificates. Keep secrets in the hosting provider's secret/environment-variable settings.
- The repository ignores environment files (except `.env.example` templates), generated build output, dependencies, logs, and common private credential/certificate files. Review `git status` and staged changes before every commit.
- Frontend `VITE_*` values are public configuration and must not contain secrets. Gemini, Firebase Admin, and payment provider credentials belong only in the backend environment.
- Local `.env` files are intentionally not part of this source publication.
