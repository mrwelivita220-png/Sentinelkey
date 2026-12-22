# Security Policy & Architecture Summary

## 1. Core Security Principles
- **Local-First Password Handling:** Analyzed and generated passwords live strictly in browser memory and are never written to `localStorage`, Firestore, server logs, or AI prompts.
- **Zero Custom Password Tables:** User authentication relies exclusively on Firebase Authentication.
- **Server-Side Secret Isolation:** `GEMINI_API_KEY` is read exclusively by `server.ts` on the backend and is never bundled into `src/` or returned by `/api/health`.
- **Strict Separation of Demo and Live State:** `/demo` runs purely in memory with synthetic data, never writes to Firestore or `localStorage`, and never calls `/api/ai-advice`.

## 2. Implemented Controls

### Backend API Hardening (`server.ts`)
- **Single Authoritative Entry Point:** Duplicate legacy `server.js` was removed; production builds compile `server.ts` to `dist-server/server.js`.
- **Authentication Gate:** `POST /api/ai-advice` requires `Authorization: Bearer <Firebase ID token>`, verified server-side using `firebase-admin` `verifyIdToken(token)`. Missing/invalid/expired tokens return `401`. Accounts without `email_verified === true` return `403`.
- **Dual Rate Limiting:** Sliding-window limits applied per IP (`24/min`) and per verified UID (`12/min`), returning `429` with `Retry-After`.
- **Strict CORS Policy:** Allows same-origin requests, configured `APP_URL`/`ALLOWED_ORIGINS`, and localhost only in development. Unauthorized cross-origin requests receive `403` without wildcard `*` headers.
- **Input & Payload Bounds:** `16 KB` JSON body cap (`413`), allowlisted enum clamping, server-enforced generic labels (`Account 1..N`), explicit custom-question consent enforcement (`CONSENT_REQUIRED`), and best-effort secret pattern rejection.
- **Controlled Error Handling:** No stack traces or raw upstream SDK errors are exposed to clients. Security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy`, HSTS in production) are set on every response.
- **Data Minimization:** Calls `@google/genai` with `store: false` and a `20s` timeout.

### Firestore Security Rules (`firestore.rules`)
- Owner-only access (`request.auth.uid == uid`) with email verification enforced on user-scoped data.
- Strict schema validation matching `firebase-blueprint.json`, including optional `breachStatus` enum and `breachCheckedAt` ISO string length cap.
- Unexpected/extra fields are rejected (`hasOnly(...)` checks).

### Complete Data Deletion (`src/firebase.ts`)
- Replaces the previous 40-document deletion cap with `deleteSubcollectionCompletely()`, looping in batches of `200` documents across `accounts` and `activity` subcollections until empty.
- Executes a final emptiness verification read before deleting `users/{uid}` and calling `deleteUser(user)`.
- If interrupted by network failure or `auth/requires-recent-login`, the UI explicitly instructs the user to sign in again and retry safely.

### Client Cryptography & Analysis
- **Strength Analysis:** Uses `zxcvbn-ts` (`@zxcvbn-ts/core` + `language-common` + `language-en`) instead of a naive character-rule meter.
- **Password/Passphrase Generation:** Uses `crypto.getRandomValues()` with unbiased rejection sampling (`secureRandomInt`) and Fisher-Yates shuffling. Passphrase entropy implements exact ordered without-replacement math (`Σ log₂(N−i) + (addNumber ? log₂(90) + log₂(k) : 0)`).
- **HIBP k-Anonymity:** Uses Web Crypto SHA-1 solely as required by the Have I Been Pwned range API, transmits only the 5-hex-char prefix, validates 35-hex-char suffixes and numeric counts strictly, supports `AbortSignal` cancellation, and never reports failures as safe.

## 3. Known Infrastructure Constraints (Starter Tier)
This project currently runs on a Google-hosted Starter Tier Firebase project (`glass-premise-xc43l`) without user-managed IAM service accounts:
- `verifyIdToken(token)` verifies cryptographic signature, issuer, audience, and expiry with **no IAM role required**.
- `verifyIdToken(token, true)` (server-side refresh-token revocation check) and Admin SDK recursive Firestore deletion **require IAM credentials**, so they are intentionally not enabled here.
- **Upgrade Path:** When deploying to a self-managed GCP/Firebase project with service-account IAM permissions, enable `checkRevoked = true` in `requireFirebaseAuth` and migrate account deletion to a server-side Cloud Function / Admin SDK endpoint for atomic backend teardown.

## 4. Reporting Security Issues
For proof-of-concept inquiries or security reports, contact **Team Aurora — Damsara Welivita (`0766058651`)**. Do not send real user passwords or secrets.
