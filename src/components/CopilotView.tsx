import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Bot,
  ChevronDown,
  ChevronUp,
  Eye,
  Loader2,
  Send,
  ShieldCheck,
} from 'lucide-react';
import type {
  AccountRecord,
  AIAdviceResponse,
  CopilotMessage,
  SecurityAssessmentSnapshot,
} from '../types/security';
import { auth } from '../firebase';
import {
  AI_PRIVACY_DISCLOSURE,
  PREDEFINED_QUESTION_INTENTS,
  buildSanitizedCopilotPayload,
  inspectAndRedactQuestion,
  isPresetQuestion,
} from '../utils/aiPrivacy';
import { generateLocalAdvice } from '../utils/localAdvisor';

interface CopilotViewProps {
  accounts: AccountRecord[];
  snapshot: SecurityAssessmentSnapshot;
  aiConfigured: boolean | null;
  aiModel: string | null;
  demoMode?: boolean;
  onActivity: (action: string, detail: string, type: 'info' | 'improved' | 'warning') => void;
}

function validateClientAdvice(raw: unknown): AIAdviceResponse | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  if (typeof obj.securitySummary !== 'string' || !obj.securitySummary.trim()) return null;
  if (!Array.isArray(obj.topPriorityActions) || obj.topPriorityActions.length === 0) return null;

  return {
    securitySummary: obj.securitySummary,
    mainRiskFactors: Array.isArray(obj.mainRiskFactors)
      ? obj.mainRiskFactors.filter((x): x is string => typeof x === 'string')
      : [],
    topPriorityActions: obj.topPriorityActions
      .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
      .slice(0, 3)
      .map((item) => ({
        title: typeof item.title === 'string' ? item.title : 'Recommended Action',
        priority:
          item.priority === 'Critical' ||
          item.priority === 'High' ||
          item.priority === 'Medium' ||
          item.priority === 'Low'
            ? item.priority
            : 'High',
        explanation: typeof item.explanation === 'string' ? item.explanation : '',
        steps: Array.isArray(item.steps)
          ? item.steps.filter((s): s is string => typeof s === 'string')
          : [],
      })),
    protectionImprovements: Array.isArray(obj.protectionImprovements)
      ? obj.protectionImprovements.filter((x): x is string => typeof x === 'string')
      : [],
    securityReferences: Array.isArray(obj.securityReferences)
      ? obj.securityReferences
          .filter((x): x is Record<string, unknown> => Boolean(x && typeof x === 'object'))
          .map((ref) => ({
            title: typeof ref.title === 'string' ? ref.title : 'Reference',
            detail: typeof ref.detail === 'string' ? ref.detail : '',
          }))
      : [],
  };
}

