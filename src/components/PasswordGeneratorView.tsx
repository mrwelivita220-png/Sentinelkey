import { useCallback, useEffect, useMemo, useState } from 'react';
import { Check, Copy, RefreshCw, ShieldCheck } from 'lucide-react';
import { analyzePassword } from '../utils/passwordAnalyzer';
import {
  WORD_LIST_SIZE,
  computePassphraseEntropy,
  computeRandomPasswordEntropy,
  generatePassphrase,
  generateRandomPassword,
} from '../utils/passwordGenerator';

interface PasswordGeneratorViewProps {
  onToast: (title: string, description?: string, tone?: 'success' | 'info' | 'warning') => void;
  onActivity: (action: string, detail: string, type: 'info' | 'improved') => void;
}

export function PasswordGeneratorView({ onToast, onActivity }: PasswordGeneratorViewProps) {
  const [mode, setMode] = useState<'random' | 'passphrase'>('random');
  const [length, setLength] = useState(20);
  const [includeUpper, setIncludeUpper] = useState(true);
  const [includeLower, setIncludeLower] = useState(true);
  const [includeDigits, setIncludeDigits] = useState(true);
  const [includeSymbols, setIncludeSymbols] = useState(true);
  const [avoidAmbiguous, setAvoidAmbiguous] = useState(true);

  const [wordCount, setWordCount] = useState(5);
  const [separator, setSeparator] = useState<'-' | '.' | '_' | ' '>('-');
  const [capitalize, setCapitalize] = useState(false);
  const [addNumber, setAddNumber] = useState(true);

  const [generated, setGenerated] = useState('');
  const [copied, setCopied] = useState(false);

  const regenerate = useCallback(() => {
    try {
      const next =
        mode === 'random'
          ? generateRandomPassword({
              length,
              includeUpper,
              includeLower,
              includeDigits,
              includeSymbols,
              avoidAmbiguous,
            })
          : generatePassphrase({
              wordCount,
              separator,
              capitalize,
              addNumber,
            });
      setGenerated(next);
      setCopied(false);
    } catch {
      onToast(
        'Secure generator unavailable',
        'Your browser environment does not expose crypto.getRandomValues().',
        'warning'
      );
    }
  }, [
    mode,
    length,
    includeUpper,
    includeLower,
    includeDigits,
    includeSymbols,
    avoidAmbiguous,
    wordCount,
    separator,
    capitalize,
    addNumber,
    onToast,
  ]);

  useEffect(() => {
    regenerate();
  }, [regenerate]);

  const analysis = useMemo(() => analyzePassword(generated), [generated]);

  const handleCopy = async () => {
    if (!generated) return;
    try {
      await navigator.clipboard.writeText(generated);
      setCopied(true);
      onToast(
        'Copied to clipboard',
        'SentinelKey AI does not save generated passwords. Store it in your password manager.',
        'success'
      );
      onActivity(
        'Generated credential copied',
        `A ${mode === 'random' ? `${length}-character random password` : `${wordCount}-word passphrase`} was created locally.`,
        'info'
      );
      setTimeout(() => setCopied(false), 2200);
    } catch {
      onToast('Clipboard unavailable', 'Select the text manually to copy it safely.', 'warning');
    }
  };

  const entropyDetails = useMemo(
    () =>
      mode === 'random'
        ? computeRandomPasswordEntropy({
            length,
            includeUpper,
            includeLower,
            includeDigits,
            includeSymbols,
            avoidAmbiguous,
          })
        : computePassphraseEntropy({
            wordCount,
            separator,
            capitalize,
            addNumber,
          }),
    [
      mode,
      length,
      includeUpper,
      includeLower,
      includeDigits,
      includeSymbols,
      avoidAmbiguous,
      wordCount,
      separator,
      capitalize,
      addNumber,
    ]
  );

  const strengthColor =
    analysis.classification === 'Very Strong'
      ? 'text-[#32D583]'
      : analysis.classification === 'Strong'
        ? 'text-[#19D7E7]'
        : analysis.classification === 'Fair'
          ? 'text-[#3987FF]'
          : analysis.classification === 'Weak'
            ? 'text-[#F5B942]'
            : 'text-[#F15B72]';

  return (
    <div className="sk-view-enter grid grid-cols-1 gap-6 xl:grid-cols-12">
      <section className="rounded-xl border border-[#1F314D] bg-[#142238] p-6 xl:col-span-7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#EEF4FC]">Cryptographically Secure Generator</h2>
            <p className="mt-1 text-xs text-[#8EA3C0]">
              Uses browser CSPRNG (crypto.getRandomValues) exclusively. Never stored automatically.
            </p>
          </div>

          {/* Mode segmented control */}
          <div className="inline-flex rounded-lg border border-[#1F314D] bg-[#101A2B] p-1 self-start">
            <button
              type="button"
              onClick={() => setMode('random')}
              className={`min-h-[34px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'random'
                  ? 'bg-[#3987FF] text-white'
                  : 'text-[#8EA3C0] hover:text-[#EEF4FC]'
              }`}
            >
              Random Password
            </button>
            <button
              type="button"
              onClick={() => setMode('passphrase')}
              className={`min-h-[34px] rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                mode === 'passphrase'
                  ? 'bg-[#3987FF] text-white'
                  : 'text-[#8EA3C0] hover:text-[#EEF4FC]'
              }`}
            >
              Passphrase
            </button>
          </div>
        </div>

        {/* Output area */}
        <div className="mt-5 rounded-xl border border-[#2B4266] bg-[#080D19] p-5">
          <p className="break-all font-mono text-lg font-medium leading-relaxed text-[#EEF4FC] select-all sm:text-xl">
            {generated}
          </p>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-[#1F314D]">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs">
              <span className={`font-semibold ${strengthColor}`}>{analysis.classification}</span>
              <span className="text-[#8EA3C0]">·</span>
              <span className="font-mono text-[#EEF4FC] tabular-nums">
                {entropyDetails.entropyBits} bits generator entropy
              </span>
              <span className="text-[#8EA3C0]">·</span>
              <span className="font-mono text-[#8EA3C0] tabular-nums">
                zxcvbn-ts: {analysis.score}/100 ({analysis.estimatedEntropyBits} bits)
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={regenerate}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#2B4266] px-3.5 py-2 text-xs font-medium text-[#EEF4FC] transition-colors hover:bg-[#142238] whitespace-nowrap"
              >
                <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                Generate New
              </button>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#3987FF] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#2E78EE] whitespace-nowrap"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                    Copied
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copy
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Configuration options */}
        {mode === 'random' ? (
          <div className="mt-6 space-y-5">
            <div>
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="pw-length" className="font-medium text-[#EEF4FC]">
                  Password length
                </label>
                <span className="font-mono text-sm text-[#19D7E7] tabular-nums">{length} characters</span>
              </div>
              <input
                id="pw-length"
                type="range"
                min={12}
                max={48}
                value={length}
                onChange={(e) => setLength(Number(e.target.value))}
                className="mt-2.5 w-full accent-[#3987FF]"
              />
              <div className="mt-1 flex justify-between font-mono text-[11px] text-[#8EA3C0]">
                <span>12</span>
                <span>24</span>
                <span>36</span>
                <span>48</span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                { label: 'Uppercase (A–Z)', checked: includeUpper, onChange: setIncludeUpper },
                { label: 'Lowercase (a–z)', checked: includeLower, onChange: setIncludeLower },
                { label: 'Digits (0–9)', checked: includeDigits, onChange: setIncludeDigits },
                { label: 'Symbols (!@#$...)', checked: includeSymbols, onChange: setIncludeSymbols },
                {
                  label: 'Avoid look-alike characters (O, 0, l, 1)',
                  checked: avoidAmbiguous,
                  onChange: setAvoidAmbiguous,
                },
              ].map((opt) => (
                <label
                  key={opt.label}
                  className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border border-[#1F314D] bg-[#101A2B] px-3.5 py-2.5 text-sm text-[#EEF4FC]"
                >
                  <input
                    type="checkbox"
                    checked={opt.checked}
                    onChange={(e) => opt.onChange(e.target.checked)}
                    className="h-4 w-4 rounded border-[#2B4266] bg-[#080D19] accent-[#3987FF]"
                  />
                  <span>{opt.label}</span>
                </label>
              ))}
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            <div>
              <div className="flex items-center justify-between text-sm">
                <label htmlFor="pp-words" className="font-medium text-[#EEF4FC]">
                  Word count
                </label>
                <span className="font-mono text-sm text-[#19D7E7] tabular-nums">{wordCount} words</span>
              </div>
              <input
                id="pp-words"
                type="range"
                min={4}
                max={8}
                value={wordCount}
                onChange={(e) => setWordCount(Number(e.target.value))}
                className="mt-2.5 w-full accent-[#3987FF]"
              />
              <div className="mt-1 flex justify-between font-mono text-[11px] text-[#8EA3C0]">
                <span>4</span>
                <span>5</span>
                <span>6</span>
                <span>7</span>
                <span>8</span>
              </div>
            </div>

            <div>
              <p className="text-sm font-medium text-[#EEF4FC]">Word separator</p>
              <div className="mt-2 flex flex-wrap gap-2">
                {(
                  [
                    { label: 'Hyphen ( - )', value: '-' },
                    { label: 'Dot ( . )', value: '.' },
                    { label: 'Underscore ( _ )', value: '_' },
                    { label: 'Space', value: ' ' },
                  ] as const
                ).map((sep) => (
                  <button
                    key={sep.value}
                    type="button"
                    onClick={() => setSeparator(sep.value)}
                    className={`min-h-[40px] rounded-lg border px-3.5 py-2 text-xs font-medium transition-colors ${
                      separator === sep.value
                        ? 'border-[#3987FF] bg-[#3987FF] text-white'
                        : 'border-[#1F314D] bg-[#101A2B] text-[#8EA3C0] hover:text-[#EEF4FC]'
                    }`}
                  >
                    {sep.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border border-[#1F314D] bg-[#101A2B] px-3.5 py-2.5 text-sm text-[#EEF4FC]">
                <input
                  type="checkbox"
                  checked={capitalize}
                  onChange={(e) => setCapitalize(e.target.checked)}
                  className="h-4 w-4 accent-[#3987FF]"
                />
                <span>Capitalize words</span>
              </label>
              <label className="flex min-h-[44px] cursor-pointer items-center gap-3 rounded-lg border border-[#1F314D] bg-[#101A2B] px-3.5 py-2.5 text-sm text-[#EEF4FC]">
                <input
                  type="checkbox"
                  checked={addNumber}
                  onChange={(e) => setAddNumber(e.target.checked)}
                  className="h-4 w-4 accent-[#3987FF]"
                />
                <span>Include random 2-digit number</span>
              </label>
            </div>
          </div>
        )}
      </section>

      <section className="space-y-4 rounded-xl border border-[#1F314D] bg-[#142238] p-6 xl:col-span-5">
        <div className="flex items-start gap-3">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#32D583]/15 text-[#32D583]">
            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h3 className="text-base font-semibold text-[#EEF4FC]">Why long, unique passwords work</h3>
            <p className="mt-1 text-xs leading-relaxed text-[#8EA3C0]">
              Each additional random character or word multiplies the number of guesses an attacker must try—stopping both dictionary guessing and credential stuffing across breached sites.
            </p>
          </div>
        </div>

        <div className="space-y-3 border-t border-[#1F314D] pt-4 text-xs leading-relaxed text-[#8EA3C0]">
          <div className="rounded-lg bg-[#101A2B] p-3.5">
            <p className="font-medium text-[#EEF4FC]">Combinatorial entropy model</p>
            <p className="mt-1 font-mono text-[11px] text-[#19D7E7]">{entropyDetails.description}</p>
            <p className="mt-1 text-[11px] text-[#8EA3C0]">{entropyDetails.selectionModel}</p>
          </div>
          <p>
            <strong className="font-medium text-[#EEF4FC]">Two complementary metrics:</strong>{' '}
            Generator entropy measures the theoretical search space of the chosen options (word list size N = {WORD_LIST_SIZE} unique words). <span className="font-mono text-[#EEF4FC]">zxcvbn-ts</span> independently scores the specific output against dictionary and pattern rules.
          </p>
          <p>
            <strong className="font-medium text-[#EEF4FC]">Immediate evaluation:</strong>{' '}
            {analysis.offlineEstimateNote}
          </p>
          <p>
            <strong className="font-medium text-[#EEF4FC]">No auto-storage:</strong> Generated passwords exist solely inside this view until copied or regenerated. Always save real credentials in a trusted password manager.
          </p>
          <p>
            <strong className="font-medium text-[#EEF4FC]">Random vs. Passphrase:</strong> Random 20+ character strings excel inside password managers, while 5–6 word passphrases are ideal for a master vault password or device unlock you type by hand.
          </p>
        </div>
      </section>
    </div>
  );
}
