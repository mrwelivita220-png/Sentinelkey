import type {
  AccountCategory,
  AccountCriticality,
  AccountRecord,
  ActivityEvent,
  BreachAccountStatus,
  DemoScenarioId,
  MfaMethod,
  PasswordStatus,
} from '../types/security';
import { MAX_ACCOUNTS } from './constants';

const STORAGE_KEY_ACCOUNTS = 'sentinelkey_accounts_v1';
const STORAGE_KEY_ACTIVITY = 'sentinelkey_activity_v1';
const STORAGE_KEY_SCENARIO = 'sentinelkey_scenario_v1';

const VALID_CATEGORIES = new Set<AccountCategory>([
  'Email',
  'Banking',
  'Social Media',
  'Education',
  'Cloud Storage',
  'Shopping',
  'Entertainment',
  'Other',
]);
const VALID_CRITICALITY = new Set<AccountCriticality>(['Low', 'Medium', 'High', 'Critical']);
const VALID_PASSWORD_STATUS = new Set<PasswordStatus>([
  'Unique Strong',
  'Unique Average',
  'Reused',
  'Breached',
]);
const VALID_MFA_METHODS = new Set<MfaMethod>([
  'None',
  'SMS',
  'Authenticator App',
  'Hardware Key / Passkey',
]);

const VALID_BREACH_STATUS = new Set<BreachAccountStatus>([
  'Unchecked',
  'No match found',
  'Compromised',
  'Check unavailable',
]);

export function sanitizeAccountImport(raw: unknown): AccountRecord[] | null {
  if (!Array.isArray(raw)) return null;
  const cleaned: AccountRecord[] = [];
  for (let i = 0; i < Math.min(raw.length, MAX_ACCOUNTS); i++) {
    const item = raw[i];
    if (!item || typeof item !== 'object') continue;
    const obj = item as Record<string, unknown>;
    const alias =
      typeof obj.alias === 'string' && obj.alias.trim().length > 0
        ? obj.alias.trim().slice(0, 60)
        : `Imported Account ${i + 1}`;
    const category =
      typeof obj.category === 'string' && VALID_CATEGORIES.has(obj.category as AccountCategory)
        ? (obj.category as AccountCategory)
        : 'Other';
    const criticality =
      typeof obj.criticality === 'string' && VALID_CRITICALITY.has(obj.criticality as AccountCriticality)
        ? (obj.criticality as AccountCriticality)
        : 'Medium';
    const passwordStatus =
      typeof obj.passwordStatus === 'string' &&
      VALID_PASSWORD_STATUS.has(obj.passwordStatus as PasswordStatus)
        ? (obj.passwordStatus as PasswordStatus)
        : 'Unique Average';
    const mfaEnabled = Boolean(obj.mfaEnabled);
    const mfaMethod =
      mfaEnabled &&
      typeof obj.mfaMethod === 'string' &&
      VALID_MFA_METHODS.has(obj.mfaMethod as MfaMethod) &&
      obj.mfaMethod !== 'None'
        ? (obj.mfaMethod as MfaMethod)
        : mfaEnabled
          ? 'Authenticator App'
          : 'None';

    cleaned.push({
      id:
        typeof obj.id === 'string' && obj.id.trim().length > 0
          ? obj.id.trim().slice(0, 48)
          : `acc-${Date.now()}-${i}`,
      alias,
      category,
      criticality,
      passwordStatus,
      ...(typeof obj.breachStatus === 'string' &&
      VALID_BREACH_STATUS.has(obj.breachStatus as BreachAccountStatus)
        ? { breachStatus: obj.breachStatus as BreachAccountStatus }
        : {}),
      ...(typeof obj.breachCheckedAt === 'string' && obj.breachCheckedAt.length <= 40
        ? { breachCheckedAt: obj.breachCheckedAt }
        : {}),
      mfaEnabled,
      mfaMethod,
      recoveryReviewed: Boolean(obj.recoveryReviewed),
      unknownDevicesReviewed: Boolean(obj.unknownDevicesReviewed),
      suspiciousActivity: Boolean(obj.suspiciousActivity),
      activeSessionsReviewed: Boolean(obj.activeSessionsReviewed),
      updatedAt:
        typeof obj.updatedAt === 'string' && !Number.isNaN(Date.parse(obj.updatedAt))
          ? obj.updatedAt
          : new Date().toISOString(),
    });
  }
  return cleaned;
}

export function loadStoredAccounts(): AccountRecord[] | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ACCOUNTS);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return sanitizeAccountImport(parsed);
  } catch {
    return null;
  }
}

export function saveStoredAccounts(accounts: AccountRecord[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_ACCOUNTS, JSON.stringify(accounts));
  } catch {
    // Ignore storage quota errors in restricted browsing contexts
  }
}

export function loadStoredActivity(): ActivityEvent[] | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_ACTIVITY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return null;
    return parsed
      .slice(0, 30)
      .filter((item) => item && typeof item === 'object' && typeof item.action === 'string')
      .map((item, idx) => ({
        id: String(item.id || `evt-${Date.now()}-${idx}`),
        timestamp: typeof item.timestamp === 'string' ? item.timestamp : new Date().toISOString(),
        action: String(item.action).slice(0, 80),
        detail: String(item.detail || '').slice(0, 200),
        type:
          item.type === 'improved' || item.type === 'warning' || item.type === 'scenario'
            ? item.type
            : 'info',
      }));
  } catch {
    return null;
  }
}

export function saveStoredActivity(activity: ActivityEvent[]): void {
  try {
    localStorage.setItem(STORAGE_KEY_ACTIVITY, JSON.stringify(activity.slice(0, 30)));
  } catch {
    // Ignore storage quota errors
  }
}

export function loadStoredScenario(): DemoScenarioId | null {
  try {
    const val = localStorage.getItem(STORAGE_KEY_SCENARIO);
    if (val === 'student' || val === 'personal' || val === 'exposure') {
      return val;
    }
    return null;
  } catch {
    return null;
  }
}

export function saveStoredScenario(scenarioId: DemoScenarioId | null): void {
  try {
    if (scenarioId) {
      localStorage.setItem(STORAGE_KEY_SCENARIO, scenarioId);
    } else {
      localStorage.removeItem(STORAGE_KEY_SCENARIO);
    }
  } catch {
    // Ignore
  }
}

export function clearAllStoredData(): void {
  try {
    localStorage.removeItem(STORAGE_KEY_ACCOUNTS);
    localStorage.removeItem(STORAGE_KEY_ACTIVITY);
    localStorage.removeItem(STORAGE_KEY_SCENARIO);
  } catch {
    // Ignore
  }
}
