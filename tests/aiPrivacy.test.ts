import assert from 'node:assert/strict';
import test from 'node:test';
import type { AccountRecord } from '../src/types/security';
import {
  ALLOWED_COPILOT_ACCOUNT_FIELDS,
  ALLOWED_COPILOT_TOP_LEVEL_FIELDS,
  PREDEFINED_QUESTION_INTENTS,
  buildSanitizedCopilotPayload,
  inspectAndRedactQuestion,
  isPresetQuestion,
} from '../src/utils/aiPrivacy';
import { evaluateAllAccounts } from '../src/utils/riskEngine';

const sampleAccount: AccountRecord = {
  id: 'secret-doc-id-123',
  alias: 'Personal Bank user@example.com',
  category: 'Banking',
  criticality: 'Critical',
  passwordStatus: 'Reused',
  breachStatus: 'Unchecked',
  mfaEnabled: true,
  mfaMethod: 'SMS',
  recoveryReviewed: false,
  unknownDevicesReviewed: false,
  suspiciousActivity: false,
  activeSessionsReviewed: true,
  updatedAt: '2026-01-01T00:00:00.000Z',
};

test('isPresetQuestion recognizes predefined safe intents only', () => {
  assert.equal(isPresetQuestion(PREDEFINED_QUESTION_INTENTS[0].prompt), true);
  assert.equal(isPresetQuestion('Tell me about my custom account password'), false);
});

test('inspectAndRedactQuestion flags and redacts recognizable sensitive patterns', () => {
  const emailCheck = inspectAndRedactQuestion('Is my email alice@example.org exposed?');
  assert.equal(emailCheck.hasSensitivePatterns, true);
  assert.doesNotMatch(emailCheck.sanitized, /alice@example\.org/);
  assert.match(emailCheck.sanitized, /\[REDACTED_EMAIL\]/);

  const jwtCheck = inspectAndRedactQuestion(
    'Token eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.dozjgNryP4J3jVmNHl0w5N_XgL0n3I9PlFUP0THsR8U'
  );
  assert.equal(jwtCheck.hasSensitivePatterns, true);
  assert.match(jwtCheck.sanitized, /\[REDACTED_TOKEN\]/);

  const pwdCheck = inspectAndRedactQuestion('password=MySuperSecret99!');
  assert.equal(pwdCheck.hasSensitivePatterns, true);
  assert.match(pwdCheck.sanitized, /\[REDACTED_CREDENTIAL\]/);

  const hashCheck = inspectAndRedactQuestion('5baa61e4c9b93f3f0682250b6cf8331b7ee68fd8');
  assert.equal(hashCheck.hasSensitivePatterns, true);
  assert.match(hashCheck.sanitized, /\[REDACTED_HASH\]/);

  const clean = inspectAndRedactQuestion('How can I improve my email account security?');
  assert.equal(clean.hasSensitivePatterns, false);
});

test('buildSanitizedCopilotPayload strictly enforces allowlisted fields and strips aliases/IDs', () => {
  const snapshot = evaluateAllAccounts([sampleAccount]);
  const payload = buildSanitizedCopilotPayload('What should I fix first?', [sampleAccount], snapshot);

  const allowedTop = new Set<string>(ALLOWED_COPILOT_TOP_LEVEL_FIELDS);
  for (const key of Object.keys(payload)) {
    assert.ok(allowedTop.has(key), `Unexpected top-level field: ${key}`);
  }

  assert.equal(payload.questionKind, 'preset');
  assert.equal(payload.customQuestionConsent, true);

  const serialized = JSON.stringify(payload);
  assert.ok(!serialized.includes('secret-doc-id-123'));
  assert.ok(!serialized.includes('Personal Bank'));
  assert.ok(!serialized.includes('user@example.com'));

  const allowedAcc = new Set<string>(ALLOWED_COPILOT_ACCOUNT_FIELDS);
  for (const key of Object.keys(payload.accounts[0])) {
    assert.ok(allowedAcc.has(key), `Unexpected account field: ${key}`);
  }
  assert.equal(payload.accounts[0].label, 'Account 1');
});

test('custom question defaults to customQuestionConsent=false unless explicitly granted', () => {
  const snapshot = evaluateAllAccounts([sampleAccount]);
  const denied = buildSanitizedCopilotPayload('How do passkeys work?', [sampleAccount], snapshot);
  assert.equal(denied.questionKind, 'custom');
  assert.equal(denied.customQuestionConsent, false);

  const granted = buildSanitizedCopilotPayload('How do passkeys work?', [sampleAccount], snapshot, {
    customQuestionConsent: true,
  });
  assert.equal(granted.questionKind, 'custom');
  assert.equal(granted.customQuestionConsent, true);
});
