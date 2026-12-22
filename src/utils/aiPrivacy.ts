import type {
  AccountRecord,
  BreachAccountStatus,
  SanitizedCopilotPayload,
  SecurityAssessmentSnapshot,
} from '../types/security';
import { MAX_ACCOUNTS, MAX_COPILOT_QUESTION_LENGTH } from './constants';

export const AI_PRIVACY_DISCLOSURE =
  'SentinelKey AI analyzes passwords locally. When you use the AI Copilot, the sanitized security information and your permitted question may be sent to the configured AI provider to generate recommendations. Never enter passwords, recovery codes or confidential credentials into the Copilot.';

export const ALLOWED_COPILOT_TOP_LEVEL_FIELDS = [
  'question',
  'questionKind',
  'customQuestionConsent',
  'overallScore',
  'totalAccounts',
  'mfaAdoptionPercent',
  'breachedCount',
  'reusedCount',
  'suspiciousCount',
  'accounts',
] as const;

export const ALLOWED_COPILOT_ACCOUNT_FIELDS = [
  'label',
  'category',
  'criticality',
  'passwordStatus',
  'breachStatus',
  'mfaEnabled',
  'mfaMethod',
  'recoveryReviewed',
  'unknownDevicesReviewed',
  'suspiciousActivity',
  'activeSessionsReviewed',
  'riskScore',
  'riskLevel',
] as const;

export interface QuestionIntent {
  id: string;
  label: string;
  prompt: string;
}

export const PREDEFINED_QUESTION_INTENTS: QuestionIntent[] = [
  {
    id: 'score-low',
    label: 'Why is my account security score low?',
    prompt: 'Why is my account security score low?',
  },
  {
    id: 'fix-first',
    label: 'What should I fix first?',
    prompt: 'What should I fix first?',
  },
  {
    id: 'reuse-risk',
    label: 'Why is password reuse dangerous?',
    prompt: 'Why is password reuse dangerous?',
  },
  {
    id: 'protect-email',
    label: 'How can I improve my email account security?',
    prompt: 'How can I improve my email account security?',
  },
  {
    id: 'mfa-vs-passkey',
    label: 'What is the difference between MFA and a passkey?',
    prompt: 'What is the difference between MFA and a passkey?',
  },
  {
    id: 'breach-steps',
    label: 'What should I do if my password appears in a breach?',
    prompt: 'What should I do if my password appears in a breach?',
  },
  {
    id: 'protect-banking',
    label: 'How can I protect my banking account?',
    prompt: 'How can I protect my banking account?',
  },
];

const PRESET_PROMPT_SET = new Set(PREDEFINED_QUESTION_INTENTS.map((item) => item.prompt));

export interface SensitivePatternRule {
  id: string;
  label: string;
  regex: RegExp;
  replacement: string;
}

/**
 * Best-effort sensitive data detection rules.
 * IMPORTANT: Automated regex screening CANNOT guarantee detecting every possible
 * secret, custom password, or personal identifier. Always rely on explicit user
 * consent and clear privacy warnings alongside these checks.
 */
const SENSITIVE_PATTERN_RULES: SensitivePatternRule[] = [
  {
    id: 'private-key',
    label: 'private key block',
    regex: /-----BEGIN [A-Z0-9 ]*PRIVATE KEY-----[\s\S]*?(?:-----END [A-Z0-9 ]*PRIVATE KEY-----|$)/gi,
    replacement: '[REDACTED_PRIVATE_KEY]',
  },
  {
    id: 'jwt',
    label: 'authentication token (JWT)',
    regex: /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/g,
    replacement: '[REDACTED_TOKEN]',
  },
  {
    id: 'bearer',
    label: 'Bearer authorization token',
    regex: /\bBearer\s+[A-Za-z0-9._\-~+/]+=*\b/gi,
    replacement: 'Bearer [REDACTED_TOKEN]',
  },
  {
    id: 'api-key',
    label: 'API key or credential token',
    regex: /\b(?:AIza[0-9A-Za-z\-_]{20,}|sk-[A-Za-z0-9\-_]{16,}|ghp_[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|xox[baprs]-[A-Za-z0-9-]{16,})\b/g,
    replacement: '[REDACTED_API_KEY]',
  },
  {
    id: 'sha256',
    label: 'SHA-256 hash string',
    regex: /\b[a-fA-F0-9]{64}\b/g,
    replacement: '[REDACTED_HASH]',
  },
  {
    id: 'sha1',
    label: 'SHA-1 hash string',
    regex: /\b[a-fA-F0-9]{40}\b/g,
    replacement: '[REDACTED_HASH]',
  },
  {
    id: 'email',
    label: 'email address',
    regex: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g,
    replacement: '[REDACTED_EMAIL]',
  },
  {
    id: 'phone',
    label: 'phone number',
    regex: /(?<!\w)(?:\+?\d[\d\s().-]{7,}\d)(?!\w)/g,
    replacement: '[REDACTED_PHONE]',
  },
  {
    id: 'password-assignment',
    label: 'potential password or passcode literal',
    regex: /\b(?:password|passwd|pwd|passcode|pin|secret|recovery\s*code)\s*[:=]\s*\S+/gi,
    replacement: '[REDACTED_CREDENTIAL]',
  },
  {
    id: 'recovery-code-cluster',
    label: 'recovery code pattern',
    regex: /\b[A-Z0-9]{4,6}-[A-Z0-9]{4,6}-[A-Z0-9]{4,6}\b/gi,
    replacement: '[REDACTED_RECOVERY_CODE]',
  },
];

export interface SensitiveInspectionResult {
  original: string;
  sanitized: string;
  hasSensitivePatterns: boolean;
  detectedLabels: string[];
}

export function cleanQuestionText(raw: string): string {
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_COPILOT_QUESTION_LENGTH);
}

