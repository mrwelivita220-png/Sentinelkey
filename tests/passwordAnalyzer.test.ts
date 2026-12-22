import assert from 'node:assert/strict';
import test from 'node:test';
import { analyzePassword } from '../src/utils/passwordAnalyzer';

test('analyzePassword handles empty input cleanly', () => {
  const result = analyzePassword('');
  assert.equal(result.isEmpty, true);
  assert.equal(result.score, 0);
  assert.equal(result.classification, 'Very Weak');
  assert.equal(result.engine, 'zxcvbn-ts');
});

test('analyzePassword classifies common weak passwords as Very Weak', () => {
  for (const sample of ['password', 'password123', '123456789', 'qwerty12345']) {
    const result = analyzePassword(sample);
    assert.equal(result.isEmpty, false);
    assert.ok(result.zxcvbnScore <= 1, `Expected low zxcvbn score for "${sample}", got ${result.zxcvbnScore}`);
    assert.ok(result.classification === 'Very Weak' || result.classification === 'Weak');
    assert.ok(result.score <= 42);
  }
});

test('analyzePassword catches predictable substitutions and year patterns', () => {
  const result = analyzePassword('P@ssw0rd2025!');
  assert.equal(result.engine, 'zxcvbn-ts');
  assert.ok(result.zxcvbnScore <= 2, `Expected score <= 2 for P@ssw0rd2025!, got ${result.zxcvbnScore}`);
  assert.ok(result.matches.length >= 1, 'Expected at least one detected weakness pattern');
});

test('analyzePassword rewards long multi-word passphrases and preserves Unicode/whitespace flags', () => {
  const phrase = analyzePassword('lantern harbor quartz velvet cedar');
  assert.equal(phrase.hasWhitespace, true);
  assert.equal(phrase.zxcvbnScore, 4);
  assert.equal(phrase.classification, 'Very Strong');
  assert.ok(phrase.score >= 82);

  const uni = analyzePassword('héllo-càfé-quartz-harbor-velvet');
  assert.equal(uni.hasUnicode, true);
  assert.ok(uni.length >= 25);
});

test('analyzePassword never claims unbreakability in framing notes', () => {
  const result = analyzePassword('x9$Kq2!mP7#vL4@nR8&tZ5*wB3');
  assert.equal(result.classification, 'Very Strong');
  assert.ok(!/impossible to crack|100% secure|guaranteed safe/i.test(result.offlineEstimateNote));
  assert.ok(/estimate/i.test(result.offlineEstimateNote));
});
