# SentinelKey AI — Smart Password & Account Security Assistant

SentinelKey AI is a privacy-first cybersecurity assistant that evaluates password resilience, account protection posture, and credential exposure signals—then turns technical findings into clear, prioritized actions. It replaces single-score password meters with a transparent account risk engine, opt-in breach checking, interactive simulations, and an AI Security Copilot backed by a safe local fallback.

---

### User Review & Critical Decisions

> [!IMPORTANT]
> Your Phase 1 preferences override the original prompt's standalone-HTML, `zxcvbn-ts`, and multi-document packaging defaults. All core cybersecurity modules and interactive features remain fully intact.

- **Confirmed — React + Express Workspace**: Build directly inside this React, Vite, TypeScript, and Express workspace with server-side Gemini proxying rather than a standalone single HTML file.
- **Confirmed — Zero-Dependency Password Analyzer**: Implement a custom local pattern, dictionary, keyboard-walk, sequence, repetition, and date analyzer without adding third-party password libraries.
- **Confirmed — Web App + Concise README**: Ship the complete interactive application and a concise `README.md` covering setup, architecture, privacy safeguards, and usage (omitting the extended documentation bundle and `package.ps1`).
- **Open Choice — Team Details in README**: Because no specific team details were provided, the `README.md` will include clean editable placeholders (Team Name, Members, Institution, Competition Theme) that you can update before submission.

---

### 1. Overview & Core Concept

- **What It Does**: Combines nine cohesive modules—Security Overview Dashboard, Smart Password Analyzer, Opt-In Breached Password Check (HIBP k-anonymity), Secure Password & Passphrase Generator, Account Security Manager, Deterministic Risk Engine, AI Security Copilot, Interactive Cybersecurity Risk Lab, and Security Education Center—plus a Settings & Data Privacy workspace.
- **Target Audience**: Everyday internet users, students, and hackathon judges evaluating practical, explainable, privacy-preserving cybersecurity engineering.
- **Key Value**: Clearly communicates that assessments rely on user-entered settings (never direct third-party account access), never persists or transmits raw passwords, and pairs every score with plain-language reasoning and concrete next steps.

---

### 2. User Experience & Visual Design

- **Key User Flows**:
  1. **First Launch (Overview)**: Lands directly on a populated, clearly labeled synthetic demonstration posture (Student, Personal, or Credential Exposure scenarios) showing the circular Protection Score (0–100), risk breakdown chart, account comparison bars, MFA adoption, activity log, and prioritized action cards. Users can switch scenarios, reset demo data, or clear everything at any time.
  2. **Check & Generate Credentials**: Type into the Smart Password Analyzer for instant client-side evaluation (length, dictionary/common words, keyboard walks, repeats, sequences, dates, substitutions, Unicode/whitespace support) and NIST/OWASP-aligned guidance. Optionally trigger the explicit k-anonymity HIBP check, or jump to the `crypto.getRandomValues()` password/passphrase generator with one-click copy and immediate strength scoring.
  3. **Manage Accounts & Watch Scores Update**: Add, edit, sort, filter, and delete non-sensitive account metadata (service alias, category, criticality, uniqueness, MFA status/method, recovery, unknown-device, suspicious activity, and active-session reviews). Every edit dynamically recalculates account risk scores and the global Protection Score.
  4. **Simulate & Learn**: Use the Risk Lab to toggle hypothetical weaknesses (password reuse, disabled MFA, breached credential, suspicious login, unknown devices, recovery hardening) and see before/after score deltas live. Explore the 10-topic Security Education Center for concise, beginner-friendly guides.
  5. **Ask the AI Security Copilot**: Pick suggested prompts or type custom questions. Inspect the exact sanitized payload preview before sending (zero raw passwords, hashes, emails, or secrets). Structured JSON advice renders with summary, main risks, top three priority actions, explanations, and references—or seamlessly labels itself as **Local Advisor** mode when live AI is unavailable.

