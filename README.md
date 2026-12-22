# SentinelKey AI

**Your Digital Identity. Intelligently Protected.**

SentinelKey AI is a privacy-first cybersecurity proof of concept that helps individuals evaluate password resilience, screen passwords against known breach records using k-anonymity, track non-sensitive account protection metadata, simulate risk changes, and receive prioritized security recommendations.

## Team Aurora Contact

- **Lead / Contact:** Damsara Welivita
- **Phone:** `0766058651`

---

## Key Features

- **Public Landing Page (`/`) & Isolated Judge Demo (`/demo`)** — Explore the full dashboard immediately with synthetic in-memory data (no registration required, zero Firestore writes, Local Advisor Copilot only).
- **User Authentication & Verification (`/login`, `/register`, `/forgot-password`, `/verify-email`)** — Powered by Firebase Authentication (Email/Password and Google Sign-In) with email verification gating for the private workspace.
- **Smart Password Analyzer** — Local in-browser strength estimation powered by **`zxcvbn-ts`** (`@zxcvbn-ts/core`, `language-common`, `language-en`) with 5 strength tiers (`Very Weak`, `Weak`, `Fair`, `Strong`, `Very Strong`), pattern breakdown, and honest guessing-difficulty estimates.
- **Optional Breach Corpus Check** — Opt-in Have I Been Pwned k-anonymity range lookup (hashes locally with Web Crypto SHA-1, sends only the first 5 hex characters, supports cancellation, never marks errors as safe, and optionally links non-sensitive status labels to accounts).
- **Cryptographically Secure Generator** — Generates random passwords and distinct-word passphrases using `crypto.getRandomValues()` with unbiased rejection sampling, displaying exact combinatorial entropy alongside `zxcvbn-ts` evaluation.
- **Account Security Manager** — Tracks non-sensitive account metadata (`MAX_ACCOUNTS = 100`, paginated at `20` rows per page) scored by a transparent deterministic risk engine without double-counting breaches.
- **Interactive Risk Lab & Education Center** — Safe sandbox to toggle MFA, password reuse, and recovery settings, plus concise guidance aligned with NIST SP 800-63B and OWASP.
- **AI Security Copilot** — Verified backend proxy (`/api/ai-advice`) enforcing Firebase ID token verification, email verification, dual IP+UID rate limiting, strict CORS, payload allowlisting, explicit consent for custom questions, best-effort secret redaction, and an honest Local Advisor fallback.

---

## Prerequisites

- **Node.js** `20+` (verified on `v22.24.0`)
- Package manager matching the repository lockfile: **Bun** (`bun install`) or **npm** (`npm install`). Do not mix lockfiles unnecessarily.

---

## Quick Start (Development)

1. Copy `.env.example` to `.env` and fill in optional values (never commit `.env`):
   ```bash
   cp .env.example .env
   ```
   On Windows PowerShell:
   ```powershell
   Copy-Item .env.example .env
   ```
2. Install dependencies:
   ```bash
   npm install
   # or, if using Bun lockfile:
   bun install
   ```
3. Run the development server (serves React + Express API on port `3000`):
   ```bash
   npm run dev
   ```
4. Open `http://localhost:3000`.
   - Click **Try Interactive Demo** to evaluate SentinelKey AI immediately at `/demo` without creating an account.

---

## Firebase Setup (Required for Live Auth & Cloud Sync)

The client configuration lives in `firebase-applet-config.json` (public client identifiers only, never admin private keys). To enable Email/Password sign-up and sign-in in your own Firebase project:

1. Open the **Firebase Console** for your project.
2. Go to **Authentication → Sign-in method**.
3. Enable **Email/Password** (and **Google** if desired).
4. Review `firestore.rules` before deploying broadly, and confirm owner-only access matches your needs.

If Firebase Authentication is not enabled or configured in a local clone, judges and reviewers can still use the full synthetic **`/demo`** mode.

---

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start development server (`tsx server.ts`) with Vite middleware on port 3000 |
| `npm run build` | Build frontend (`dist/`) and compile backend (`dist-server/server.js`) |
| `npm run build:client` | Build Vite production bundle into `dist/` |
| `npm run build:server` | Bundle TypeScript Express backend into `dist-server/server.js` via `esbuild` |
| `npm run start` | Run compiled production server (`node dist-server/server.js`) |
| `npm run typecheck` | Run TypeScript typechecking (`tsc --noEmit`) |
| `npm run lint` | Alias for TypeScript check / project lint command |
| `npm run test` | Execute automated unit and server security tests (`tsx --test tests/*.test.ts`) |
| `npm run clean` | Remove build outputs (`dist/`, `dist-server/`) |

---

## Environment Variables (`.env.example`)

| Variable | Required | Purpose |
| --- | --- | --- |
| `GEMINI_API_KEY` | Optional | Server-only Gemini API key for live AI Copilot responses. Falls back to Local Advisor when absent. |
| `APP_URL` | Optional | Deployed origin allowed by backend CORS policy. |
| `ALLOWED_ORIGINS` | Optional | Comma-separated additional origins allowed by CORS. |
| `FIREBASE_PROJECT_ID` | Optional | Overrides `projectId` from `firebase-applet-config.json` for ID token verification. |
| `PORT` | Optional | Server port (defaults to `3000`). |

---

## Windows Packaging

A PowerShell packaging script (`package.ps1`) is provided to build a clean submission ZIP excluding `.git`, `node_modules`, `.env*`, credentials, and temporary files:

```powershell
powershell -ExecutionPolicy Bypass -File .\package.ps1
```

Note: In Linux-only build environments, `package.ps1` is provided for Windows users and should be executed locally on Windows to verify the generated archive.

---

## Documentation Index

- `PROJECT_DOCUMENTATION.md` — Problem statement, features, scoring model, and limitations
- `SECURITY.md` — Threat model, security controls, Starter Tier constraints, and honest boundaries
- `AI_DISCLOSURE.md` — Transparent disclosure of AI usage and privacy boundaries
- `docs/ARCHITECTURE.md` — System and data-flow architecture
- `docs/TEST_PLAN.md` — Automated vs. manual verification matrix
- `docs/DEMO_SCRIPT.md` — 3–5 minute judge demonstration script
- `docs/REFERENCES.md` — Standards and libraries referenced
