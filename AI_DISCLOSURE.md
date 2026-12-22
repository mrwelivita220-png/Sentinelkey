# AI Disclosure

## 1. Where AI Is Used at Runtime
SentinelKey AI integrates an **optional** generative AI advisory feature inside the **AI Security Copilot** view:
- **Provider:** Google Gemini API (`@google/genai` SDK via the server-side `/api/ai-advice` Express endpoint).
- **Configured Model Alias:** `gemini-helium` (server-side only, `store: false`).
- **Role:** Translates an already-computed, anonymized risk-engine snapshot into a structured JSON summary and three priority actions. The AI **never** calculates, overrides, or invents Protection Scores — the deterministic local risk engine remains authoritative.

## 2. What Data Is Sent (and What Is Never Sent)
- **Sent (only when signed in with a verified email and clicking Copilot):**
  - Predefined safe question intent (or a custom question **only after explicit checkbox consent**).
  - Anonymized posture counters (`overallScore`, `totalAccounts`, `mfaAdoptionPercent`, `breachedCount`, `reusedCount`, `suspiciousCount`).
  - Allowlisted per-account descriptors using generic labels (`Account 1`, `Account 2`, category, criticality, status enums, boolean flags, numeric score, risk level).
- **Never intentionally sent:**
  - Real account aliases, document IDs, user IDs, email addresses, passwords, password hashes, breach-check prefixes, or recovery codes.
- **Important Limitation:** Best-effort automated pattern screening in `src/utils/aiPrivacy.ts` flags recognizable secrets before transmission, but automated filtering cannot detect every arbitrary secret or personal fact typed by a user. Users are warned prominently and may toggle **Local Advisor Only** mode at any time.

## 3. When AI Is Not Called
- **Password Analyzer:** 100% local (`zxcvbn-ts` in browser memory).
- **Password Generator:** 100% local (`crypto.getRandomValues()`).
- **Breach Check:** Direct opt-in browser request to Have I Been Pwned k-anonymity API (first 5 SHA-1 hex characters only).
- **Risk Engine & Risk Lab:** 100% deterministic TypeScript logic.
- **Demonstration Mode (`/demo`):** Strictly runs the deterministic **Local Advisor** fallback without sending requests to `/api/ai-advice`.
- **Missing API Key / Offline / Rate Limit / Auth Error:** Gracefully falls back to the deterministic Local Advisor with a clear banner.

## 4. Development Tooling Disclosure
This proof of concept was built and hardened using modern software development workflows, including AI-assisted engineering review, TypeScript static checking, and automated test scripts. All runtime security boundaries, scoring weights, password strength analysis, and entropy calculations are implemented deterministically in source code and covered by unit/integration tests under `tests/`.