/**
 * Performs best-effort inspection and redaction of recognizable sensitive data.
 * Never claim this catches 100% of secrets—use alongside user consent and
 * a local-only recommendation fallback.
 */
export function inspectAndRedactQuestion(raw: string): SensitiveInspectionResult {
  const original = cleanQuestionText(raw);
  let sanitized = original;
  const detected = new Set<string>();

  for (const rule of SENSITIVE_PATTERN_RULES) {
    rule.regex.lastIndex = 0;
    if (rule.regex.test(sanitized)) {
      detected.add(rule.label);
      rule.regex.lastIndex = 0;
      sanitized = sanitized.replace(rule.regex, rule.replacement);
    }
  }

  return {
    original,
    sanitized,
    hasSensitivePatterns: detected.size > 0,
    detectedLabels: [...detected],
  };
}

export function isPresetQuestion(question: string): boolean {
  return PRESET_PROMPT_SET.has(cleanQuestionText(question));
}

function resolveBreachStatus(acc: AccountRecord): BreachAccountStatus {
  if (acc.breachStatus) return acc.breachStatus;
  if (acc.passwordStatus === 'Breached') return 'Compromised';
  return 'Unchecked';
}

/**
 * Builds an explicitly allowlisted, anonymized payload for the optional
 * /api/ai-advice backend route. Strips aliases, internal IDs, emails, and
 * raw secrets before leaving the browser.
 */
export function buildSanitizedCopilotPayload(
  question: string,
  accounts: AccountRecord[],
  snapshot: SecurityAssessmentSnapshot,
  options?: { customQuestionConsent?: boolean; redactQuestion?: boolean }
): SanitizedCopilotPayload {
  const cleaned = cleanQuestionText(question);
  const questionKind: 'preset' | 'custom' = isPresetQuestion(cleaned) ? 'preset' : 'custom';
  const finalQuestion =
    options?.redactQuestion === false ? cleaned : inspectAndRedactQuestion(cleaned).sanitized;

  const boundedAccounts = accounts.slice(0, MAX_ACCOUNTS);

  return {
    question: finalQuestion,
    questionKind,
    customQuestionConsent: questionKind === 'preset' ? true : Boolean(options?.customQuestionConsent),
    overallScore: snapshot.overallProtectionScore,
    totalAccounts: boundedAccounts.length,
    mfaAdoptionPercent: snapshot.mfaAdoptionPercent,
    breachedCount: snapshot.breachedCount,
    reusedCount: snapshot.reusedCount,
    suspiciousCount: snapshot.suspiciousCount,
    accounts: boundedAccounts.map((acc, idx) => {
      const assessed = snapshot.accountAssessments[idx];
      return {
        label: `Account ${idx + 1}`,
        category: acc.category,
        criticality: acc.criticality,
        passwordStatus: acc.passwordStatus,
        breachStatus: resolveBreachStatus(acc),
        mfaEnabled: Boolean(acc.mfaEnabled),
        mfaMethod: acc.mfaEnabled ? acc.mfaMethod : 'None',
        recoveryReviewed: Boolean(acc.recoveryReviewed),
        unknownDevicesReviewed: Boolean(acc.unknownDevicesReviewed),
        suspiciousActivity: Boolean(acc.suspiciousActivity),
        activeSessionsReviewed: Boolean(acc.activeSessionsReviewed),
        riskScore: assessed?.riskScore ?? 0,
        riskLevel: assessed?.riskLevel ?? 'Low',
      };
    }),
  };
}
