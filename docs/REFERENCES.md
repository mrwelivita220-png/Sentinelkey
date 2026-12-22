# References & Standards

## Cybersecurity Standards & Guidance
- **NIST SP 800-63B (Digital Identity Guidelines — Authentication and Lifecycle Management):** Guidance favoring length over arbitrary symbol complexity rules, breach-corpus screening, and phishing-resistant MFA/passkeys. https://pages.nist.gov/800-63-3/sp800-63b.html
- **OWASP Authentication Cheat Sheet & ASVS:** Password storage separation, rate limiting, session hygiene, and safe input handling. https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html

## External APIs & Protocols
- **Have I Been Pwned — Pwned Passwords Range API (k-Anonymity):** Uses a 5-character uppercase SHA-1 prefix and local suffix matching so full passwords and complete hashes never leave the client. https://haveibeenpwned.com/API/v3#PwnedPasswords

## Core Libraries & Platforms
- **`@zxcvbn-ts/core`, `@zxcvbn-ts/language-common`, `@zxcvbn-ts/language-en`:** Realistic pattern-based password strength estimation running entirely in browser memory. https://zxcvbn-ts.github.io/zxcvbn/
- **Web Crypto API (`crypto.getRandomValues` & `crypto.subtle.digest`):** Browser-native CSPRNG for password/passphrase generation and SHA-1 hashing strictly for the HIBP k-anonymity protocol. https://developer.mozilla.org/en-US/docs/Web/API/Web_Crypto_API
- **Firebase Authentication & Cloud Firestore:** Identity management and owner-scoped cloud persistence. https://firebase.google.com/docs
- **Google Gemini API (`@google/genai` SDK):** Optional server-side advisory explanation endpoint (`store: false`).
- **React 19, TypeScript, Vite, Tailwind CSS v4, Express 4:** Application UI, build pipeline, and backend API framework.
