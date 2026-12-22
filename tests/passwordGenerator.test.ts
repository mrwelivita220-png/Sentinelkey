import assert from 'node:assert/strict';
import test from 'node:test';
import {
  WORD_LIST,
  WORD_LIST_SIZE,
  computePassphraseEntropy,
  computeRandomPasswordEntropy,
  generatePassphrase,
  generateRandomPassword,
  secureRandomInt,
} from '../src/utils/passwordGenerator';

test('WORD_LIST is deduplicated and non-trivial', () => {
  assert.equal(new Set(WORD_LIST).size, WORD_LIST_SIZE);
  assert.ok(WORD_LIST_SIZE >= 350, `Expected at least 350 unique words, got ${WORD_LIST_SIZE}`);
});

test('secureRandomInt stays strictly within [0, maxExclusive)', () => {
  for (let i = 0; i < 200; i++) {
    const val = secureRandomInt(17);
    assert.ok(Number.isInteger(val));
    assert.ok(val >= 0 && val < 17);
  }
  assert.throws(() => secureRandomInt(0));
  assert.throws(() => secureRandomInt(-5));
});

test('computePassphraseEntropy matches exact without-replacement ordered math', () => {
  const k = 5;
  const N = WORD_LIST_SIZE;

  const withoutNum = computePassphraseEntropy({
    wordCount: k,
    separator: '-',
    capitalize: false,
    addNumber: false,
  });

  let expectedWordsOnly = 0;
  for (let i = 0; i < k; i++) expectedWordsOnly += Math.log2(N - i);
  assert.equal(withoutNum.entropyBits, Math.round(expectedWordsOnly * 10) / 10);

  const withCap = computePassphraseEntropy({
    wordCount: k,
    separator: '-',
    capitalize: true,
    addNumber: false,
  });
  assert.equal(withCap.entropyBits, withoutNum.entropyBits, 'Deterministic capitalization adds 0 bits');

  const withNum = computePassphraseEntropy({
    wordCount: k,
    separator: '-',
    capitalize: false,
    addNumber: true,
  });
  const expectedWithNum = expectedWordsOnly + Math.log2(90) + Math.log2(k);
  assert.equal(withNum.entropyBits, Math.round(expectedWithNum * 10) / 10);
});

test('computeRandomPasswordEntropy matches length * log2(poolSize)', () => {
  const opts = {
    length: 20,
    includeUpper: true,
    includeLower: true,
    includeDigits: true,
    includeSymbols: false,
    avoidAmbiguous: true,
  };
  // 25 lower + 24 upper + 8 digits = 57
  const details = computeRandomPasswordEntropy(opts);
  const expected = Math.round(20 * Math.log2(57) * 10) / 10;
  assert.equal(details.entropyBits, expected);
});

test('generateRandomPassword honors length and selected pools', () => {
  const pw = generateRandomPassword({
    length: 24,
    includeUpper: true,
    includeLower: true,
    includeDigits: true,
    includeSymbols: true,
    avoidAmbiguous: true,
  });
  assert.equal(pw.length, 24);
  assert.match(pw, /[a-z]/);
  assert.match(pw, /[A-Z]/);
  assert.match(pw, /[2-9]/);
  assert.match(pw, /[!@#$%^&*\-_=+?.]/);
  assert.doesNotMatch(pw, /[O0l1I]/);
});

test('generatePassphrase emits k distinct words and optional 2-digit number', () => {
  const phrase = generatePassphrase({
    wordCount: 5,
    separator: '-',
    capitalize: true,
    addNumber: true,
  });
  const parts = phrase.split('-');
  assert.equal(parts.length, 5);
  const baseWords = parts.map((p) => p.replace(/\d{2}$/, '').toLowerCase());
  assert.equal(new Set(baseWords).size, 5, 'Words must be sampled without replacement');
  const withDigits = parts.filter((p) => /\d{2}$/.test(p));
  assert.equal(withDigits.length, 1);
  const num = Number.parseInt(withDigits[0].slice(-2), 10);
  assert.ok(num >= 10 && num <= 99);
});
