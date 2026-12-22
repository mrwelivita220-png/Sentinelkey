import type {
  AccountAssessment,
  AccountCriticality,
  AccountRecord,
  PriorityRecommendation,
  RiskFactor,
  RiskLevel,
  SecurityAssessmentSnapshot,
} from '../types/security';

export { buildSanitizedCopilotPayload } from './aiPrivacy';

/**
 * Transparent, deterministic application-defined risk scoring weights.
 * This produces an internal hygiene assessment score (0–100), NOT a breach
 * probability or mathematical guarantee of account safety.
 */
export const RISK_WEIGHTS = {
  breachedPassword: 45,
  suspiciousActivity: 38,
  reusedPassword: 26,
  averagePassword: 8,
  mfaDisabled: 25,
  smsMfaWeakness: 8,
  unknownDevicesUnreviewed: 12,
  recoveryUnreviewed: 11,
  activeSessionsUnreviewed: 10,
  breachCheckUnavailable: 4,
  breachUnchecked: 3,
} as const;

export const CRITICALITY_MULTIPLIER: Record<AccountCriticality, number> = {
  Low: 0.75,
  Medium: 1.0,
  High: 1.3,
  Critical: 1.65,
};

function getRiskLevel(riskScore: number): RiskLevel {
  if (riskScore >= 65) return 'Critical';
  if (riskScore >= 40) return 'High';
  if (riskScore >= 18) return 'Moderate';
  return 'Low';
}