export function CopilotView({
  accounts,
  snapshot,
  aiConfigured,
  aiModel,
  demoMode = false,
  onActivity,
}: CopilotViewProps) {
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPayload, setShowPayload] = useState(false);
  const [customConsent, setCustomConsent] = useState(false);
  const [localOnlyMode, setLocalOnlyMode] = useState(demoMode);
  const [errorBanner, setErrorBanner] = useState('');
  const [history, setHistory] = useState<CopilotMessage[]>([]);

  const effectiveLocalOnly = demoMode || localOnlyMode;
  const inspection = useMemo(() => inspectAndRedactQuestion(question), [question]);
  const currentIsPreset = useMemo(() => isPresetQuestion(question), [question]);

  const previewPayload = useMemo(
    () =>
      buildSanitizedCopilotPayload(
        question.trim() || 'What should I fix first?',
        accounts,
        snapshot,
        { customQuestionConsent: currentIsPreset || customConsent }
      ),
    [question, accounts, snapshot, currentIsPreset, customConsent]
  );

  const pushLocalAdviceMessage = (cleaned: string, reason: string) => {
    const fallbackAdvice = generateLocalAdvice(cleaned, snapshot);
    setHistory((prev) => [
      {
        id: `msg-${Date.now()}`,
        question: inspection.hasSensitivePatterns ? inspection.sanitized : cleaned,
        source: 'local-advisor',
        fallbackReason: reason,
        createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        advice: fallbackAdvice,
      },
      ...prev,
    ]);
    setQuestion('');
    onActivity(
      'Local Advisor consulted',
      'Generated deterministic prioritized recommendations strictly inside browser memory.',
      'info'
    );
  };

  const askCopilot = async (rawPrompt: string, options?: { forceLocal?: boolean }) => {
    const cleaned = rawPrompt.trim();
    if (cleaned.length < 3 || loading) {
      setErrorBanner('Enter a question of at least 3 characters.');
      return;
    }

    const isPreset = isPresetQuestion(cleaned);
    const useLocalOnly = Boolean(options?.forceLocal) || effectiveLocalOnly;

    if (!useLocalOnly && !isPreset && !customConsent) {
      setErrorBanner(
        'Check the consent box below to send a custom question to the AI provider, choose a preset prompt, or switch to Local Advisor Only.'
      );
      return;
    }

    setErrorBanner('');
    setLoading(true);

    const inspected = inspectAndRedactQuestion(cleaned);

    if (useLocalOnly) {
      pushLocalAdviceMessage(
        cleaned,
        demoMode
          ? 'Demonstration Mode runs Local Advisor strictly in your browser (no live AI API calls without signing in).'
          : 'Local Advisor Only mode active—no prompt or account snapshot left your browser.'
      );
      setLoading(false);
      return;
    }

    const sanitized = buildSanitizedCopilotPayload(cleaned, accounts, snapshot, {
      customQuestionConsent: isPreset || customConsent,
      redactQuestion: true,
    });

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      const currentUser = auth.currentUser;
      if (!currentUser) {
        pushLocalAdviceMessage(
          cleaned,
          'Sign in with a verified email account to access live Gemini AI recommendations. Showing Local Advisor guidance.'
        );
        setLoading(false);
        return;
      }

      const token = await currentUser.getIdToken();
      if (!token) {
        pushLocalAdviceMessage(
          cleaned,
          'Could not obtain a fresh authentication token. Showing Local Advisor guidance.'
        );
        setLoading(false);
        return;
      }
      headers.Authorization = `Bearer ${token}`;

      const response = await fetch('/api/ai-advice', {
        method: 'POST',
        headers,
        body: JSON.stringify(sanitized),
      });

      const data = await response.json().catch(() => null);

      if (response.ok && data?.source === 'gemini') {
        const validated = validateClientAdvice(data.advice);
        if (validated) {
          const msg: CopilotMessage = {
            id: `msg-${Date.now()}`,
            question: inspected.hasSensitivePatterns ? inspected.sanitized : cleaned,
            source: 'gemini',
            model: typeof data.model === 'string' ? data.model : aiModel,
            createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
            advice: validated,
          };
          setHistory((prev) => [msg, ...prev]);
          setQuestion('');
          onActivity(
            'AI Security Copilot consulted',
            'Received structured recommendations using an anonymized posture summary.',
            'info'
          );
          setLoading(false);
          return;
        }
      }

      if (response.status === 400 && (data?.code === 'INVALID_INPUT' || data?.code === 'CONSENT_REQUIRED')) {
        setErrorBanner(
          typeof data.error === 'string'
            ? data.error
            : 'Please rephrase your question without personal details or confirm consent.'
        );
        setLoading(false);
        return;
      }

      if (response.status === 401 || response.status === 403 || response.status === 429) {
        const authReason =
          response.status === 429
            ? 'Rate limit reached for AI requests. Showing deterministic Local Advisor guidance.'
            : response.status === 403
              ? 'Email verification is required for live AI requests. Showing Local Advisor guidance.'
              : 'Your session token could not be verified. Showing Local Advisor guidance.';
        pushLocalAdviceMessage(cleaned, typeof data?.error === 'string' ? data.error : authReason);
        setLoading(false);
        return;
      }

      const reason =
        typeof data?.reason === 'string'
          ? data.reason
          : typeof data?.error === 'string'
            ? data.error
            : 'Live AI endpoint unavailable. Showing deterministic Local Advisor guidance.';

      const validatedServerFallback =
        data?.source === 'local-advisor' ? validateClientAdvice(data.advice) : null;
      const fallbackAdvice = validatedServerFallback ?? generateLocalAdvice(cleaned, snapshot);
      setHistory((prev) => [
        {
          id: `msg-${Date.now()}`,
          question: inspected.hasSensitivePatterns ? inspected.sanitized : cleaned,
          source: 'local-advisor',
          fallbackReason: reason,
          createdAt: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
          advice: fallbackAdvice,
        },
        ...prev,
      ]);
      setQuestion('');
      onActivity(
        'Local Advisor consulted',
        'Generated deterministic prioritized recommendations (live AI unavailable).',
        'info'
      );
    } catch {
      pushLocalAdviceMessage(
        cleaned,
        'Network request could not reach /api/ai-advice. Using Local Advisor mode.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="sk-view-enter space-y-6">
      {/* Status & Prompt panel */}
      <section className="rounded-xl border border-[#1F314D] bg-[#142238] p-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#EEF4FC]">AI Security Copilot</h2>
            <p className="mt-1 text-xs leading-relaxed text-[#8EA3C0]">
              Explains findings from your local risk engine in clear language. Advisory only—the local risk engine remains authoritative for all Protection Scores.
            </p>
          </div>
          <div className="shrink-0 text-xs sm:text-right">
            <p className="font-medium text-[#EEF4FC]">
              {demoMode
                ? 'Mode: Local Advisor (Demo)'
                : effectiveLocalOnly
                  ? 'Mode: Local Advisor Only'
                  : aiConfigured === null
                    ? 'Checking connection...'
                    : aiConfigured
                      ? 'Connected: Live Gemini AI'
                      : 'Mode: Local Advisor Fallback'}
            </p>
            <p className="mt-0.5 text-[#8EA3C0]">
              {!effectiveLocalOnly && aiConfigured && aiModel
                ? `Model: ${aiModel}`
                : 'Deterministic local recommendation engine'}
            </p>
          </div>
        </div>

        {/* Prominent privacy disclosure */}
        <div className="mt-4 rounded-lg border border-[#1F314D] bg-[#101A2B] p-3.5 text-xs leading-relaxed text-[#8EA3C0]">
          <p>{AI_PRIVACY_DISCLOSURE}</p>
          {!demoMode && (
            <label className="mt-2.5 inline-flex cursor-pointer items-center gap-2 text-[#EEF4FC]">
              <input
                type="checkbox"
                checked={localOnlyMode}
                onChange={(e) => setLocalOnlyMode(e.target.checked)}
                className="h-4 w-4 rounded border-[#2B4266] bg-[#080D19] accent-[#32D583]"
              />
              <span>Use Local Advisor Only (keep everything strictly inside this browser)</span>
            </label>
          )}
        </div>

        {/* Question input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            askCopilot(question);
          }}
          className="mt-5"
        >
          <label htmlFor="copilot-input" className="sr-only">
            Ask a cybersecurity question
          </label>
          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              id="copilot-input"
              type="text"
              maxLength={500}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ask why your score is low, what to fix first, or how to protect an account..."
              className="min-h-[46px] flex-1 rounded-lg border border-[#2B4266] bg-[#080D19] px-4 py-2.5 text-sm text-[#EEF4FC] placeholder:text-[#8EA3C0]/65 focus:border-[#865CFF] focus:outline-none focus:ring-2 focus:ring-[#865CFF]/30"
            />
            <button
              type="submit"
              disabled={loading || question.trim().length < 3}
              className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-lg bg-[#865CFF] px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-[#774DF2] disabled:cursor-not-allowed disabled:opacity-45 whitespace-nowrap shrink-0"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Send className="h-4 w-4" aria-hidden="true" />
                  {effectiveLocalOnly ? 'Ask Local Advisor' : 'Ask Copilot'}
                </>
              )}
            </button>
          </div>

          {/* Live sensitive-pattern warning (best-effort) */}
          {inspection.hasSensitivePatterns && (
            <div className="mt-3 flex flex-col gap-2 rounded-lg border border-[#F5B942]/45 bg-[#F5B942]/10 p-3.5 text-xs text-[#F5B942] sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="leading-relaxed">
                  Possible sensitive data detected ({inspection.detectedLabels.join(', ')}). Patterns will be redacted on a best-effort basis before sending, but automated filtering cannot catch every secret.
                </span>
              </div>
              <button
                type="button"
                onClick={() => void askCopilot(question, { forceLocal: true })}
                className="shrink-0 rounded-md border border-[#F5B942]/50 bg-[#080D19]/60 px-3 py-1.5 text-xs font-medium text-[#EEF4FC] hover:bg-[#080D19]"
              >
                Use Local Advisor
              </button>
            </div>
          )}

          {/* Explicit consent checkbox for custom questions sent to AI provider */}
          {!effectiveLocalOnly && question.trim().length >= 3 && !currentIsPreset && (
            <label className="mt-3 flex cursor-pointer items-start gap-2.5 rounded-lg border border-[#1F314D] bg-[#101A2B] p-3 text-xs text-[#EEF4FC]">
              <input
                type="checkbox"
                checked={customConsent}
                onChange={(e) => setCustomConsent(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#2B4266] bg-[#080D19] accent-[#865CFF]"
              />
              <span className="leading-relaxed text-[#8EA3C0]">
                I confirm my custom question contains no real passwords, recovery codes, or personal credentials, and I consent to sending the sanitized payload previewed below to the configured AI provider.
              </span>
            </label>
          )}

          {errorBanner && <p className="mt-2 text-xs text-[#F15B72]">{errorBanner}</p>}
        </form>

        {/* Predefined safe question intents */}
        <div className="mt-4 flex flex-wrap gap-2">
          {PREDEFINED_QUESTION_INTENTS.map((intent) => (
            <button
              key={intent.id}
              type="button"
              disabled={loading}
              onClick={() => askCopilot(intent.prompt)}
              className="min-h-[34px] rounded-lg border border-[#1F314D] bg-[#101A2B] px-3 py-1.5 text-left text-xs text-[#8EA3C0] transition-colors hover:border-[#2B4266] hover:text-[#EEF4FC] disabled:opacity-50"
            >
              {intent.label}
            </button>
          ))}
        </div>

        {/* Inspect sanitized payload toggle */}
        <div className="mt-5 border-t border-[#1F314D] pt-4">
          <button
            type="button"
            onClick={() => setShowPayload((prev) => !prev)}
            className="inline-flex items-center gap-2 text-xs font-medium text-[#19D7E7] hover:text-[#EEF4FC]"
            aria-expanded={showPayload}
          >
            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
            {showPayload ? 'Hide sanitized payload preview' : 'Inspect exact anonymized payload sent to server'}
            {showPayload ? (
              <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            )}
          </button>
          {showPayload && (
            <div className="mt-3 rounded-lg border border-[#1F314D] bg-[#080D19] p-4">
              <p className="mb-2 text-xs text-[#8EA3C0]">
                Account aliases, emails, passwords, hashes, and tokens are stripped before leaving your browser. Only allowlisted fields below are transmitted:
              </p>
              <pre className="max-h-60 overflow-auto font-mono text-[11px] leading-relaxed text-[#19D7E7]">
                {JSON.stringify(previewPayload, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </section>

      {/* Loading skeleton */}
      {loading && (
        <div className="rounded-xl border border-[#1F314D] bg-[#142238] p-6" aria-live="polite">
          <div className="h-4 w-48 animate-pulse rounded bg-[#1F314D]" />
          <div className="mt-3 h-3 w-full animate-pulse rounded bg-[#1F314D]" />
          <div className="mt-2 h-3 w-4/5 animate-pulse rounded bg-[#1F314D]" />
          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-24 animate-pulse rounded-lg bg-[#101A2B]" />
            ))}
          </div>
        </div>
      )}

      {/* Empty guidance */}
      {history.length === 0 && !loading && (
        <div className="rounded-xl border border-[#1F314D] bg-[#101A2B] px-6 py-10 text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-[#865CFF]/15 text-[#865CFF]">
            <Bot className="h-5.5 w-5.5" aria-hidden="true" />
          </div>
          <h3 className="mt-3 text-base font-semibold text-[#EEF4FC]">Ready to review your posture</h3>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[#8EA3C0]">
            Select one of the suggested prompts above or ask your own question. Only anonymized security indicators (Protection Score: {snapshot.overallProtectionScore}/100 across {snapshot.totalAccounts} accounts) are evaluated.
          </p>
        </div>
      )}

      {/* Structured responses rendered strictly as safe text nodes */}
      {history.map((entry) => (
        <article
          key={entry.id}
          className="sk-view-enter rounded-xl border border-[#1F314D] bg-[#142238] p-6"
        >
          <div className="flex flex-col gap-2 border-b border-[#1F314D] pb-4 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-base font-semibold text-[#EEF4FC]">{entry.question}</p>
              <p className="mt-1 text-xs text-[#8EA3C0]">
                {entry.source === 'gemini'
                  ? `Generated by Gemini AI (${entry.model ?? 'gemini-helium'}) · ${entry.createdAt}`
                  : `Local Advisor Mode (deterministic fallback) · ${entry.createdAt}`}
              </p>
            </div>
            <span
              className={`shrink-0 text-xs font-medium ${
                entry.source === 'gemini' ? 'text-[#865CFF]' : 'text-[#F5B942]'
              }`}
            >
              {entry.source === 'gemini' ? 'Live AI response' : 'Local Advisor'}
            </span>
          </div>

          {entry.fallbackReason && (
            <p className="mt-3 rounded-lg bg-[#F5B942]/10 px-3.5 py-2.5 text-xs text-[#F5B942]">
              {entry.fallbackReason}
            </p>
          )}

          {/* Summary */}
          <div className="mt-5">
            <h3 className="text-sm font-semibold text-[#EEF4FC]">Security Summary</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-[#EEF4FC]/90">
              {entry.advice.securitySummary}
            </p>
          </div>

          {/* Main Risk Factors */}
          {entry.advice.mainRiskFactors.length > 0 && (
            <div className="mt-5 pt-4 border-t border-[#1F314D]">
              <h3 className="text-sm font-semibold text-[#EEF4FC]">Main Risk Factors</h3>
              <ul className="mt-2 space-y-1.5 text-xs leading-relaxed text-[#8EA3C0]">
                {entry.advice.mainRiskFactors.map((factor, idx) => (
                  <li key={idx} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[#F5B942]" aria-hidden="true" />
                    <span>{factor}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Top 3 Priority Actions */}
          <div className="mt-5 pt-4 border-t border-[#1F314D]">
            <h3 className="text-sm font-semibold text-[#EEF4FC]">Top Three Priority Actions</h3>
            <div className="mt-3 grid grid-cols-1 gap-4 lg:grid-cols-3">
              {entry.advice.topPriorityActions.map((action, idx) => {
                const pColor =
                  action.priority === 'Critical'
                    ? 'text-[#F15B72]'
                    : action.priority === 'High'
                      ? 'text-[#F5B942]'
                      : action.priority === 'Medium'
                        ? 'text-[#19D7E7]'
                        : 'text-[#32D583]';
                return (
                  <div key={idx} className="rounded-lg bg-[#101A2B] p-4">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-[#8EA3C0]">Action 0{idx + 1}</span>
                      <span className={`font-medium ${pColor}`}>{action.priority}</span>
                    </div>
                    <h4 className="mt-2 text-sm font-semibold text-[#EEF4FC]">{action.title}</h4>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#8EA3C0]">
                      {action.explanation}
                    </p>
                    {action.steps.length > 0 && (
                      <ol className="mt-3 space-y-1.5 border-t border-[#1F314D] pt-2.5 text-xs text-[#EEF4FC]/85">
                        {action.steps.map((step, sIdx) => (
                          <li key={sIdx} className="flex gap-2">
                            <span className="font-mono text-[#19D7E7] shrink-0">{sIdx + 1}.</span>
                            <span>{step}</span>
                          </li>
                        ))}
                      </ol>
                    )}
                  </div>
                );
              })}
            </div>
          </div>

          {/* Improvements & References */}
          <div className="mt-5 grid grid-cols-1 gap-6 border-t border-[#1F314D] pt-4 md:grid-cols-2">
            {entry.advice.protectionImprovements.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-[#EEF4FC]">Recommended Improvements</h3>
                <ul className="mt-2 space-y-1.5 text-xs text-[#8EA3C0]">
                  {entry.advice.protectionImprovements.map((imp, idx) => (
                    <li key={idx} className="flex items-start gap-2">
                      <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#32D583]" aria-hidden="true" />
                      <span className="leading-relaxed">{imp}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {entry.advice.securityReferences.length > 0 && (
              <div>
                <h3 className="text-sm font-semibold text-[#EEF4FC]">Security References</h3>
                <ul className="mt-2 space-y-2 text-xs">
                  {entry.advice.securityReferences.map((ref, idx) => (
                    <li key={idx}>
                      <p className="font-medium text-[#EEF4FC]">{ref.title}</p>
                      <p className="text-[#8EA3C0] leading-relaxed">{ref.detail}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </article>
      ))}
    </div>
  );
}
