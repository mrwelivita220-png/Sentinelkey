import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  FlaskConical,
  KeyRound,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { DEMO_SCENARIO_LIST } from '../data/demoScenarios';
import type {
  ActivityEvent,
  DemoScenarioId,
  NavSectionId,
  SecurityAssessmentSnapshot,
} from '../types/security';
import { ScoreGauge } from './ScoreGauge';

interface OverviewViewProps {
  snapshot: SecurityAssessmentSnapshot;
  activity: ActivityEvent[];
  activeScenario: DemoScenarioId | null;
  userDisplayName?: string;
  showOnboarding?: boolean;
  onCompleteOnboarding?: () => void;
  onLoadScenario: (id: DemoScenarioId) => void;
  onResetDemo: () => void;
  onNavigate: (section: NavSectionId) => void;
}

const SEVERITY_STYLES: Record<string, { text: string; bar: string }> = {
  Critical: { text: 'text-[#F15B72]', bar: 'bg-[#F15B72]' },
  High: { text: 'text-[#F5B942]', bar: 'bg-[#F5B942]' },
  Medium: { text: 'text-[#19D7E7]', bar: 'bg-[#19D7E7]' },
  Low: { text: 'text-[#32D583]', bar: 'bg-[#32D583]' },
};

function getFirstName(displayName?: string): string {
  const cleaned = (displayName ?? '').trim();
  if (!cleaned) return 'there';
  return cleaned.split(/\s+/)[0] || 'there';
}