- **Visual Identity & Theme**:
  - *Aesthetic Direction*: Calm, high-trust commercial cybersecurity console—deep midnight navy canvas with crisp geometric structure, restrained electric cyan/blue accents, and strict single-elevation surfaces (hairline borders, no nested boxes, no decorative pulsing dots, no thick left accent bars, no pill clutter around static metadata).
  - *Color Palette*: Background `#080D19`, secondary shell `#101A2B`, structural surface `#142238`, hairline borders `#1F314D`, primary text `#EEF4FC`, muted text `#8EA3C0`, primary accent Electric Blue `#3987FF`, secondary accent Cyan `#19D7E7`, Copilot Violet `#865CFF`, Success `#32D583`, Warning `#F5B942`, Critical `#F15B72`. Every status combines color with an explicit text label and icon for accessibility.
  - *Typography & Hierarchy*: **Plus Jakarta Sans** for headings and navigation, **DM Sans** for clean scannable prose, and **JetBrains Mono** with `tabular-nums` strictly for scores, risk metrics, SHA-1 prefixes, and generated passwords. Dark-mode optical balance via clean weights (400 and 600–700), no all-caps shouting, and `text-wrap: balance` on main headings.
  - *Layout & Navigation*: Fixed `256px` left sidebar on desktop (drawer menu on mobile) containing the 8 modules: Overview, Password Analyzer, Password Generator, My Accounts, Risk Lab, AI Security Copilot, Security Education, and Settings. Clean single-row top bar with current section breadcrumb on the left and a concise primary action (`Load Demo` / `Add Account`) on the right. Responsive grid down to mobile with 44px touch targets and compact high-density tables (36–44px row height).

- **Interactive Feedback & Motion**:
  - Compositor-only transitions (`transform`, `opacity`) settling within 200ms and full `prefers-reduced-motion` support.
  - Animated circular SVG protection gauge, crisp inline SVG/Canvas risk distribution and comparison charts, skeleton loading indicator during AI requests, confirmation modals before destructive actions (clear data / delete account), subtle toast notifications, and clear empty/error states.

---

### 3. Key Product Decisions & Trade-Offs

- **Local-First Deterministic Risk Engine**:
  - *Chosen Approach*: Transparent, fixed-weight client-side scoring engine (`0–100`) where breach indicators, suspicious activity, password reuse, missing MFA, weak MFA methods, unreviewed recovery/devices/sessions, and account criticality determine both per-account risk and global Protection Score.
  - *Why*: Keeps scoring reproducible, explainable, and authoritative. The AI Copilot explains and prioritizes findings but never alters underlying risk math.
- **Explicit Privacy Boundary for External Calls**:
  - *Chosen Approach*: Breach lookup via Have I Been Pwned Pwned Passwords is strictly opt-in and executes directly from the browser using Web Crypto API SHA-1 (`5`-character prefix only; suffix matching occurs locally). AI queries strip all identifiers down to anonymized summaries (e.g., `Account 1 (Banking, Critical): no MFA, reused password`) before posting to `/api/ai-advice`.
  - *Why*: Guarantees raw passwords, full hashes, emails, and credentials never touch `localStorage`, console logs, server memory, or the AI model.
- **Structured AI Output with Honest Fallback**:
  - *Chosen Approach*: Server-side Express proxy calls `@google/genai` (`ai.interactions.create` with `gemini-helium`, `store: false`, and strict JSON `response_format`). If the server key is missing, rate-limited, times out, or returns an error, the UI surfaces the real connection status and seamlessly offers **Local Advisor** mode driven by the deterministic engine.
  - *Why*: Never falsely presents heuristic output as live generative AI, and keeps the hackathon demo functional even offline.
- **Client-Side Non-Sensitive Persistence**:
  - *Chosen Approach*: Store only non-sensitive account metadata, assessment activity log, and UI preferences in `localStorage`, with Export JSON, Import Demo JSON, Reset Demo, and Clear All Data controls.
  - *Why*: Zero backend database overhead, instant responsiveness, and complete user ownership of demonstration records.

---

### 4. Technical Architecture & Data Strategy *(Technical Reference)*

```text
┌────────────────────────────────────────────────────────────────────────────┐
│                        Browser Client (React + Vite)                       │
│                                                                            │
│  ┌──────────────────────────────────────────────────────────────────────┐  │
│  │  Sidebar Shell (8 Modules) + Top Breadcrumb Bar + Toast/Modal Layer  │  │
│  └───────────────┬───────────────────────────────┬──────────────────────┘  │
│                  │                               │                         │
│     ┌────────────▼────────────┐     ┌────────────▼────────────────────┐    │
│     │  Local Security Engines │     │  Local Storage (Non-Sensitive)  │    │
│     │  • Pattern Analyzer     │     │  • Account metadata & settings  │    │
│     │  • CSPRNG Generator     │◄───►│  • Activity log & demo presets  │    │
│     │  • Risk Scoring Engine  │     │  • NO passwords / NO hashes     │    │
│     │  • Local Advisor Engine │     └─────────────────────────────────┘    │
│     │  • Sanitizer (PII Strip)│                                            │
│     └──────┬────────────┬─────┘                                            │
│            │            │                                                  │
└────────────┼────────────┼──────────────────────────────────────────────────┘
             │            │
             │ SHA-1      │ Anonymized JSON posture + user question
             │ 5-char     │ (strict allowlist, no passwords/PII)
             │ prefix     │
             ▼            ▼
  ┌──────────────────┐  ┌──────────────────────────────────────────────┐
  │ HIBP Pwned       │  │  Express Server (Port 3000)                  │
  │ Passwords Range  │  │  • Security headers & strict body size limit │
  │ API (Opt-In)     │  │  • Per-IP rate limiting & input validation   │
  │                  │  │  • GET /api/health (AI config status only)   │
  └──────────────────┘  │  • POST /api/ai-advice (timeout + schema)    │
                        └──────────────────────┬───────────────────────┘
                                               │ @google/genai (server-side)
                                               │ ai.interactions.create
                                               │ gemini-helium (store: false)
                                               ▼
                                ┌──────────────────────────────┐
                                │   Google Gemini API          │
                                │   Structured JSON Response   │
                                └──────────────────────────────┘
```

