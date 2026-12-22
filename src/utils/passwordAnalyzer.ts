import { ZxcvbnFactory } from '@zxcvbn-ts/core';
import * as zxcvbnCommonPackage from '@zxcvbn-ts/language-common';
import * as zxcvbnEnPackage from '@zxcvbn-ts/language-en';
import type {
  PasswordAnalysisResult,
  PasswordClassification,
  PasswordMatchDetail,
} from '../types/security';

let zxcvbnInstance: ZxcvbnFactory | null = null;

function getZxcvbnEngine(): ZxcvbnFactory {
  if (!zxcvbnInstance) {
    zxcvbnInstance = new ZxcvbnFactory({
      translations: zxcvbnEnPackage.translations,
      graphs: zxcvbnCommonPackage.adjacencyGraphs,
      dictionary: {
        ...zxcvbnCommonPackage.dictionary,
        ...zxcvbnEnPackage.dictionary,
      },
    });
  }
  return zxcvbnInstance;
}

const SCORE_TO_CLASSIFICATION: Record<0 | 1 | 2 | 3 | 4, PasswordClassification> = {
  0: 'Very Weak',
  1: 'Weak',
  2: 'Fair',
  3: 'Strong',
  4: 'Very Strong',
};

const SCORE_TO_DIFFICULTY: Record<0 | 1 | 2 | 3 | 4, string> = {
  0: 'Very low resistance to automated guessing',
  1: 'Low resistance to dictionary or rule-based guessing',
  2: 'Moderate resistance; consider increasing length or randomness',
  3: 'Good resistance for unique single-account use',
  4: 'High resistance under typical offline and online guessing models',
};

function mapSequenceLabel(pattern: string, l33t?: boolean, reversed?: boolean): string {
  switch (pattern) {
    case 'dictionary':
      if (l33t) return 'Common word with character substitutions';
      if (reversed) return 'Reversed dictionary or common word';
      return 'Common password or dictionary word';
    case 'spatial':
      return 'Keyboard walk pattern';
    case 'repeat':
      return 'Repeated characters or pattern';
    case 'sequence':
      return 'Predictable character or digit sequence';
    case 'date':
      return 'Date or year pattern';
    case 'regex':
      return 'Predictable formatting pattern';
    case 'bruteforce':
      return 'Short or unstructured segment';
    default:
      return 'Predictable pattern detected';
  }
}

function mapSequenceSeverity(
  pattern: string,
  tokenLength: number,
  guessesLog10: number
): PasswordMatchDetail['severity'] {
  if (pattern === 'dictionary' && guessesLog10 < 5) return 'Critical';
  if (pattern === 'repeat' || pattern === 'spatial') return tokenLength >= 4 ? 'High' : 'Medium';
  if (pattern === 'dictionary' || pattern === 'date' || pattern === 'sequence') {
    return guessesLog10 < 7 ? 'High' : 'Medium';
  }
  return 'Info';
}

function mapSequenceNote(pattern: string, l33t?: boolean): string {
  switch (pattern) {
    case 'dictionary':
      return l33t
        ? 'Predictable swaps like "@" for "a" or "0" for "o" are automatically reversed by guessing tools.'
        : 'Common words and leaked passwords are tried early in automated dictionary attacks.';
    case 'spatial':
      return 'Adjacent keyboard keys are built directly into modern password-cracking rule sets.';
    case 'repeat':
      return 'Repeating characters or short chunks sharply lowers unpredictability.';
    case 'sequence':
      return 'Sequential runs (like "abc" or "4567") add very little guessing resistance.';
    case 'date':
      return 'Years and calendar dates are easy for automated tools to test—especially with words.';
    case 'regex':
      return 'Common structural templates reduce the real search space.';
    default:
      return 'Short segments contribute less guessing resistance than longer random inputs.';
  }
}

function formatEstimateLabel(value: string | number): string {
  if (typeof value === 'string' && value.trim()) return value.trim();
  return 'unknown';
}

/**
 * Calibrates a 0–100 display score from zxcvbn-ts guessesLog10 so it tracks
 * realistic strength tiers without overestimating predictable inputs.
 *   log10 <= 3  (~1k guesses)   ->  0–18  (Very Weak)
 *   log10 6     (~1M guesses)   ->  35    (Weak)
 *   log10 8     (~100M guesses) ->  50    (Fair)
 *   log10 10    (~10B guesses)  ->  68    (Strong)
 *   log10 14+   (~100T guesses) ->  90–100 (Very Strong)
 */
function scoreFromGuessesLog10(guessesLog10: number, zxcvbnScore: 0 | 1 | 2 | 3 | 4): number {
  const clamped = Math.max(0, guessesLog10);
  const raw = Math.round(Math.min(100, (clamped / 14.5) * 100));
  if (zxcvbnScore === 0) return Math.min(raw, 22);
  if (zxcvbnScore === 1) return Math.max(20, Math.min(raw, 42));
  if (zxcvbnScore === 2) return Math.max(40, Math.min(raw, 62));
  if (zxcvbnScore === 3) return Math.max(60, Math.min(raw, 82));
  return Math.max(82, raw);
}

/**
 * Local browser-side password strength estimation powered by zxcvbn-ts.
 * Runs exclusively in browser memory; inputs are never transmitted or saved.
 */
