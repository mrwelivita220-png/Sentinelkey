import { useMemo, useState } from 'react';
import { ArrowDownRight, ArrowUpRight, Minus, RotateCcw } from 'lucide-react';
import type { AccountRecord } from '../types/security';
import { evaluateAccountRisk } from '../utils/riskEngine';
import { ScoreGauge } from './ScoreGauge';

interface LabScenario {
  id:
    | 'reused'
    | 'no-mfa'
    | 'breached'
    | 'suspicious'
    | 'unknown-devices'
    | 'improved-recovery';
  title: string;
  description: string;
  explanation: string;
  recommendation: string;
  isPositive?: boolean;
}

const LAB_SCENARIOS: LabScenario[] = [
  {
    id: 'reused',
    title: 'Reuse password across multiple services',
    description: 'Simulates sharing one password between email, education, and social logins.',
    explanation:
      'Password reuse links unrelated accounts together: one leaked database lets automated bots try the same credential everywhere else.',
    recommendation: 'Replace reused logins with unique passwords managed inside a password manager.',
  },
  {
    id: 'no-mfa',
    title: 'Disable multi-factor authentication (MFA)',
    description: 'Removes the second verification check on the simulated account.',
    explanation:
      'Without MFA, a single phished or stolen password grants immediate access—removing the strongest practical defense layer.',
    recommendation: 'Enable an authenticator app, passkey, or hardware security key.',
  },
  {
    id: 'breached',
    title: 'Use a password found in a breach corpus',
    description: 'Flags the simulated credential as appearing in publicly leaked breach datasets.',
    explanation:
      'Exposed passwords are added directly to attacker credential-stuffing lists and tried at high speed across major services.',
    recommendation: 'Stop using the password immediately, rotate anywhere it was reused, and review sessions.',
  },
  {
    id: 'suspicious',
    title: 'Ignore suspicious login activity',
    description: 'Simulates leaving an unrecognized sign-in alert unresolved.',
    explanation:
      'Uninvestigated alerts may indicate an attacker already holds a valid session or password copy.',
    recommendation: 'Reset credentials, sign out all active sessions, and confirm recovery contacts.',
  },
  {
    id: 'unknown-devices',
    title: 'Leave unknown devices connected',
    description: 'Models forgotten laptops or unrecognized devices retaining persistent tokens.',
    explanation:
      'Signed-in devices can stay authorized even if you stop using them, widening the exposure window.',
    recommendation: 'Review connected devices and revoke every device you no longer recognize.',
  },
  {
    id: 'improved-recovery',
    title: 'Improve account recovery security',
    description: 'Positive hardening step: audits recovery email/phone and saves offline codes.',
    explanation:
      'Verified recovery options close silent reset paths where an attacker abuses an outdated phone number or secondary inbox.',
    recommendation: 'Keep recovery contacts current and protect your recovery email with MFA.',
    isPositive: true,
  },
];

// Clean baseline account representing a moderately protected critical account
const BASELINE_ACCOUNT: AccountRecord = {
  id: 'lab-sim',
  alias: 'Simulated Critical Account',
  category: 'Email',
  criticality: 'Critical',
  passwordStatus: 'Unique Strong',
  mfaEnabled: true,
  mfaMethod: 'Authenticator App',
  recoveryReviewed: false,
  unknownDevicesReviewed: true,
  suspiciousActivity: false,
  activeSessionsReviewed: true,
  updatedAt: new Date().toISOString(),
};

