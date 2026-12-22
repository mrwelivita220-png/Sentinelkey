# Architecture Overview

## High-Level System Diagram

```
+----------------------------------------------------------------------+
| Browser Client (React 19 + TypeScript + Vite + Tailwind v4)          |
|                                                                      |
|  Public Landing (/)   Auth (/login, /register, /forgot, /verify)     |
|  Judge Demo (/demo)   Protected Workspace (/app/*)                   |
|                                                                      |
|  [zxcvbn-ts Analyzer]    [CSPRNG Generator]    [Risk Engine]         |
|  [HIBP k-Anonymity]      [Local Advisor]       [aiPrivacy Sanitizer] |
+------------+---------------------+------------------------+----------+
             | (5-char SHA-1       | (Firebase Auth &       | (Bearer ID Token
             |  prefix only,       |  Firestore SDK,        |  + allowlisted
             |  opt-in only)       |  owner-only rules)     |  anonymized JSON)
             v                     v                        v
  api.pwnedpasswords.com   Firebase Auth & Firestore   Express Server (server.ts)
                           (glass-premise-xc43l)       - verifyIdToken(token)
                                                       - email_verified check
                                                       - Dual IP + UID rate limit
                                                       - Strict CORS & 16 KB cap
                                                       - Consent & secret check
                                                               |
                                                               v
                                                      Google Gemini API
                                                      (@google/genai, store:false)
```

## Module Boundaries

| Layer | Key Files | Responsibility |
| --- | --- | --- |
| Routing & Shell | `src/utils/router.ts`, `src/App.tsx`, `src/components/Sidebar.tsx` | History API routing, auth/email-verification gate, isolated `/demo` in-memory workspace |
| Local Security Engines | `src/utils/passwordAnalyzer.ts`, `src/utils/passwordGenerator.ts`, `src/utils/riskEngine.ts`, `src/utils/breachChecker.ts`, `src/utils/localAdvisor.ts` | Client-only strength analysis, CSPRNG generation, exact entropy math, risk scoring, k-anonymity lookup, deterministic fallback advice |
| Privacy Boundary | `src/utils/aiPrivacy.ts`, `src/utils/constants.ts` | Shared constants (`MAX_ACCOUNTS = 100`, `ACCOUNTS_PAGE_SIZE = 20`), allowlist builder, preset intents, best-effort secret detection |
| Cloud Persistence | `src/firebase.ts`, `firestore.rules`, `firebase-blueprint.json` | Owner-scoped CRUD, chunked batch import, paginated complete account deletion |
| Backend API | `server.ts` (compiled to `dist-server/server.js`) | Health endpoint, verified Gemini AI proxy, CORS, rate limiting, security headers |
| Verification | `tests/*.test.ts` | Node built-in test runner executed via `tsx --test` |

## Data Flows

1. **Password Evaluation:** User input stays solely in React component state -> `zxcvbn-ts` computes score/matches -> discarded when cleared or navigating away.
2. **Optional Breach Check:** Opt-in checkbox -> Web Crypto SHA-1 -> `GET /range/{prefix5}` -> local suffix compare -> user may optionally link only `{ breachStatus, breachCheckedAt }` to an account entry.
3. **Demo Mode (`/demo`):** Uses synthetic `DEMO_SCENARIOS` held exclusively in React state -> zero Firestore or `localStorage` reads/writes -> Copilot locked to `Local Advisor` mode.
4. **AI Security Copilot (Signed-In):** Client strips aliases/IDs via `buildSanitizedCopilotPayload` -> attaches Firebase ID token -> `server.ts` verifies token, email verification, rate limits, consent, and sensitive patterns -> calls Gemini with `store: false` -> validates JSON response schema before returning.