export function OverviewView({
  snapshot,
  activity,
  activeScenario,
  userDisplayName,
  showOnboarding = false,
  onCompleteOnboarding,
  onLoadScenario,
  onResetDemo,
  onNavigate,
}: OverviewViewProps) {
  const firstName = getFirstName(userDisplayName);
  const totalForBar = Math.max(snapshot.totalAccounts, 1);
  const distributionEntries = [
    { label: 'Low', count: snapshot.riskDistribution.Low, color: '#32D583' },
    { label: 'Moderate', count: snapshot.riskDistribution.Moderate, color: '#19D7E7' },
    { label: 'High', count: snapshot.riskDistribution.High, color: '#F5B942' },
    { label: 'Critical', count: snapshot.riskDistribution.Critical, color: '#F15B72' },
  ];

  const sortedByRisk = [...snapshot.accountAssessments]
    .sort((a, b) => b.riskScore - a.riskScore)
    .slice(0, 6);

  const securedAccounts = snapshot.accountAssessments.filter(
    (a) => a.riskLevel === 'Low' || a.riskLevel === 'Moderate'
  ).length;
  const improvementPercent =
    snapshot.totalAccounts > 0 ? Math.round((securedAccounts / snapshot.totalAccounts) * 100) : 0;

  return (
    <div className="sk-view-enter space-y-6">
      {/* Personalized Greeting */}
      <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 className="font-display text-2xl font-bold tracking-tight text-[#EEF4FC] sm:text-[26px]">
            Welcome back, {firstName}.
          </h2>
          <p className="mt-1 text-sm text-[#8EA3C0]">
            Here&apos;s an overview of your digital security.
          </p>
        </div>
        {snapshot.totalAccounts > 0 && (
          <p className="font-mono text-xs text-[#8EA3C0] tabular-nums">
            Protection Score: <span className="text-[#EEF4FC] font-medium">{snapshot.overallProtectionScore}/100</span> · {snapshot.postureLabel}
          </p>
        )}
      </div>

      {/* First-Time User Onboarding Guide */}
      {showOnboarding && (
        <section
          aria-label="Getting started guide"
          className="rounded-xl border border-[#2B4266] bg-[#101A2B] p-6"
        >
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#19D7E7]">
                First-time setup
              </p>
              <h3 className="mt-1 font-display text-xl font-semibold text-[#EEF4FC]">
                Welcome to SentinelKey AI. Let&apos;s strengthen your digital security.
              </h3>
              <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[#8EA3C0]">
                Follow these quick steps to get started. Your account stores only non-sensitive security metadata—never raw passwords or recovery codes.
              </p>
            </div>
            {onCompleteOnboarding && (
              <button
                type="button"
                onClick={onCompleteOnboarding}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#1F314D] text-[#8EA3C0] transition-colors hover:bg-[#142238] hover:text-[#EEF4FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF]"
                aria-label="Dismiss onboarding guide"
                title="Dismiss onboarding guide"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-lg border border-[#1F314D] bg-[#142238] p-4">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#32D583]/15 text-[#32D583]">
                <ShieldCheck className="h-4 w-4" aria-hidden="true" />
              </div>
              <p className="mt-3 text-sm font-semibold text-[#EEF4FC]">1. Privacy-first model</p>
              <p className="mt-1 text-xs leading-relaxed text-[#8EA3C0]">
                Passwords stay in browser memory only. You choose what metadata to track.
              </p>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('accounts')}
              className="group rounded-lg border border-[#1F314D] bg-[#142238] p-4 text-left transition-colors hover:border-[#2B4266] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF]"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#3987FF]/15 text-[#3987FF]">
                <Users className="h-4 w-4" aria-hidden="true" />
              </div>
              <p className="mt-3 flex items-center gap-1 text-sm font-semibold text-[#EEF4FC]">
                2. Add an account
                <ArrowRight className="h-3.5 w-3.5 text-[#8EA3C0] transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#8EA3C0]">
                Record MFA status, reuse, and importance—or load a sample scenario.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('analyzer')}
              className="group rounded-lg border border-[#1F314D] bg-[#142238] p-4 text-left transition-colors hover:border-[#2B4266] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF]"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#19D7E7]/15 text-[#19D7E7]">
                <KeyRound className="h-4 w-4" aria-hidden="true" />
              </div>
              <p className="mt-3 flex items-center gap-1 text-sm font-semibold text-[#EEF4FC]">
                3. Test a password
                <ArrowRight className="h-3.5 w-3.5 text-[#8EA3C0] transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#8EA3C0]">
                Inspect weak patterns locally with optional k-anonymity breach checks.
              </p>
            </button>

            <button
              type="button"
              onClick={() => onNavigate('risk-lab')}
              className="group rounded-lg border border-[#1F314D] bg-[#142238] p-4 text-left transition-colors hover:border-[#2B4266] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF]"
            >
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#865CFF]/15 text-[#865CFF]">
                <Bot className="h-4 w-4" aria-hidden="true" />
              </div>
              <p className="mt-3 flex items-center gap-1 text-sm font-semibold text-[#EEF4FC]">
                4. Simulate &amp; ask AI
                <ArrowRight className="h-3.5 w-3.5 text-[#8EA3C0] transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#8EA3C0]">
                Model security changes in Risk Lab and ask the Copilot for prioritized steps.
              </p>
            </button>
          </div>

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-[#1F314D] pt-4">
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onNavigate('accounts')}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#3987FF] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2E78EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF]"
              >
                Add First Account
              </button>
              <button
                type="button"
                onClick={() => onLoadScenario('student')}
                className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#2B4266] px-4 py-2 text-xs font-medium text-[#EEF4FC] transition-colors hover:bg-[#142238] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF]"
              >
                <FlaskConical className="h-3.5 w-3.5 text-[#19D7E7]" aria-hidden="true" />
                Load Synthetic Demo
              </button>
            </div>
            {onCompleteOnboarding && (
              <button
                type="button"
                onClick={onCompleteOnboarding}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium text-[#8EA3C0] transition-colors hover:bg-[#142238] hover:text-[#EEF4FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF]"
              >
                <CheckCircle2 className="h-3.5 w-3.5 text-[#32D583]" aria-hidden="true" />
                Mark guide complete
              </button>
            )}
          </div>
        </section>
      )}

      {/* Synthetic data transparency strip */}
      <div className="flex flex-col gap-3 rounded-xl border border-[#1F314D] bg-[#101A2B] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0">
          <p className="text-sm font-medium text-[#EEF4FC]">
            {activeScenario
              ? `Demonstration mode · ${DEMO_SCENARIO_LIST.find((s) => s.id === activeScenario)?.name ?? 'Synthetic data'}`
              : 'User-entered security inventory'}
          </p>
          <p className="mt-0.5 text-xs text-[#8EA3C0]">
            SentinelKey AI evaluates only the metadata you enter here and cannot inspect private third-party accounts directly.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {DEMO_SCENARIO_LIST.map((scenario) => (
            <button
              key={scenario.id}
              type="button"
              onClick={() => onLoadScenario(scenario.id)}
              className={`min-h-[36px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF] ${
                activeScenario === scenario.id
                  ? 'bg-[#3987FF] text-white'
                  : 'border border-[#1F314D] bg-[#142238] text-[#8EA3C0] hover:border-[#2B4266] hover:text-[#EEF4FC]'
              }`}
            >
              {scenario.id === 'student'
                ? 'Student'
                : scenario.id === 'personal'
                  ? 'Personal'
                  : 'Exposure Drill'}
            </button>
          ))}
          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#1F314D] bg-transparent px-3 py-1.5 text-xs font-medium text-[#8EA3C0] transition-colors hover:bg-[#142238] hover:text-[#EEF4FC] whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Demo
          </button>
        </div>
      </div>

      {/* Empty state if user cleared all accounts */}
      {snapshot.totalAccounts === 0 ? (
        <div className="rounded-xl border border-[#1F314D] bg-[#142238] px-6 py-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-[#3987FF]/15 text-[#19D7E7]">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-xl font-semibold text-[#EEF4FC]">No accounts in your inventory yet</h2>
          <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-[#8EA3C0]">
            Add non-sensitive account metadata to calculate your Protection Score, or load one of the synthetic demonstration scenarios above.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('accounts')}
              className="min-h-[42px] rounded-lg bg-[#3987FF] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2E78EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF]"
            >
              Add First Account
            </button>
            <button
              type="button"
              onClick={() => onLoadScenario('student')}
              className="min-h-[42px] rounded-lg border border-[#2B4266] px-5 py-2.5 text-sm font-medium text-[#EEF4FC] transition-colors hover:bg-[#182A45] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF]"
            >
              Load Student Demo
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Focal row: Circular Protection Score + 4-metric grid */}
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
            <section className="flex flex-col justify-between rounded-xl border border-[#1F314D] bg-[#142238] p-6 xl:col-span-5">
              <div>
                <h2 className="text-lg font-semibold text-[#EEF4FC]">Overall Protection Score</h2>
                <p className="mt-1 text-xs text-[#8EA3C0]">
                  Weighted by account criticality · Deterministic risk model (not a breach probability)
                </p>
              </div>
              <div className="my-6 flex flex-col items-center gap-6 sm:flex-row">
                <ScoreGauge
                  score={snapshot.overallProtectionScore}
                  size={158}
                  strokeWidth={12}
                  sublabel="out of 100"
                />
                <div className="min-w-0 flex-1 space-y-3 text-center sm:text-left">
                  <div>
                    <p className="text-xs text-[#8EA3C0]">Security posture</p>
                    <p className="mt-0.5 text-base font-semibold text-[#EEF4FC]">
                      {snapshot.postureLabel}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-[#8EA3C0]">Hardening progress</p>
                    <p className="mt-0.5 font-mono text-sm text-[#EEF4FC] tabular-nums">
                      {securedAccounts} of {snapshot.totalAccounts} accounts at Low or Moderate risk ({improvementPercent}%)
                    </p>
                    <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-[#080D19]">
                      <div
                        className="h-full rounded-full bg-[#19D7E7] transition-all duration-300"
                        style={{ width: `${improvementPercent}%` }}
                      />
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-[#1F314D]">
                <button
                  type="button"
                  onClick={() => onNavigate('copilot')}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg bg-[#3987FF] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#2E78EE] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF]"
                >
                  Ask Security Copilot
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('risk-lab')}
                  className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#2B4266] px-4 py-2 text-sm font-medium text-[#EEF4FC] transition-colors hover:bg-[#182A45] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF]"
                >
                  Open Risk Lab
                </button>
              </div>
            </section>

            <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:col-span-7">
              <div className="rounded-xl border border-[#1F314D] bg-[#142238] p-5">
                <p className="text-xs font-medium text-[#8EA3C0]">Monitored accounts</p>
                <p className="mt-2 font-mono text-3xl font-semibold text-[#EEF4FC] tabular-nums">
                  {snapshot.totalAccounts}
                </p>
                <p className="mt-2 text-xs text-[#8EA3C0]">
                  <span className={snapshot.attentionCount > 0 ? 'text-[#F5B942] font-medium' : 'text-[#32D583] font-medium'}>
                    {snapshot.attentionCount} requiring attention
                  </span>{' '}
                  · {snapshot.totalAccounts - snapshot.attentionCount} stable
                </p>
              </div>

              <div className="rounded-xl border border-[#1F314D] bg-[#142238] p-5">
                <p className="text-xs font-medium text-[#8EA3C0]">MFA adoption</p>
                <p className="mt-2 font-mono text-3xl font-semibold text-[#EEF4FC] tabular-nums">
                  {snapshot.mfaAdoptionPercent}%
                </p>
                <p className="mt-2 text-xs text-[#8EA3C0]">
                  {snapshot.mfaEnabledCount} of {snapshot.totalAccounts} enabled ·{' '}
                  {snapshot.totalAccounts - snapshot.mfaEnabledCount} missing
                </p>
              </div>

              <div className="rounded-xl border border-[#1F314D] bg-[#142238] p-5">
                <p className="text-xs font-medium text-[#8EA3C0]">Weak or reused passwords</p>
                <p className="mt-2 font-mono text-3xl font-semibold text-[#EEF4FC] tabular-nums">
                  {snapshot.weakPasswordCount}
                </p>
                <p className="mt-2 text-xs text-[#8EA3C0]">
                  {snapshot.reusedCount} reused · {snapshot.breachedCount} breached indicator(s)
                </p>
              </div>

              <div className="rounded-xl border border-[#1F314D] bg-[#142238] p-5">
                <p className="text-xs font-medium text-[#8EA3C0]">Breach &amp; suspicious alerts</p>
                <p
                  className={`mt-2 font-mono text-3xl font-semibold tabular-nums ${
                    snapshot.breachedCount + snapshot.suspiciousCount > 0
                      ? 'text-[#F15B72]'
                      : 'text-[#32D583]'
                  }`}
                >
                  {snapshot.breachedCount + snapshot.suspiciousCount}
                </p>
                <p className="mt-2 text-xs text-[#8EA3C0]">
                  {snapshot.breachedCount} breached · {snapshot.suspiciousCount} suspicious login(s)
                </p>
              </div>
            </section>
          </div>

          {/* Analytics row: Risk Distribution & Account Risk Comparison */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="rounded-xl border border-[#1F314D] bg-[#142238] p-6 lg:col-span-5">
              <h3 className="text-base font-semibold text-[#EEF4FC]">Risk Distribution</h3>
              <p className="mt-1 text-xs text-[#8EA3C0]">
                Accounts grouped by deterministic local risk score
              </p>

              {/* Stacked bar */}
              <div className="mt-5 flex h-4 w-full overflow-hidden rounded-full bg-[#080D19]">
                {distributionEntries.map((entry) =>
                  entry.count > 0 ? (
                    <div
                      key={entry.label}
                      style={{
                        width: `${(entry.count / totalForBar) * 100}%`,
                        backgroundColor: entry.color,
                      }}
                      title={`${entry.label}: ${entry.count}`}
                      className="h-full transition-all duration-300"
                    />
                  ) : null
                )}
              </div>

              <div className="mt-5 divide-y divide-[#1F314D]">
                {distributionEntries.map((entry) => (
                  <div key={entry.label} className="flex items-center justify-between py-2.5 text-sm">
                    <span className="flex items-center gap-2.5 text-[#EEF4FC]">
                      <span
                        className="h-2.5 w-2.5 rounded-sm shrink-0"
                        style={{ backgroundColor: entry.color }}
                        aria-hidden="true"
                      />
                      {entry.label} risk
                    </span>
                    <span className="font-mono text-sm text-[#8EA3C0] tabular-nums">
                      {entry.count} ({Math.round((entry.count / totalForBar) * 100)}%)
                    </span>
                  </div>
                ))}
              </div>
            </section>

            <section className="rounded-xl border border-[#1F314D] bg-[#142238] p-6 lg:col-span-7">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-[#EEF4FC]">Account Risk Comparison</h3>
                  <p className="mt-1 text-xs text-[#8EA3C0]">
                    Higher bars indicate greater exposure requiring earlier remediation
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('accounts')}
                  className="text-xs font-medium text-[#19D7E7] transition-colors hover:text-[#EEF4FC] whitespace-nowrap shrink-0"
                >
                  Manage all
                </button>
              </div>

              <div className="mt-5 space-y-3.5">
                {sortedByRisk.map((acc) => {
                  const style = SEVERITY_STYLES[acc.riskLevel] ?? SEVERITY_STYLES.Low;
                  return (
                    <div key={acc.accountId} className="space-y-1.5">
                      <div className="flex items-center justify-between gap-3 text-sm">
                        <div className="min-w-0 truncate">
                          <span className="font-medium text-[#EEF4FC]">{acc.alias}</span>
                          <span className="ml-2 text-xs text-[#8EA3C0]">
                            {acc.category} · {acc.criticality}
                          </span>
                        </div>
                        <span className={`font-mono text-xs font-medium shrink-0 tabular-nums ${style.text}`}>
                          {acc.riskLevel} · {acc.riskScore}/100
                        </span>
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#080D19]">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${style.bar}`}
                          style={{ width: `${Math.max(4, acc.riskScore)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          </div>

          {/* Priority Recommendations + Recent Activity */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <section className="rounded-xl border border-[#1F314D] bg-[#142238] p-6 lg:col-span-7">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-semibold text-[#EEF4FC]">Priority Recommendations</h3>
                  <p className="mt-1 text-xs text-[#8EA3C0]">
                    Ranked by risk impact multiplied by account criticality
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('analyzer')}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#19D7E7] hover:text-[#EEF4FC] whitespace-nowrap shrink-0"
                >
                  <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
                  Test a password
                </button>
              </div>

              {snapshot.recommendations.length === 0 ? (
                <div className="mt-5 flex items-center gap-3 py-6 text-sm text-[#32D583]">
                  <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>All monitored accounts look strong. Maintain quarterly device and session checkups.</span>
                </div>
              ) : (
                <ul className="mt-4 divide-y divide-[#1F314D]">
                  {snapshot.recommendations.slice(0, 5).map((rec) => {
                    const icon =
                      rec.severity === 'Critical' ? (
                        <ShieldAlert className="h-4.5 w-4.5 shrink-0 text-[#F15B72]" aria-hidden="true" />
                      ) : (
                        <AlertTriangle className="h-4.5 w-4.5 shrink-0 text-[#F5B942]" aria-hidden="true" />
                      );
                    const textTone =
                      rec.severity === 'Critical'
                        ? 'text-[#F15B72]'
                        : rec.severity === 'High'
                          ? 'text-[#F5B942]'
                          : 'text-[#19D7E7]';

                    return (
                      <li key={rec.id} className="flex items-start gap-3 py-3.5">
                        <div className="mt-0.5">{icon}</div>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                            <p className="text-sm font-medium text-[#EEF4FC]">{rec.title}</p>
                            <span className={`text-xs font-medium ${textTone}`}>{rec.severity}</span>
                            <span className="text-xs text-[#8EA3C0]">· {rec.criticality} importance</span>
                          </div>
                          <p className="mt-1 text-xs leading-relaxed text-[#8EA3C0]">{rec.actionLabel}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() => onNavigate('accounts')}
                          className="shrink-0 rounded-lg border border-[#1F314D] px-2.5 py-1.5 text-xs font-medium text-[#EEF4FC] transition-colors hover:bg-[#182A45] whitespace-nowrap"
                        >
                          Review
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>

            <section className="rounded-xl border border-[#1F314D] bg-[#142238] p-6 lg:col-span-5">
              <h3 className="text-base font-semibold text-[#EEF4FC]">Recent Security Activity</h3>
              <p className="mt-1 text-xs text-[#8EA3C0]">Local assessment log (no passwords recorded)</p>

              {activity.length === 0 ? (
                <p className="mt-5 text-sm text-[#8EA3C0]">No recent assessment activity yet.</p>
              ) : (
                <ul className="mt-4 divide-y divide-[#1F314D]">
                  {activity.slice(0, 6).map((evt) => {
                    const timeStr = (() => {
                      const d = new Date(evt.timestamp);
                      return Number.isNaN(d.getTime())
                        ? ''
                        : d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
                    })();
                    return (
                      <li key={evt.id} className="py-3">
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-sm font-medium text-[#EEF4FC] truncate">{evt.action}</p>
                          {timeStr && (
                            <span className="font-mono text-[11px] text-[#8EA3C0] shrink-0 tabular-nums">
                              {timeStr}
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 text-xs leading-relaxed text-[#8EA3C0]">{evt.detail}</p>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </div>
        </>
      )}
    </div>
  );
}
