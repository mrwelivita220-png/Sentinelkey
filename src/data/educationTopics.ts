import type { EducationTopic } from '../types/security';

export const EDUCATION_TOPICS: EducationTopic[] = [
  {
    id: 'password-security',
    title: 'Password Security',
    category: 'Foundations',
    summary:
      'Strong password security relies far more on length and uniqueness than forcing complex symbol rules on short words.',
    whyItMatters:
      'Modern guessing software tests billions of short word-plus-number variations rapidly, while long unpredictable passphrases resist automated attacks.',
    example:
      'Instead of "Summer2025!", a four-word random passphrase like "lantern-quartz-harbor-velvet" is dramatically harder to guess and easier to remember.',
    steps: [
      'Aim for 15+ characters or 4+ unrelated random words.',
      'Avoid personal dates, names, keyboard patterns, and predictable substitutions.',
      'Never reuse the same password on two different services.',
    ],
  },
  {
    id: 'password-managers',
    title: 'Password Managers',
    category: 'Foundations',
    summary:
      'A password manager generates, encrypts, and autofills unique strong passwords so you only memorize one strong master passphrase.',
    whyItMatters:
      'Without a manager, people inevitably reuse passwords or make small predictable edits across dozens of accounts.',
    example:
      'Your email, banking, and shopping logins each get a distinct 20-character random password stored safely inside an encrypted vault.',
    steps: [
      'Choose a reputable, audited password manager with strong encryption.',
      'Protect the vault itself with a long unique passphrase and MFA.',
      'Store emergency recovery codes offline in a secure physical spot.',
    ],
  },
  {
    id: 'mfa',
    title: 'Multi-Factor Authentication (MFA)',
    category: 'Authentication',
    summary:
      'MFA adds a second verification check beyond your password—such as an authenticator app code or hardware security key.',
    whyItMatters:
      'Even if a password is leaked in a data breach or phished, an attacker still cannot sign in without that second factor.',
    example:
      'When signing into email on a new laptop, you approve a rotating 6-digit code from an authenticator app rather than relying on the password alone.',
    steps: [
      'Turn on MFA first for email, banking, and cloud storage accounts.',
      'Prefer authenticator apps or hardware keys over SMS text codes when available.',
      'Save backup recovery codes offline in case you lose your phone.',
    ],
  },
  {
    id: 'passkeys',
    title: 'Passkeys',
    category: 'Authentication',
    summary:
      'Passkeys replace traditional passwords with public-key cryptography tied to your device unlock (fingerprint, face, or PIN).',
    whyItMatters:
      'Passkeys are inherently resistant to phishing because your device verifies the real website domain before signing in.',
    example:
      'On a fake lookalike login page, a passkey refuses to respond—stopping credential theft automatically.',
    steps: [
      'Enable passkeys on primary email and cloud accounts that support them.',
      'Sync passkeys via a trusted OS keychain or password manager.',
      'Keep a backup authentication method configured for account recovery.',
    ],
  },
  {
    id: 'phishing',
    title: 'Phishing',
    category: 'Threats',
    summary:
      'Phishing tricks people into handing over passwords, one-time codes, or card details through convincing fake emails, messages, or sites.',
    whyItMatters:
      'Even a 30-character random password cannot stop someone who types it into a deceptive lookalike login page.',
    example:
      'An urgent message claims your account will close in 2 hours and links to "micros0ft-verify.example" instead of the real domain.',
    steps: [
      'Verify sender details and navigate directly via bookmarks rather than email links.',
      'Pause on urgent threats, unusual payment requests, or unexpected MFA prompts.',
      'Use a password manager or passkey—neither autofills on mismatched fake domains.',
    ],
  },
  {
    id: 'credential-stuffing',
    title: 'Credential Stuffing',
    category: 'Threats',
    summary:
      'Attackers take email-and-password pairs leaked from one breached service and automatically try them across hundreds of other sites.',
    whyItMatters:
      'A breach at a small, low-risk hobby forum can lead directly to a takeover of your bank or primary email if you reused the same password.',
    example:
      'Someone uses the same password for a game forum and email; after the forum leaks credentials, bots attempt that pair on major webmail logins.',
    steps: [
      'Give every account its own unique password.',
      'Check important passwords via privacy-preserving breach screening.',
      'Enable MFA to block automated login attempts.',
    ],
  },
  {
    id: 'data-breaches',
    title: 'Data Breaches',
    category: 'Threats',
    summary:
      'A data breach occurs when an organization exposes stored user records, sometimes including hashed or plaintext passwords.',
    whyItMatters:
      'Breaches are outside your control—your best defense is limiting the blast radius of any single compromised service.',
    example:
      'A retail store suffers a server breach; users with unique passwords only need to update that single store login.',
    steps: [
      'Change any exposed password immediately and everywhere else it was reused.',
      'Sign out of active sessions and review account activity after changing credentials.',
      'Turn on MFA and verify recovery contact details were not altered.',
    ],
  },
  {
    id: 'account-recovery',
    title: 'Account Recovery',
    category: 'Hardening',
    summary:
      'Recovery emails, phone numbers, and backup codes act as master keys that let you regain access if you get locked out.',
    whyItMatters:
      'If your recovery email is weaker than your bank account, an attacker can reset the bank password through the weaker inbox.',
    example:
      'Securing your recovery inbox with a passkey and removing an old deactivated phone number closes silent takeover paths.',
    steps: [
      'Treat your primary recovery email as your most critical account.',
      'Remove outdated phone numbers and unused backup emails.',
      'Avoid guessable answers to legacy security questions—store random answers in your password manager.',
    ],
  },
  {
    id: 'session-security',
    title: 'Session Security',
    category: 'Hardening',
    summary:
      'Active browser sessions and linked third-party apps keep you signed in without re-entering your password each visit.',
    whyItMatters:
      'Old laptops, shared computers, or forgotten app integrations can stay logged in long after you stop using them.',
    example:
      'Reviewing connected devices reveals an old tablet still authorized for your cloud storage account, allowing you to revoke access.',
    steps: [
      'Sign out on shared or public computers and use private browsing windows.',
      'Audit active sessions and connected devices quarterly.',
      'Revoke third-party OAuth apps you no longer actively use.',
    ],
  },
  {
    id: 'digital-privacy',
    title: 'Digital Privacy',
    category: 'Privacy',
    summary:
      'Digital privacy reduces how much personal data is shared, retained, or exposed across online tools and everyday accounts.',
    whyItMatters:
      'Less personal data floating around lowers both phishing targeting (spear-phishing) and breach impact.',
    example:
      'Using local-first security checks and anonymized summaries ensures you can inspect account risk without exposing real passwords.',
    steps: [
      'Never paste real passwords into chatbots, spreadsheets, or untrusted web tools.',
      'Limit public profile details like birthdates and phone numbers that help answer recovery prompts.',
      'Review app permissions and delete dormant online accounts you no longer need.',
    ],
  },
];
