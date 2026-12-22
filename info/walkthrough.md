# Walkthrough — SentinelKey AI Security Hardening & Production Readiness

# Security Summary

Key hardening and reliability changes implemented across the existing SentinelKey AI codebase without replacing its brand identity, visual palette, or working modules:

1. **Authenticated & Hardened AI Proxy (`server.ts`, removed legacy `server.js`)**
   - Consolidated to a single authoritative TypeScript Express entry point compiled to `dist-server/server.js`.
   - Enforced `Authorization: Bearer <Firebase ID token>` via `firebase-admin` `verifyIdToken(token)` (returns `401` on missing/invalid/expired tokens, `403` when `email_verified !== true`). Note: `verifyIdToken(token)` requires only `projectId` and no IAM role on the Starter Tier project.
   - Added dual sliding-window rate limiting (`24/min` per IP and `12/min` per verified UID), strict CORS allowlisting (no wildcard `*`), `16 KB` body limit (`413`), security response headers, `store: false`, and controlled JSON error responses.
2. **AI Privacy & Consent Controls (`src/utils/aiPrivacy.ts`, `CopilotView.tsx`, `LegalModal.tsx`)**
   - Explicit allowlist strips aliases, IDs, emails, passwords, and hashes before transmission.
   - Added prominent privacy disclosure, explicit checkbox consent for custom free-text questions (enforced on both client and server with `CONSENT_REQUIRED`), best-effort regex secret/token/hash detection & warning, and a **Local Advisor Only** toggle.
3. **Complete Paginated Firestore Deletion (`src/firebase.ts`, `SettingsView.tsx`)**
   - Fixed the previous `limit(40)` deletion cap with `deleteSubcollectionCompletely()` looping in batches of `200` documents across `accounts` and `activity` subcollections, followed by a final verification read before deleting `users/{uid}` and calling `deleteUser(user)`.
4. **Password Strength & Entropy Accuracy (`src/utils/passwordAnalyzer.ts`, `src/utils/passwordGenerator.ts`)**
   - Replaced the custom estimator with **`zxcvbn-ts`** across five strength tiers (`Very Weak`, `Weak`, `Fair`, `Strong`, `Very Strong`).
   - Updated passphrase entropy to exact ordered without-replacement math using a deduplicated word list (`WORD_LIST_SIZE`), CSPRNG `crypto.getRandomValues()` rejection sampling, and dual display alongside `zxcvbn-ts`.
5. **Breach Status Integration & Consistent Pagination (`src/utils/breachChecker.ts`, `src/utils/riskEngine.ts`, `AccountsView.tsx`, `firestore.rules`)**
   - Added `AbortSignal` cancellation, strict 35-hex-char suffix parsing, and explicit non-false-safe failure handling.
   - Allowed optional linking of non-sensitive status labels (`Unchecked`, `No match found`, `Compromised`, `Check unavailable`) without double-counting breached entries.
   - Updated `firestore.rules` (deployed) and aligned `MAX_ACCOUNTS = 100` with `ACCOUNTS_PAGE_SIZE = 20` pagination.
6. **Isolated Judge Demo Mode (`/demo`)**
   - Accessible directly from `/` and `/login` with zero sign-up, purely in-memory synthetic state, zero Firestore or `localStorage` writes, and Copilot restricted strictly to Local Advisor mode.

## PoC Verification

See `docs/TEST_PLAN.md` for the full matrix separating automated checks (unit, server security, static grep, dependency audit, and full client+server build) from manual environment-dependent checks (live Firebase multi-user flows, live Gemini API, live HIBP network call, and Windows execution of `package.ps1`).