- **Core Security & Server Safeguards**:
  - The server reads `GEMINI_API_KEY` exclusively from `process.env`, sets the `User-Agent: aistudio-build` header, passes `store: false` for zero retention of prompt payloads, applies security headers (`X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy`, `Strict-Transport-Security` in production), enforces request body size limits (`16kb`), validates allowed fields and types on `/api/ai-advice`, and rate-limits requests per IP with clean error messages that never leak server internals.
  - No UI exists for entering API keys, no secrets are exposed to the browser, and all untrusted or AI-generated strings render strictly through safe React text bindings (no HTML injection or `eval`).

- **Data Model & State**:
  - **Account Metadata Record**: `id`, `alias`, `category` (Email, Banking, Social Media, Education, Cloud Storage, Shopping, Entertainment, Other), `criticality` (Low, Medium, High, Critical), `passwordStatus` (Unique Strong, Unique Average, Reused, Breached), `mfaEnabled`, `mfaMethod` (None, SMS, Authenticator App, Hardware Key / Passkey), `recoveryReviewed`, `unknownDevicesReviewed`, `suspiciousActivity`, `activeSessionsReviewed`, `updatedAt`.
  - **Risk Assessment Snapshot**: Deterministic per-account score (`0–100`), risk level (`Low`, `Moderate`, `High`, `Critical`), triggered factors with weight breakdowns, global Protection Score, MFA adoption percentage, category distribution, and ranked remediation items.
  - **Demo Scenarios**: Pre-built synthetic presets for **Student Digital Security**, **Personal Account Protection**, and **Credential Exposure Response**—always visibly labeled as synthetic demonstration data.

- **Interactive Component & State Mapping**:
  - **Overview Dashboard**: Consumes the computed Risk Assessment Snapshot; scenario switchers, quick remediation links, and demo reset actions immediately update state and activity history.
  - **Password Analyzer**: Evaluates live input purely in memory (never stored in `localStorage` or global context); optional HIBP lookup button disables while pending and clearly differentiates *Not Found*, *Found (with breach count + action checklist)*, and *Check Unavailable* on network error.
  - **Password Generator**: Uses `crypto.getRandomValues()` for both random passwords (configurable length 12–48 and character pools) and Diceware-style passphrases (4–8 words, separator choice, optional number/capitalization). Instantly feeds output into the local pattern analyzer and provides copy-to-clipboard with toast confirmation.
  - **My Accounts**: Full CRUD modal/drawer forms with inline validation, live search, category filter, risk-score sorting, and one-click security quick-toggles that recalculate scores and log activity immediately.
  - **Risk Lab**: Sandboxed interactive simulator cloning a baseline profile so users can toggle six scenarios (password reuse, MFA disabled, breached password, suspicious login, unknown devices, recovery review) and compare initial vs. modified scores, risk delta, and explanations without altering their real account inventory.
  - **AI Security Copilot**: Manages suggested question chips, custom input validation, live sanitized payload inspection modal/toggle, real `/api/health` connection indicator (`Live Gemini AI` vs. `Local Advisor Fallback`), structured JSON response validation, safe text rendering, and automatic fallback banner if the backend returns unavailable/rate-limited/error.
  - **Security Education Center**: Searchable 10-topic knowledge base covering password security, password managers, MFA, passkeys, phishing, credential stuffing, data breaches, account recovery, session security, and digital privacy—each with plain explanation, why it matters, practical example, and protection steps.
  - **Settings & Privacy**: Transparent data-flow breakdown, export assessment JSON, import validated JSON (with schema checks), load/reset demo scenarios, and Clear All Local Data with confirmation dialog.