export function analyzePassword(password: string): PasswordAnalysisResult {
  if (!password) {
    return {
      isEmpty: true,
      score: 0,
      zxcvbnScore: 0,
      guessesLog10: 0,
      classification: 'Very Weak',
      length: 0,
      effectiveLength: 0,
      hasUnicode: false,
      hasWhitespace: false,
      estimatedEntropyBits: 0,
      guessingDifficultyLabel: 'Not evaluated',
      offlineEstimateNote: 'Enter a password or passphrase to analyze locally in your browser.',
      onlineEstimateNote: 'Your input stays strictly in browser memory and is never saved.',
      warning: '',
      matches: [],
      positives: [],
      recommendations: [
        'Use a unique passphrase of 4 or more random words, or at least 15–16 random characters.',
        'Store unique passwords in a reputable password manager so you never have to memorize them.',
        'Enable multi-factor authentication (MFA) or passkeys wherever supported.',
      ],
      engine: 'zxcvbn-ts',
    };
  }

  const chars = [...password];
  const length = chars.length;
  const hasUnicode = /[^\x00-\x7F]/.test(password);
  const hasWhitespace = /\s/.test(password);

  const result = getZxcvbnEngine().check(password);
  const zScore = result.score as 0 | 1 | 2 | 3 | 4;
  const guessesLog10 = Number.isFinite(result.guessesLog10) ? result.guessesLog10 : 0;
  // Convert base-10 guess logarithm to equivalent bits of guessing resistance (log2(guesses))
  const estimatedEntropyBits = Math.max(0, Math.round(guessesLog10 * Math.LOG2E * Math.LN10 * 10) / 10);

  // Extract non-bruteforce pattern matches from zxcvbn-ts sequence breakdown
  const matches: PasswordMatchDetail[] = [];
  const seenLabels = new Set<string>();
  let redundantRepeatChars = 0;

  for (const seq of result.sequence ?? []) {
    if (seq.pattern === 'repeat') {
      const tokenLen = [...seq.token].length;
      if (tokenLen > 2) redundantRepeatChars += tokenLen - 2;
    }
    if (seq.pattern === 'bruteforce' && length >= 10 && zScore >= 3) {
      continue;
    }
    const label = mapSequenceLabel(
      seq.pattern,
      'l33t' in seq ? Boolean(seq.l33t) : false,
      'reversed' in seq ? Boolean(seq.reversed) : false
    );
    const key = `${label}:${seq.pattern}`;
    if (seenLabels.has(key)) continue;
    seenLabels.add(key);

    matches.push({
      pattern: seq.pattern,
      label,
      note: mapSequenceNote(seq.pattern, 'l33t' in seq ? Boolean(seq.l33t) : false),
      severity: mapSequenceSeverity(seq.pattern, [...seq.token].length, guessesLog10),
    });
  }

  const effectiveLength = Math.max(1, length - Math.round(redundantRepeatChars * 0.85));
  const score = scoreFromGuessesLog10(guessesLog10, zScore);
  const classification = SCORE_TO_CLASSIFICATION[zScore];
  const guessingDifficultyLabel = SCORE_TO_DIFFICULTY[zScore];

  const positives: string[] = [];
  if (length >= 16) {
    positives.push(`Strong length (${length} characters) increases guessing cost substantially.`);
  } else if (length >= 12) {
    positives.push(`Good baseline length (${length} characters); 16+ is recommended for critical accounts.`);
  }
  if (hasWhitespace && length >= 14) {
    positives.push('Spaces are supported and help build memorable multi-word passphrases.');
  }
  if (hasUnicode) {
    positives.push('Includes Unicode characters outside basic ASCII.');
  }
  if (matches.length === 0 && zScore >= 3) {
    positives.push('No common words, repeats, keyboard walks, sequences, or dates were matched by zxcvbn-ts.');
  }

  const warning = result.feedback?.warning ?? '';
  const recommendations: string[] = [];
  if (warning) recommendations.push(warning);
  for (const suggestion of result.feedback?.suggestions ?? []) {
    if (suggestion && !recommendations.includes(suggestion)) {
      recommendations.push(suggestion);
    }
  }
  if (length < 15 && zScore < 4) {
    recommendations.push(
      'Increase length to 15+ characters (or 4+ unrelated random words). Length adds more protection than symbol rules.'
    );
  }
  if (!recommendations.some((r) => r.toLowerCase().includes('unique'))) {
    recommendations.push('Use a unique password for every account, saved in a trusted password manager.');
  }
  if (zScore >= 3) {
    recommendations.push(
      'No password alone guarantees safety—pair this with phishing-resistant MFA or a passkey.'
    );
  }

  const offlineSlow = formatEstimateLabel(result.crackTimes?.offlineSlowHashingXPerSecond?.display);
  const onlineThrottled = formatEstimateLabel(result.crackTimes?.onlineThrottlingXPerHour?.display);

  const offlineEstimateNote = `Illustrative slow-hash offline estimate (~10k guesses/s, zxcvbn-ts): ${offlineSlow}. This is a model estimate—not a guaranteed cracking time or claim of unbreakability.`;
  const onlineEstimateNote = `Illustrative rate-limited online estimate (~100 guesses/hr, zxcvbn-ts): ${onlineThrottled}. Lockouts and MFA further reduce online guessing risk.`;

  return {
    isEmpty: false,
    score,
    zxcvbnScore: zScore,
    guessesLog10: Math.round(guessesLog10 * 100) / 100,
    classification,
    length,
    effectiveLength,
    hasUnicode,
    hasWhitespace,
    estimatedEntropyBits,
    guessingDifficultyLabel,
    offlineEstimateNote,
    onlineEstimateNote,
    warning,
    matches: matches.slice(0, 6),
    positives: positives.slice(0, 4),
    recommendations: recommendations.slice(0, 4),
    engine: 'zxcvbn-ts',
  };
}
