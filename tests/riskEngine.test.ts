import assert from 'node:assert/strict';
import test from 'node:test';
import type { AccountRecord } from '../src/types/security';
import {
  RISK_WEIGHTS,
  evaluateAccountRisk,
  evaluateAllAccounts,
} from '../src/utils/riskEngine';

function makeAccount(overrides: Partial<AccountRecord> = {}): AccountRecord {
  return {
    id: 'acc-1',
    alias: 'Primary Email',
    category: 'Email',
    criticality: 'High',
    passwordStatus: 'Unique Strong',
    breachStatus: 'No match found',
    mfaEnabled: true,
    mfaMethod: 'Hardware Key / Passkey',
    recoveryReviewed: true,
    unknownDevicesReviewed: true,
    suspiciousActivity: false,
    activeSessionsReviewed: true,
    updatedAt: '2026-01-01T00:00:00.000Z',
    ...overrides,
  };
}

test('hardened account with verified no-match breach status scores 0 risk / 100 protection', () => {
  const result = evaluateAccountRisk(makeAccount());
  assert.equal(result.riskScore, 0);
  assert.equal(result.protectionScore, 100);
  assert.equal(result.riskLevel, 'Low');
  assert.equal(result.factors.length, 0);
});

test('breached passwordStatus and Compromised breachStatus are never double-counted', () => {
  const both = evaluateAccountRisk(
    makeAccount({ passwordStatus: 'Breached', breachStatus: 'Compromised' })
  );
  const statusOnly = evaluateAccountRisk(
    makeAccount({ passwordStatus: 'Breached', breachStatus: 'Unchecked' })
  );
  const breachOnly = evaluateAccountRisk(
    makeAccount({ passwordStatus: 'Unique Strong', breachStatus: 'Compromised' })
  );

  assert.equal(both.riskScore, RISK_WEIGHTS.breachedPassword);
  assert.equal(statusOnly.riskScore, RISK_WEIGHTS.breachedPassword);
  assert.equal(breachOnly.riskScore, RISK_WEIGHTS.breachedPassword);
  assert.equal(both.factors.filter((f) => f.id === 'breached').length, 1);
});

test('Unchecked and Check unavailable breach statuses add explicit small penalties', () => {
  const unchecked = evaluateAccountRisk(makeAccount({ breachStatus: 'Unchecked' }));
  assert.equal(unchecked.riskScore, RISK_WEIGHTS.breachUnchecked);
  assert.ok(unchecked.factors.some((f) => f.id === 'breach-unchecked'));

  const unavailable = evaluateAccountRisk(makeAccount({ breachStatus: 'Check unavailable' }));
  assert.equal(unavailable.riskScore, RISK_WEIGHTS.breachCheckUnavailable);
  assert.ok(unavailable.factors.some((f) => f.id === 'breach-unavailable'));
});

test('evaluateAllAccounts prevents Strong Posture when any breached or suspicious account exists', () => {
  const accounts = [
    makeAccount({ id: 'a1', alias: 'Vault', criticality: 'Critical' }),
    makeAccount({ id: 'a2', alias: 'Social', criticality: 'Low', breachStatus: 'Compromised' }),
  ];
  const snapshot = evaluateAllAccounts(accounts);
  assert.equal(snapshot.breachedCount, 1);
  assert.notEqual(snapshot.postureLabel, 'Strong Posture');
  assert.equal(snapshot.totalAccounts, 2);
});
