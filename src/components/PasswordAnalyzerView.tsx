import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  Link2,
  Loader2,
  Lock,
  SearchCheck,
  ShieldAlert,
  ShieldCheck,
  WifiOff,
  XCircle,
} from 'lucide-react';
import type {
  AccountRecord,
  BreachAccountStatus,
  BreachCheckState,
} from '../types/security';
import { checkPasswordBreach } from '../utils/breachChecker';
import { analyzePassword } from '../utils/passwordAnalyzer';

interface PasswordAnalyzerViewProps {
  accounts?: AccountRecord[];
  onLinkBreachResult?: (accountId: string, status: BreachAccountStatus) => void;
  onActivity: (action: string, detail: string, type: 'info' | 'warning' | 'improved') => void;
}

const SAMPLE_PASSWORDS = [
  { label: 'Common weak', value: 'password123' },
  { label: 'Pattern + year', value: 'Summer2025!' },
  { label: 'Keyboard walk', value: 'qwerty12345' },
  { label: 'Strong passphrase', value: 'lantern harbor quartz velvet' },
];

export function PasswordAnalyzerView({
  accounts = [],
  onLinkBreachResult,
  onActivity,
}: PasswordAnalyzerViewProps) {
  // Password lives exclusively in local component memory; never persisted or logged.
  const [password, setPassword] = useState('');
  const [visible, setVisible] = useState(false);
  const [breachState, setBreachState] = useState<BreachCheckState>({ status: 'idle' });
  const [optInAcknowledged, setOptInAcknowledged] = useState(false);
  const [selectedAccountId, setSelectedAccountId] = useState('');
  const [linkedAccountId, setLinkedAccountId] = useState<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const analysis = useMemo(() => analyzePassword(password), [password]);

  // Reset breach result and abort any in-flight lookup whenever password changes
  useEffect(() => {
    abortRef.current?.abort();
    abortRef.current = null;
    setBreachState({ status: 'idle' });
    setLinkedAccountId(null);
  }, [password]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  useEffect(() => {
    if (selectedAccountId && !accounts.some((a) => a.id === selectedAccountId)) {
      setSelectedAccountId('');
    }
  }, [accounts, selectedAccountId]);

  const classStyles = {
    'Very Weak': { text: 'text-[#F15B72]', bar: 'bg-[#F15B72]', segments: 1 },
    Weak: { text: 'text-[#F5B942]', bar: 'bg-[#F5B942]', segments: 2 },
    Fair: { text: 'text-[#3987FF]', bar: 'bg-[#3987FF]', segments: 3 },
    Strong: { text: 'text-[#19D7E7]', bar: 'bg-[#19D7E7]', segments: 4 },
    'Very Strong': { text: 'text-[#32D583]', bar: 'bg-[#32D583]', segments: 5 },
  }[analysis.classification];

  const handleRunBreachCheck = async () => {
    if (!password || breachState.status === 'checking') return;
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;

    setLinkedAccountId(null);
    setBreachState({ status: 'checking', prefix: '•••••' });
    const result = await checkPasswordBreach(password, { signal: controller.signal });
    if (abortRef.current !== controller) return;
    abortRef.current = null;
    setBreachState(result);

    // Log ONLY the generic status—never the password or prefix
    if (result.status === 'found') {
      onActivity(
        'Breach check detected exposure',
        'An optional k-anonymity lookup found a match in public breach records.',
        'warning'
      );
    } else if (result.status === 'not-found') {
      onActivity(
        'Breach check completed',
        'An optional k-anonymity lookup found no match in public breach records.',
        'improved'
      );
    } else if (result.status === 'unavailable') {
      onActivity(
        'Breach check unavailable',
        'External range lookup could not be completed; local analysis remained active.',
        'info'
      );
    }
  };

  const handleCancelBreachCheck = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
  };

  const linkableBreachStatus: BreachAccountStatus | null =
    breachState.status === 'found'
      ? 'Compromised'
      : breachState.status === 'not-found'
        ? 'No match found'
        : breachState.status === 'unavailable'
          ? 'Check unavailable'
          : null;

  const handleLinkToAccount = () => {
    if (!onLinkBreachResult || !linkableBreachStatus || !selectedAccountId) return;
    onLinkBreachResult(selectedAccountId, linkableBreachStatus);
    setLinkedAccountId(selectedAccountId);
  };

  return (
    <div className="sk-view-enter space-y-6">
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Main analyzer panel */}
        <section className="rounded-xl border border-[#1F314D] bg-[#142238] p-6 xl:col-span-7">
          <div className="flex flex-col gap-1">
            <h2 className="text-lg font-semibold text-[#EEF4FC]">Local Password Evaluation</h2>
            <p className="text-xs leading-relaxed text-[#8EA3C0]">
              Runs completely inside your browser memory using{' '}
              <span className="font-mono text-[#EEF4FC]">zxcvbn-ts</span> (dictionary, keyboard-walk, repeat, sequence, substitution, and date detection). Inputs are never saved, logged, or sent to any AI model.
            </p>
          </div>

          {/* Input control */}
          <div className="mt-5">
            <label htmlFor="sk-password-input" className="block text-xs font-medium text-[#8EA3C0]">
              Password or passphrase to analyze
            </label>
            <div className="relative mt-2">
              <input
                id="sk-password-input"
                type={visible ? 'text' : 'password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Type or paste a sample password (spaces and Unicode supported)"
                autoComplete="off"
                spellCheck={false}
                className="min-h-[48px] w-full rounded-lg border border-[#2B4266] bg-[#080D19] py-3 pr-24 pl-4 font-mono text-sm text-[#EEF4FC] placeholder:font-sans placeholder:text-[#8EA3C0]/60 focus:border-[#3987FF] focus:outline-none focus:ring-2 focus:ring-[#3987FF]/30"
              />
              <div className="absolute inset-y-0 right-2 flex items-center gap-1">
                {password && (
                  <button
                    type="button"
                    onClick={() => setPassword('')}
                    className="rounded-md px-2 py-1 text-xs font-medium text-[#8EA3C0] transition-colors hover:bg-[#142238] hover:text-[#EEF4FC]"
                    aria-label="Clear password field"
                  >
                    Clear
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setVisible((prev) => !prev)}
                  className="flex h-9 w-9 items-center justify-center rounded-md text-[#8EA3C0] transition-colors hover:bg-[#142238] hover:text-[#EEF4FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF]"
                  aria-label={visible ? 'Hide password' : 'Show password'}
                >
                  {visible ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
                </button>
              </div>
            </div>

            {/* Synthetic test presets */}
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#8EA3C0]">Try synthetic sample:</span>
              {SAMPLE_PASSWORDS.map((sample) => (
                <button
                  key={sample.label}
                  type="button"
                  onClick={() => setPassword(sample.value)}
                  className="rounded-md border border-[#1F314D] bg-[#101A2B] px-2.5 py-1 text-xs font-medium text-[#8EA3C0] transition-colors hover:border-[#2B4266] hover:text-[#EEF4FC]"
                >
                  {sample.label}
                </button>
              ))}
            </div>
          </div>

          {/* 5-segment strength bar aligned with zxcvbn-ts score 0..4 */}
          <div className="mt-6 pt-5 border-t border-[#1F314D]">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <p className="text-xs text-[#8EA3C0]">Strength classification (zxcvbn-ts)</p>
                <p
                  className={`mt-0.5 text-2xl font-semibold ${
                    analysis.isEmpty ? 'text-[#8EA3C0]' : classStyles.text
                  }`}
                >
                  {analysis.isEmpty ? 'Waiting for input' : analysis.classification}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-[#8EA3C0]">Resistance score</p>
                <p className="font-mono text-2xl font-semibold text-[#EEF4FC] tabular-nums">
                  {analysis.score}
                  <span className="text-sm font-normal text-[#8EA3C0]">/100</span>
                </p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-5 gap-2" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((seg) => (
                <div
                  key={seg}
                  className={`h-2.5 rounded-full transition-colors duration-200 ${
                    !analysis.isEmpty && seg <= classStyles.segments
                      ? classStyles.bar
                      : 'bg-[#080D19]'
                  }`}
                />
              ))}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
              <div>
                <p className="text-[11px] text-[#8EA3C0]">Length (chars)</p>
                <p className="mt-0.5 font-mono text-sm font-medium text-[#EEF4FC] tabular-nums">
                  {analysis.length}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#8EA3C0]">Effective length</p>
                <p className="mt-0.5 font-mono text-sm font-medium text-[#EEF4FC] tabular-nums">
                  {analysis.effectiveLength}
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#8EA3C0]">Guess resistance</p>
                <p className="mt-0.5 font-mono text-sm font-medium text-[#EEF4FC] tabular-nums">
                  {analysis.estimatedEntropyBits} bits
                </p>
              </div>
              <div>
                <p className="text-[11px] text-[#8EA3C0]">Unicode / spaces</p>
                <p className="mt-0.5 font-mono text-sm font-medium text-[#EEF4FC]">
                  {analysis.hasUnicode ? 'Yes' : 'No'} / {analysis.hasWhitespace ? 'Yes' : 'No'}
                </p>
              </div>
            </div>
          </div>

          {/* Primary zxcvbn warning if present */}
          {!analysis.isEmpty && analysis.warning && (
            <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-[#F5B942]/40 bg-[#F5B942]/10 p-3.5 text-xs text-[#F5B942]">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="leading-relaxed">{analysis.warning}</span>
            </div>
          )}

          {/* Guessing difficulty framing */}
          <div className="mt-5 rounded-lg bg-[#101A2B] p-4">
            <p className="text-xs font-medium text-[#EEF4FC]">
              Guessing difficulty: {analysis.guessingDifficultyLabel}
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-[#8EA3C0]">
              {analysis.offlineEstimateNote}
            </p>
            <p className="mt-1 text-xs leading-relaxed text-[#8EA3C0]">
              {analysis.onlineEstimateNote}
            </p>
          </div>

          {/* Detected patterns & positive signals */}
          {!analysis.isEmpty && (
            <div className="mt-6 grid grid-cols-1 gap-6 pt-5 border-t border-[#1F314D] sm:grid-cols-2">
              <div>
                <h3 className="text-sm font-semibold text-[#EEF4FC]">Detected Weaknesses</h3>
                {analysis.matches.length === 0 ? (
                  <p className="mt-2.5 flex items-start gap-2 text-xs leading-relaxed text-[#32D583]">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    No common words, repeats, keyboard walks, sequences, or dates detected.
                  </p>
                ) : (
                  <ul className="mt-2.5 space-y-3">
                    {analysis.matches.map((match, idx) => (
                      <li key={`${match.label}-${idx}`} className="flex items-start gap-2 text-xs">
                        <AlertTriangle
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            match.severity === 'Critical' ? 'text-[#F15B72]' : 'text-[#F5B942]'
                          }`}
                          aria-hidden="true"
                        />
                        <div>
                          <p className="font-medium text-[#EEF4FC]">
                            {match.label}{' '}
                            <span className="font-mono text-[#8EA3C0]">({match.severity})</span>
                          </p>
                          <p className="mt-0.5 leading-relaxed text-[#8EA3C0]">{match.note}</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-[#EEF4FC]">Positive Signals &amp; Guidance</h3>
                <ul className="mt-2.5 space-y-2.5">
                  {analysis.positives.map((pos, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs text-[#32D583]">
                      <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span className="leading-relaxed text-[#EEF4FC]/90">{pos}</span>
                    </li>
                  ))}
                  {analysis.recommendations.map((rec, idx) => (
                    <li key={`rec-${idx}`} className="flex items-start gap-2 text-xs text-[#8EA3C0]">
                      <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#19D7E7]" aria-hidden="true" />
                      <span className="leading-relaxed">{rec}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </section>

        {/* Opt-in Breach Check (HIBP k-Anonymity) */}
        <section className="flex flex-col justify-between rounded-xl border border-[#1F314D] bg-[#142238] p-6 xl:col-span-5">
          <div>
            <h2 className="text-lg font-semibold text-[#EEF4FC]">Optional Breach Corpus Check</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#8EA3C0]">
              Live lookup against Have I Been Pwned Pwned Passwords with k-anonymity range search. This check never runs automatically—only when you explicitly opt in below.
            </p>

            {/* Privacy protocol breakdown */}
            <ol className="mt-5 space-y-2.5 border-t border-[#1F314D] pt-4 text-xs text-[#8EA3C0]">
              <li className="flex gap-2.5">
                <span className="font-mono text-[#19D7E7] shrink-0">01</span>
                <span>Your browser hashes the password locally with Web Crypto SHA-1 (used solely because the HIBP API protocol requires it).</span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-mono text-[#19D7E7] shrink-0">02</span>
                <span>Only the first 5 hex characters are sent to api.pwnedpasswords.com/range/&#123;prefix&#125;.</span>
              </li>
              <li className="flex gap-2.5">
                <span className="font-mono text-[#19D7E7] shrink-0">03</span>
                <span>Matching suffixes are compared locally on your device. Your full hash and password never leave the browser.</span>
              </li>
            </ol>

            {/* Opt-in checkbox */}
            <label className="mt-5 flex min-h-[44px] cursor-pointer items-start gap-3 rounded-lg border border-[#1F314D] bg-[#101A2B] p-3 text-xs text-[#EEF4FC]">
              <input
                type="checkbox"
                checked={optInAcknowledged}
                onChange={(e) => setOptInAcknowledged(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#2B4266] bg-[#080D19] accent-[#3987FF]"
              />
              <span className="leading-relaxed">
                I understand only a 5-character SHA-1 prefix will be sent to Have I Been Pwned to perform this live lookup.
              </span>
            </label>

            <div className="mt-4 flex gap-2">
              <button
                type="button"
                disabled={!password || !optInAcknowledged || breachState.status === 'checking'}
                onClick={handleRunBreachCheck}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-lg bg-[#3987FF] px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#2E78EE] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#3987FF]"
              >
                {breachState.status === 'checking' ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                    Checking prefix...
                  </>
                ) : (
                  <>
                    <SearchCheck className="h-4 w-4" aria-hidden="true" />
                    Check Breach Database
                  </>
                )}
              </button>

              {breachState.status === 'checking' && (
                <button
                  type="button"
                  onClick={handleCancelBreachCheck}
                  className="inline-flex min-h-[44px] items-center justify-center rounded-lg border border-[#2B4266] px-4 py-2.5 text-xs font-medium text-[#EEF4FC] transition-colors hover:bg-[#101A2B]"
                >
                  Cancel
                </button>
              )}
            </div>

            {/* Result display */}
            <div className="mt-5">
              {breachState.status === 'idle' && (
                <div className="rounded-lg bg-[#101A2B] p-4 text-xs leading-relaxed text-[#8EA3C0]">
                  Enter a password, confirm the opt-in checkbox above, and click Check Breach Database to screen against known exposed passwords.
                </div>
              )}

              {breachState.status === 'not-found' && (
                <div className="rounded-lg border border-[#32D583]/40 bg-[#32D583]/10 p-4">
                  <div className="flex items-start gap-2.5">
                    <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#32D583]" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-[#EEF4FC]">No match found in breach corpus</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#8EA3C0]">
                        No matching suffix was found for prefix{' '}
                        <span className="font-mono text-[#EEF4FC]">{breachState.prefix}</span>{' '}
                        (checked at {breachState.checkedAt}). Still ensure it is unique and long.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {breachState.status === 'found' && (
                <div className="rounded-lg border border-[#F15B72]/50 bg-[#F15B72]/10 p-4">
                  <div className="flex items-start gap-2.5">
                    <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-[#F15B72]" aria-hidden="true" />
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#EEF4FC]">
                        Compromised: found in data breaches ({breachState.count.toLocaleString()} times)
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[#EEF4FC]/85">
                        Matched locally via 5-character prefix{' '}
                        <span className="font-mono">{breachState.prefix}</span>. Recommended actions:
                      </p>
                      <ul className="mt-2.5 space-y-1.5 text-xs text-[#EEF4FC]/90">
                        <li className="flex items-start gap-2">
                          <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F15B72]" aria-hidden="true" />
                          Stop using this password immediately.
                        </li>
                        <li className="flex items-start gap-2">
                          <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F15B72]" aria-hidden="true" />
                          Change it on the affected service right away.
                        </li>
                        <li className="flex items-start gap-2">
                          <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F15B72]" aria-hidden="true" />
                          Replace it on every other site where it was reused.
                        </li>
                        <li className="flex items-start gap-2">
                          <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#F15B72]" aria-hidden="true" />
                          Enable MFA and review active signed-in sessions.
                        </li>
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              {breachState.status === 'unavailable' && (
                <div className="rounded-lg border border-[#F5B942]/40 bg-[#F5B942]/10 p-4">
                  <div className="flex items-start gap-2.5">
                    <WifiOff className="mt-0.5 h-5 w-5 shrink-0 text-[#F5B942]" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-semibold text-[#EEF4FC]">Check unavailable</p>
                      <p className="mt-1 text-xs leading-relaxed text-[#8EA3C0]">
                        {breachState.message}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Optional status linking to an account entry — stores only status label + timestamp */}
              {linkableBreachStatus && onLinkBreachResult && accounts.length > 0 && (
                <div className="mt-4 rounded-lg border border-[#1F314D] bg-[#101A2B] p-4">
                  <p className="flex items-center gap-1.5 text-xs font-semibold text-[#EEF4FC]">
                    <Link2 className="h-3.5 w-3.5 text-[#19D7E7]" aria-hidden="true" />
                    Update account breach status (optional)
                  </p>
                  <p className="mt-1 text-[11px] leading-relaxed text-[#8EA3C0]">
                    Records only the status &ldquo;{linkableBreachStatus}&rdquo; and timestamp—never the password, prefix, or hash.
                  </p>
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <select
                      value={selectedAccountId}
                      onChange={(e) => {
                        setSelectedAccountId(e.target.value);
                        setLinkedAccountId(null);
                      }}
                      aria-label="Select account to update breach status"
                      className="min-h-[38px] flex-1 rounded-lg border border-[#2B4266] bg-[#080D19] px-3 py-1.5 text-xs text-[#EEF4FC] focus:border-[#3987FF] focus:outline-none"
                    >
                      <option value="">Choose an account alias...</option>
                      {accounts.map((acc) => (
                        <option key={acc.id} value={acc.id}>
                          {acc.alias} ({acc.category})
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={!selectedAccountId}
                      onClick={handleLinkToAccount}
                      className="min-h-[38px] rounded-lg border border-[#2B4266] bg-[#142238] px-3.5 py-1.5 text-xs font-medium text-[#EEF4FC] transition-colors hover:border-[#3987FF] hover:bg-[#182A45] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap"
                    >
                      Link Status
                    </button>
                  </div>
                  {linkedAccountId && (
                    <p className="mt-2 text-[11px] text-[#32D583]">
                      Updated status to &ldquo;{linkableBreachStatus}&rdquo; without storing the password or hash.
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          <p className="mt-6 border-t border-[#1F314D] pt-4 text-xs leading-relaxed text-[#8EA3C0]">
            Modern NIST &amp; OWASP note: Uppercase letters, digits, and special symbols are not mandatory when using a long, unpredictable, unique passphrase.
          </p>
        </section>
      </div>
    </div>
  );
}