export function evaluateAccountRisk(account: AccountRecord): AccountAssessment {
  const factors: RiskFactor[] = [];
  let rawPenalty = 0;

  // Treat either explicit Breached passwordStatus OR Compromised breachStatus as one breached finding (no double counting).
  const isBreached =
    account.passwordStatus === 'Breached' || account.breachStatus === 'Compromised';

  if (isBreached) {
    rawPenalty += RISK_WEIGHTS.breachedPassword;
    factors.push({
      id: 'breached',
      label: 'Password found in breach corpus',
      severity: 'Critical',
      penalty: RISK_WEIGHTS.breachedPassword,
      explanation:
        'Compromised passwords are actively recycled in credential-stuffing attacks across unrelated sites.',
      recommendation:
        'Change this password immediately to a unique passphrase, replace it anywhere else reused, and review sessions.',
    });
  } else if (account.passwordStatus === 'Reused') {
    rawPenalty += RISK_WEIGHTS.reusedPassword;
    factors.push({
      id: 'reused',
      label: 'Password reused across services',
      severity: 'High',
      penalty: RISK_WEIGHTS.reusedPassword,
      explanation:
        'If one service suffers a data breach, attackers can unlock every other account sharing that password.',
      recommendation: 'Generate a unique password or passphrase stored in a password manager.',
    });
  } else if (account.passwordStatus === 'Unique Average') {
    rawPenalty += RISK_WEIGHTS.averagePassword;
    factors.push({
      id: 'average',
      label: 'Unique but moderate-length password',
      severity: 'Low',
      penalty: RISK_WEIGHTS.averagePassword,
      explanation:
        'Being unique prevents reuse attacks, though a longer passphrase improves offline resistance.',
      recommendation:
        'Upgrade to a 16+ character random password or 4+ word passphrase at your next update.',
    });
  }

  // Handle explicit unknown / unavailable breach check status without false safety or double counting.
  if (!isBreached) {
    if (account.breachStatus === 'Check unavailable') {
      rawPenalty += RISK_WEIGHTS.breachCheckUnavailable;
      factors.push({
        id: 'breach-unavailable',
        label: 'Breach check unavailable (not verified)',
        severity: 'Low',
        penalty: RISK_WEIGHTS.breachCheckUnavailable,
        explanation:
          'The most recent external k-anonymity lookup failed or was cancelled, so exposure status could not be confirmed.',
        recommendation:
          'Retry the optional breach check in the Password Analyzer when your connection is available.',
      });
    } else if (!account.breachStatus || account.breachStatus === 'Unchecked') {
      rawPenalty += RISK_WEIGHTS.breachUnchecked;
      factors.push({
        id: 'breach-unchecked',
        label: 'Breach status unchecked',
        severity: 'Low',
        penalty: RISK_WEIGHTS.breachUnchecked,
        explanation:
          'No optional k-anonymity breach check result has been linked to this account record yet.',
        recommendation:
          'Optionally screen your password locally in the Password Analyzer and link the non-sensitive result.',
      });
    }
  }

  if (account.suspiciousActivity) {
    rawPenalty += RISK_WEIGHTS.suspiciousActivity;
    factors.push({
      id: 'suspicious',
      label: 'Recent suspicious activity reported',
      severity: 'Critical',
      penalty: RISK_WEIGHTS.suspiciousActivity,
      explanation:
        'Unrecognized login alerts or unusual actions may indicate active unauthorized access attempts.',
      recommendation:
        'Change the password, sign out of all sessions, inspect connected devices, and rotate recovery codes.',
    });
  }

  if (!account.mfaEnabled) {
    rawPenalty += RISK_WEIGHTS.mfaDisabled;
    factors.push({
      id: 'no-mfa',
      label: 'Multi-factor authentication disabled',
      severity: 'High',
      penalty: RISK_WEIGHTS.mfaDisabled,
      explanation:
        'Without a second factor, a stolen or guessed password is enough to fully compromise the account.',
      recommendation: 'Enable an authenticator app or passkey/hardware key right away.',
    });
  } else if (account.mfaMethod === 'SMS') {
    rawPenalty += RISK_WEIGHTS.smsMfaWeakness;
    factors.push({
      id: 'sms-mfa',
      label: 'SMS-based MFA used',
      severity: 'Medium',
      penalty: RISK_WEIGHTS.smsMfaWeakness,
      explanation:
        'SMS is better than no MFA, but it remains susceptible to SIM-swapping and phishing attacks.',
      recommendation:
        'Upgrade to an authenticator app or phishing-resistant passkey where supported.',
    });
  }

  if (!account.unknownDevicesReviewed) {
    rawPenalty += RISK_WEIGHTS.unknownDevicesUnreviewed;
    factors.push({
      id: 'devices',
      label: 'Unknown devices not reviewed',
      severity: 'Medium',
      penalty: RISK_WEIGHTS.unknownDevicesUnreviewed,
      explanation: 'Old or unrecognized devices linked to your account can maintain persistent access.',
      recommendation: 'Audit your signed-in device list and remove anything you do not recognize.',
    });
  }

  if (!account.recoveryReviewed) {
    rawPenalty += RISK_WEIGHTS.recoveryUnreviewed;
    factors.push({
      id: 'recovery',
      label: 'Recovery options not reviewed',
      severity: 'Medium',
      penalty: RISK_WEIGHTS.recoveryUnreviewed,
      explanation:
        'Outdated recovery emails, recycled phone numbers, or weak security questions can bypass strong passwords.',
      recommendation:
        'Confirm recovery email/phone are current, protected by MFA, and save offline recovery codes.',
    });
  }

  if (!account.activeSessionsReviewed) {
    rawPenalty += RISK_WEIGHTS.activeSessionsUnreviewed;
    factors.push({
      id: 'sessions',
      label: 'Active sessions not reviewed',
      severity: 'Medium',
      penalty: RISK_WEIGHTS.activeSessionsUnreviewed,
      explanation: 'Stale browser sessions or forgotten app grants widen the account attack surface.',
      recommendation: 'Review active sessions and revoke unused third-party app permissions.',
    });
  }

  const riskScore = Math.min(100, Math.round(rawPenalty));
  const protectionScore = Math.max(0, 100 - riskScore);

  return {
    accountId: account.id,
    alias: account.alias,
    category: account.category,
    criticality: account.criticality,
    riskScore,
    protectionScore,
    riskLevel: getRiskLevel(riskScore),
    factors,
  };
}

