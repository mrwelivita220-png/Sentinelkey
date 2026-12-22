import type { AIAdviceResponse, SecurityAssessmentSnapshot } from '../types/security';

/**
 * Deterministic fallback advisor used whenever the optional Gemini API route
 * is unconfigured, unreachable, or rate-limited. Clearly labeled as Local Advisor.
 */
export function generateLocalAdvice(
  question: string,
  snapshot: SecurityAssessmentSnapshot
): AIAdviceResponse {
  const q = question.toLowerCase();

  const mainRiskFactors: string[] = [];
  if (snapshot.breachedCount > 0) {
    mainRiskFactors.push(
      `${snapshot.breachedCount} account(s) carry a breached-password indicator and are exposed to automated credential stuffing.`
    );
  }
  if (snapshot.suspiciousCount > 0) {
    mainRiskFactors.push(
      `${snapshot.suspiciousCount} account(s) report recent suspicious activity requiring immediate session review.`
    );
  }
  if (snapshot.reusedCount > 0) {
    mainRiskFactors.push(
      `${snapshot.reusedCount} account(s) reuse passwords across multiple services, linking otherwise separate risks.`
    );
  }
  const withoutMfa = snapshot.totalAccounts - snapshot.mfaEnabledCount;
  if (withoutMfa > 0) {
    mainRiskFactors.push(
      `${withoutMfa} of ${snapshot.totalAccounts} account(s) do not have multi-factor authentication enabled.`
    );
  }
  if (mainRiskFactors.length === 0 && snapshot.totalAccounts > 0) {
    mainRiskFactors.push(
      'No critical password reuse, breach indicators, or suspicious activity alerts are currently flagged.'
    );
  }

  let securitySummary = '';
  if (snapshot.totalAccounts === 0) {
    securitySummary =
      'No accounts are currently tracked in your local inventory. Load a demonstration scenario or add non-sensitive account metadata to receive prioritized posture recommendations.';
  } else if (q.includes('passkey') || q.includes('difference between mfa')) {
    securitySummary = `MFA adds a second check (like a rotating app code) after your password, whereas a passkey replaces the password with cryptographic keys bound to your device and the real website domain—making it phishing-resistant. Your current MFA adoption is ${snapshot.mfaAdoptionPercent}% (Protection Score: ${snapshot.overallProtectionScore}/100).`;
  } else if (q.includes('reuse')) {
    securitySummary = `Password reuse turns one company's data breach into a master key for every other service sharing that password. In your current snapshot, ${snapshot.reusedCount} account(s) are marked as reused out of ${snapshot.totalAccounts} monitored accounts.`;
  } else if (q.includes('breach') || q.includes('compromised')) {
    securitySummary = `If a password appears in a breach dataset, assume automated attackers already have it. Act quickly: replace it with a unique passphrase, update every other account that reused it, turn on MFA, and sign out of old sessions. You currently have ${snapshot.breachedCount} breached-password indicator(s) flagged.`;
  } else if (q.includes('bank')) {
    securitySummary = `Banking accounts deserve your strongest controls because financial impact is immediate. Use a unique 16+ character generated password or passphrase, enable phishing-resistant MFA (passkey or authenticator app rather than SMS where supported), confirm recovery details, and monitor alerts. Your overall Protection Score is currently ${snapshot.overallProtectionScore}/100.`;
  } else if (q.includes('email')) {
    securitySummary = `Your primary email acts as the recovery gateway to nearly every other account. Protect it first with a unique long passphrase, phishing-resistant MFA (authenticator app or passkey), offline backup codes, and a quick audit of forwarding rules and connected devices.`;
  } else {
    securitySummary = `Your current local risk engine Protection Score is ${snapshot.overallProtectionScore}/100 (${snapshot.postureLabel}) across ${snapshot.totalAccounts} user-reported account(s), with ${snapshot.mfaAdoptionPercent}% MFA adoption. Remember this assessment reflects only the settings you entered locally and cannot inspect external services directly.`;
  }

  const topThreeRecs = snapshot.recommendations.slice(0, 3);
  const topPriorityActions: AIAdviceResponse['topPriorityActions'] =
    topThreeRecs.length > 0
      ? topThreeRecs.map((rec) => ({
          title: rec.title,
          priority: rec.severity,
          explanation: `${rec.explanation} Addressing this removes up to ${rec.impactPoints} risk points from that account's assessment.`,
          steps: [
            rec.actionLabel,
            'Verify the updated protection setting inside My Accounts to recalculate your score.',
            'Document recovery backup codes safely offline when enabling new MFA methods.',
          ],
        }))
      : [
          {
            title: 'Maintain unique passphrases across every account',
            priority: 'Low',
            explanation:
              'Uniqueness prevents a breach at one service from affecting unrelated accounts.',
            steps: [
              'Use the Password Generator when creating any new login.',
              'Store credentials inside a reputable encrypted password manager.',
            ],
          },
          {
            title: 'Upgrade critical accounts to passkeys or authenticator apps',
            priority: 'Medium',
            explanation:
              'Phishing-resistant factors outperform SMS codes against interception and SIM-swapping.',
            steps: [
              'Start with primary email, banking, and cloud storage accounts.',
              'Keep backup recovery codes stored securely offline.',
            ],
          },
          {
            title: 'Run periodic device and session checkups',
            priority: 'Low',
            explanation:
              'Quarterly reviews revoke forgotten logins and stale third-party app permissions.',
            steps: [
              'Inspect signed-in devices on critical accounts.',
              'Remove outdated recovery phone numbers or unused apps.',
            ],
          },
        ];

  return {
    securitySummary,
    mainRiskFactors,
    topPriorityActions,
    protectionImprovements: [
      'Adopt a reputable password manager to eliminate manual password reuse.',
      'Aim for long 4+ word random passphrases (15+ characters) rather than short symbol-heavy guesses.',
      'Use opt-in Have I Been Pwned k-anonymity screening before reusing any memorized passphrase.',
      'Run quarterly reviews of active sessions, unknown devices, and recovery contact details.',
    ],
    securityReferences: [
      {
        title: 'NIST SP 800-63B',
        detail: 'Emphasizes length, uniqueness, screening against breached passwords, and avoiding rigid symbol rules.',
      },
      {
        title: 'OWASP Authentication Cheat Sheet',
        detail: 'Recommends phishing-resistant MFA, safe session management, and rate-limited authentication.',
      },
      {
        title: 'Have I Been Pwned k-Anonymity',
        detail: 'Enables local breach lookup by transmitting only the first 5 characters of a SHA-1 digest.',
      },
    ],
  };
}