export function RiskLabView() {
  const [activeToggles, setActiveToggles] = useState<Record<LabScenario['id'], boolean>>({
    reused: false,
    'no-mfa': false,
    breached: false,
    suspicious: false,
    'unknown-devices': false,
    'improved-recovery': false,
  });

  const baselineAssessment = useMemo(() => evaluateAccountRisk(BASELINE_ACCOUNT), []);

  const simulatedAccount = useMemo<AccountRecord>(() => {
    let passwordStatus: AccountRecord['passwordStatus'] = BASELINE_ACCOUNT.passwordStatus;
    if (activeToggles.breached) {
      passwordStatus = 'Breached';
    } else if (activeToggles.reused) {
      passwordStatus = 'Reused';
    }

    return {
      ...BASELINE_ACCOUNT,
      passwordStatus,
      mfaEnabled: !activeToggles['no-mfa'],
      mfaMethod: activeToggles['no-mfa'] ? 'None' : 'Authenticator App',
      suspiciousActivity: activeToggles.suspicious,
      unknownDevicesReviewed: !activeToggles['unknown-devices'],
      recoveryReviewed: activeToggles['improved-recovery'],
    };
  }, [activeToggles]);

  const modifiedAssessment = useMemo(
    () => evaluateAccountRisk(simulatedAccount),
    [simulatedAccount]
  );

  const protectionDelta =
    modifiedAssessment.protectionScore - baselineAssessment.protectionScore;

  const toggleScenario = (id: LabScenario['id']) => {
    setActiveToggles((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const resetLab = () => {
    setActiveToggles({
      reused: false,
      'no-mfa': false,
      breached: false,
      suspicious: false,
      'unknown-devices': false,
      'improved-recovery': false,
    });
  };

  const activeList = LAB_SCENARIOS.filter((s) => activeToggles[s.id]);

  return (
    <div className="sk-view-enter space-y-6">
      <div className="flex flex-col gap-3 rounded-xl border border-[#1F314D] bg-[#101A2B] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-[#EEF4FC]">Interactive Cybersecurity Risk Lab · Simulated Data Only</p>
          <p className="mt-0.5 text-xs text-[#8EA3C0]">
            Toggle hypothetical security conditions below to see how our deterministic engine recalculates risk without affecting your saved accounts.
          </p>
        </div>
        <button
          type="button"
          onClick={resetLab}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#2B4266] px-3.5 py-1.5 text-xs font-medium text-[#EEF4FC] transition-colors hover:bg-[#142238] whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
          Reset Simulation
        </button>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Scenario toggles */}
        <section className="rounded-xl border border-[#1F314D] bg-[#142238] p-6 xl:col-span-6">
          <h2 className="text-lg font-semibold text-[#EEF4FC]">Hypothetical Security Conditions</h2>
          <p className="mt-1 text-xs text-[#8EA3C0]">
            Baseline profile: Critical Email account with unique strong password, authenticator app MFA, reviewed devices, and unreviewed recovery options.
          </p>

          <div className="mt-5 divide-y divide-[#1F314D]">
            {LAB_SCENARIOS.map((scenario) => {
              const checked = activeToggles[scenario.id];
              return (
                <div key={scenario.id} className="flex items-start justify-between gap-4 py-4">
                  <div className="min-w-0">
                    <label
                      htmlFor={`lab-${scenario.id}`}
                      className="cursor-pointer text-sm font-medium text-[#EEF4FC]"
                    >
                      {scenario.title}
                    </label>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#8EA3C0]">
                      {scenario.description}
                    </p>
                  </div>

                  <button
                    id={`lab-${scenario.id}`}
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    onClick={() => toggleScenario(scenario.id)}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF] ${
                      checked
                        ? scenario.isPositive
                          ? 'bg-[#32D583]'
                          : 'bg-[#F15B72]'
                        : 'bg-[#080D19] border border-[#2B4266]'
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        checked ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        {/* Live comparison results */}
        <section className="rounded-xl border border-[#1F314D] bg-[#142238] p-6 xl:col-span-6">
          <h2 className="text-lg font-semibold text-[#EEF4FC]">Protection Score Impact</h2>
          <p className="mt-1 text-xs text-[#8EA3C0]">
            Real-time comparison between baseline and modified posture
          </p>

          <div className="mt-6 grid grid-cols-1 items-center gap-6 sm:grid-cols-3">
            <div className="flex flex-col items-center text-center">
              <p className="mb-3 text-xs font-medium text-[#8EA3C0]">Initial Score</p>
              <ScoreGauge
                score={baselineAssessment.protectionScore}
                size={128}
                strokeWidth={10}
                label={baselineAssessment.riskLevel}
              />
            </div>

            <div className="flex flex-col items-center justify-center text-center">
              <p className="text-xs text-[#8EA3C0]">Difference</p>
              <div
                className={`mt-1 inline-flex items-center gap-1 font-mono text-3xl font-semibold tabular-nums ${
                  protectionDelta > 0
                    ? 'text-[#32D583]'
                    : protectionDelta < 0
                      ? 'text-[#F15B72]'
                      : 'text-[#8EA3C0]'
                }`}
              >
                {protectionDelta > 0 ? (
                  <ArrowUpRight className="h-6 w-6" aria-hidden="true" />
                ) : protectionDelta < 0 ? (
                  <ArrowDownRight className="h-6 w-6" aria-hidden="true" />
                ) : (
                  <Minus className="h-6 w-6" aria-hidden="true" />
                )}
                {protectionDelta > 0 ? `+${protectionDelta}` : protectionDelta}
              </div>
              <p className="mt-1 text-xs text-[#8EA3C0]">protection pts</p>
            </div>

            <div className="flex flex-col items-center text-center">
              <p className="mb-3 text-xs font-medium text-[#8EA3C0]">Modified Score</p>
              <ScoreGauge
                score={modifiedAssessment.protectionScore}
                size={128}
                strokeWidth={10}
                label={modifiedAssessment.riskLevel}
              />
            </div>
          </div>

          <div className="mt-6 border-t border-[#1F314D] pt-5">
            <h3 className="text-sm font-semibold text-[#EEF4FC]">Explanation of Active Changes</h3>
            {activeList.length === 0 ? (
              <p className="mt-2 text-xs leading-relaxed text-[#8EA3C0]">
                Toggle one or more scenarios on the left to observe how individual security decisions combine to strengthen or weaken an account.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[#1F314D]">
                {activeList.map((item) => (
                  <li key={item.id} className="py-3 text-xs">
                    <p
                      className={`font-semibold ${
                        item.isPositive ? 'text-[#32D583]' : 'text-[#F15B72]'
                      }`}
                    >
                      {item.title}
                    </p>
                    <p className="mt-1 leading-relaxed text-[#8EA3C0]">{item.explanation}</p>
                    <p className="mt-1 leading-relaxed text-[#EEF4FC]/90">
                      Recommended action: {item.recommendation}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
