# Test Plan & Verification Status

## 1. Automated Test Suite (`npm run test`)
Run using Node's built-in test runner via `tsx --test tests/*.test.ts`.

| Test File | Scope | Covers |
| --- | --- | --- |
| `tests/passwordAnalyzer.test.ts` | `zxcvbn-ts` estimator | Empty input, weak/common passwords, substitution + year patterns, strong passphrases, Unicode/whitespace flags, honest non-"unbreakable" copy |
| `tests/passwordGenerator.test.ts` | CSPRNG & entropy | Deduplicated word list size, `secureRandomInt` bounds/errors, exact without-replacement passphrase entropy math, random password pool entropy, distinct word sampling |
| `tests/riskEngine.test.ts` | Risk scoring | Hardened baseline (`0/100`), no breach double-counting, `Unchecked` (+3) & `Check unavailable` (+4), posture cap when breached account exists |
| `tests/aiPrivacy.test.ts` | AI privacy boundary | Preset intent detection, best-effort regex redaction (email, JWT, hash, password literal), strict field allowlist stripping aliases/IDs, default `customQuestionConsent: false` |
| `tests/breachChecker.test.ts` | HIBP k-anonymity | Known SHA-1 test vector, 5-char prefix-only URL check, valid hit/miss parsing, non-false-safe behavior on HTTP 503, malformed body, and `AbortSignal` cancel |
| `tests/serverAuth.test.ts` | Express backend | `/api/health` headers/fields (no secret leak), HTTP `401` on missing/invalid Bearer token, HTTP `403` CORS rejection, HTTP `413` oversized payload, consent & secret validation, sliding-window rate limit, AI JSON schema validation |

## 2. Static & Build Checks
- `npm run typecheck` / `lint_applet` — TypeScript strict validation (`tsc --noEmit`).
- `npm run build` / `compile_applet` — Produces both `dist/` (Vite SPA) and `dist-server/server.js` (compiled Express backend).
- `bun audit` — Dependency vulnerability scan across installed packages.
- Static code grep — Verify no `Math.random`, `dangerouslySetInnerHTML`, `innerHTML`, `eval(`, or `GEMINI_API_KEY` inside `src/`.

## 3. Manual / Environment-Dependent Verification (Not Executed in Offline CI)
These items require live credentials, interactive user browsers, external network access, or Windows PowerShell and **must not** be reported as automatically verified:

| Scenario | Reason Manual | Expected Result |
| --- | --- | --- |
| Live Firebase Auth signup, email verification, sign-in, password reset | Requires interactive user email inbox & Firebase Console Email/Password enabled | Verified users reach `/app`; unverified users stay on `/verify-email` |
| Live Firestore multi-user isolation & >40-doc paginated deletion | Requires two authenticated test accounts in live Firebase | User A cannot read User B's docs; deleting >40 accounts removes all subcollection pages before deleting `users/{uid}` |
| Live Gemini AI response via `/api/ai-advice` | Requires active `GEMINI_API_KEY` and valid verified Firebase ID token | Returns structured `source: "gemini"` JSON with 3 priority actions |
| Live HIBP API call from browser | Depends on external `api.pwnedpasswords.com` availability | Returns hit/miss count or honest `Check unavailable` on offline/blocked network |
| `package.ps1` execution | Linux build container lacks Windows PowerShell | Creates clean submission ZIP excluding `.git`, `node_modules`, and `.env*` on Windows |
| Interactive visual walkthrough of `/demo` & `/app` | Manual browser QA | `/demo` banner visible, pagination works at 20 rows/page, analyzer links status to account, Copilot stays Local Advisor Only |
