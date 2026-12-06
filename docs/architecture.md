# AI Scam Shield — Architecture

## Overview

AI Scam Shield uses a decoupled two-tier web architecture backed by Firebase managed services:

- **Frontend (`frontend/`):** React + Vite SPA styled with Tailwind CSS, deployed on Vercel.
- **Backend (`backend/`):** Single Node.js + Express.js REST API service, deployed as one Render Web Service.
- **Database & Auth:** Firebase Authentication (Email/Password + Email Verification) and Cloud Firestore accessed via `firebase-admin` on the backend and Firebase Web SDK on the frontend. All financial/wallet/trial/usage writes happen exclusively on the backend using Firestore transactions.
- **URL & Screenshot Security Controls:** Submitted URLs are inspected strictly as strings (never fetched, visited, or redirected; `file:`, `javascript:`, `data:`, localhost, and private/metadata IP ranges are blocked). Uploaded screenshots (PNG/JPG/JPEG/WEBP, max 5 MB) are validated by MIME type and magic bytes in memory via `multer`, never persisted to disk, and analyzed via Gemini multimodal input.
- **Report Export:** PDF reports are generated on demand in memory via `pdfkit` from stored scan metadata without exposing API keys or raw sensitive inputs.
- **AI Analysis:** Google Gemini API (`@google/genai`) called exclusively from the backend. Google Gemini is the **only** external AI API integration; there are no Google Web Risk, URLhaus, PhishTank, or other external threat-intelligence API integrations.
- **Deterministic Risk Engine (`backend/src/services/riskEngine.js`):** Combines rule-based scam indicator extraction (`scamIndicators.js`) with validated structured Gemini analysis (`geminiService.js`) to compute deterministic 0–100 risk scores (`LOW`, `MEDIUM`, `HIGH`, `CRITICAL`, or `UNKNOWN`/`INCONCLUSIVE` when evidence or AI output is unavailable).

## Architectural Constraints

- Only one backend Express application (`backend/src/server.js`).
- No separate Python/FastAPI or ML microservice.
- No API keys or backend secrets exposed in the frontend bundle.