export function evaluateAllAccounts(accounts: AccountRecord[]): SecurityAssessmentSnapshot {
  if (accounts.length === 0) {
    return {
      overallProtectionScore: 0,
      postureLabel: 'Needs Attention',
      totalAccounts: 0,
      attentionCount: 0,
      weakPasswordCount: 0,
      reusedCount: 0,
      breachedCount: 0,
      suspiciousCount: 0,
      mfaEnabledCount: 0,
      mfaAdoptionPercent: 0,
      riskDistribution: { Low: 0, Moderate: 0, High: 0, Critical: 0 },
      accountAssessments: [],
      recommendations: [],
    };
  }

  const accountAssessments = accounts.map(evaluateAccountRisk);
  const riskDistribution = { Low: 0, Moderate: 0, High: 0, Critical: 0 };

  let weightedProtectionSum = 0;
  let totalWeight = 0;
  let attentionCount = 0;
  let weakPasswordCount = 0;
  let reusedCount = 0;
  let breachedCount = 0;
  let suspiciousCount = 0;
  let mfaEnabledCount = 0;

  const recommendations: PriorityRecommendation[] = [];

  accounts.forEach((account, index) => {
    const assessment = accountAssessments[index];
    const mult = CRITICALITY_MULTIPLIER[account.criticality];

    weightedProtectionSum += assessment.protectionScore * mult;
    totalWeight += mult;
    riskDistribution[assessment.riskLevel] += 1;

    if (assessment.riskLevel === 'High' || assessment.riskLevel === 'Critical') {
      attentionCount += 1;
    }

    const isBreached =
      account.passwordStatus === 'Breached' || account.breachStatus === 'Compromised';

    if (isBreached) {
      breachedCount += 1;
      weakPasswordCount += 1;
    } else if (account.passwordStatus === 'Reused') {
      reusedCount += 1;
      weakPasswordCount += 1;
    }
    if (account.suspiciousActivity) {
      suspiciousCount += 1;
    }
    if (account.mfaEnabled) {
      mfaEnabledCount += 1;
    }

    for (const factor of assessment.factors) {
      if (factor.severity === 'Low') continue;
      recommendations.push({
        id: `${account.id}-${factor.id}`,
        accountId: account.id,
        accountAlias: account.alias,
        category: account.category,
        criticality: account.criticality,
        title: `${account.alias}: ${factor.label}`,
        severity: factor.severity,
        priorityWeight: Math.round(factor.penalty * mult),
        explanation: factor.explanation,
        actionLabel: factor.recommendation,
        impactPoints: factor.penalty,
      });
    }
  });

  const overallProtectionScore = Math.round(weightedProtectionSum / Math.max(totalWeight, 1));
  const mfaAdoptionPercent = Math.round((mfaEnabledCount / accounts.length) * 100);

  let postureLabel: SecurityAssessmentSnapshot['postureLabel'];
  if (overallProtectionScore >= 82 && breachedCount === 0 && suspiciousCount === 0) {
    postureLabel = 'Strong Posture';
  } else if (overallProtectionScore >= 60 && breachedCount === 0) {
    postureLabel = 'Moderate Posture';
  } else if (overallProtectionScore >= 38) {
    postureLabel = 'Needs Attention';
  } else {
    postureLabel = 'Critical Exposure';
  }

  recommendations.sort((a, b) => b.priorityWeight - a.priorityWeight);

  return {
    overallProtectionScore,
    postureLabel,
    totalAccounts: accounts.length,
    attentionCount,
    weakPasswordCount,
    reusedCount,
    breachedCount,
    suspiciousCount,
    mfaEnabledCount,
    mfaAdoptionPercent,
    riskDistribution,
    accountAssessments,
    recommendations,
  };
}
