# Judge Demo Script (3–5 Minutes)

This walkthrough requires **no account creation or API keys** by using the isolated **`/demo`** preview mode.

## 0:00 — Problem & Landing Page (`/`)
1. Open `/` and highlight the core message: *"Your Digital Identity. Intelligently Protected."*
2. Point out the privacy boundary summary: local password analysis, opt-in k-anonymity breach checks, user-controlled metadata, and Team Aurora contact details in the footer.
3. Click **Try Interactive Demo** to open `/demo`.

## 0:45 — Isolated Demonstration Mode (`/demo`)
1. Highlight the amber **Synthetic Demonstration Mode** banner: zero registration, zero Firestore writes, resets anytime via **Reset Demo**.
2. Show the **Overview** Protection Score and priority recommendations computed deterministically from the synthetic Student scenario.

## 1:30 — Smart Password Analyzer (`zxcvbn-ts`) & Breach Linking
1. Open **Password Analyzer**.
2. Click **Common weak** (`password123`) — show `Very Weak`, 5-segment meter, and dictionary warning.
3. Click **Pattern + year** (`Summer2025!`) — show how `zxcvbn-ts` catches predictable words and dates even with uppercase/symbols.
4. Click **Strong passphrase** (`lantern harbor quartz velvet`) — show `Very Strong` and honest model-estimate framing.
5. Check the opt-in box under **Optional Breach Corpus Check** and explain the 3-step k-anonymity flow (local SHA-1, only first 5 hex characters transmitted, Cancel button while in flight, optional non-sensitive status linking to an account without saving the password or hash).

## 2:40 — Cryptographically Secure Password Generator
1. Open **Password Generator** and switch to **Passphrase** mode.
2. Point out **two complementary metrics** displayed side by side: exact combinatorial generator entropy (without-replacement formula using the deduplicated word list size `N`) and `zxcvbn-ts` pattern resistance.
3. Click **Generate New** and note CSPRNG (`crypto.getRandomValues`) with zero auto-storage.

## 3:15 — Account Inventory & Risk Lab
1. Open **My Accounts** — show the explicit count (`X / 100 accounts`), pagination support (`20` per page), and breach status labels.
2. Expand an account row, toggle MFA enabled, and show instant deterministic risk recalculation.
3. Open **Risk Lab** briefly to demonstrate hypothetical scenario simulation.

## 4:00 — AI Security Copilot & Privacy Boundary
1. Open **AI Security Copilot**.
2. Show the prominent privacy disclosure, Local Advisor mode indicator (strictly offline/local in `/demo`), and click **Inspect exact anonymized payload sent to server** to prove aliases, emails, passwords, and hashes are stripped.
3. Click a predefined question like **What should I fix first?** to receive structured recommendations with three prioritized actions.
4. Close by noting the signed-in backend enforces Firebase ID token verification, email verification, dual rate limits, strict CORS, and explicit custom-question consent.
