import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import test from 'node:test';
import {
  checkRateLimit,
  createApp,
  validateAIResponsePayload,
  validateAdviceRequest,
} from '../server';

async function withServer(fn: (baseUrl: string) => Promise<void>) {
  const app = createApp();
  const server = await new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  try {
    const { port } = server.address() as AddressInfo;
    await fn(`http://127.0.0.1:${port}`);
  } finally {
    await new Promise<void>((resolve, reject) =>
      server.close((err) => (err ? reject(err) : resolve()))
    );
  }
}

test('GET /api/health returns security configuration flags without leaking secrets', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/health`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('x-content-type-options'), 'nosniff');
    assert.equal(res.headers.get('x-powered-by'), null);
    const body = (await res.json()) as Record<string, unknown>;
    assert.equal(body.ok, true);
    assert.equal(typeof body.aiConfigured, 'boolean');
    assert.equal(typeof body.authVerificationEnabled, 'boolean');
    assert.equal('GEMINI_API_KEY' in body, false);
    assert.equal('apiKey' in body, false);
  });
});

test('POST /api/ai-advice rejects unauthenticated requests with HTTP 401', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/ai-advice`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ question: 'What should I fix first?' }),
    });
    assert.equal(res.status, 401);
    const body = (await res.json()) as { code?: string };
    assert.equal(body.code, 'AUTH_REQUIRED');
  });
});

test('POST /api/ai-advice rejects malformed Bearer token with HTTP 401', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/ai-advice`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer not-a-real-firebase-jwt',
      },
      body: JSON.stringify({ question: 'What should I fix first?' }),
    });
    assert.ok(res.status === 401 || res.status === 503);
  });
});

test('CORS middleware blocks unauthorized cross-origin requests with HTTP 403', async () => {
  await withServer(async (baseUrl) => {
    const res = await fetch(`${baseUrl}/api/health`, {
      headers: { Origin: 'https://evil-attacker.example' },
    });
    assert.equal(res.status, 403);
    assert.equal(res.headers.get('access-control-allow-origin'), null);
  });
});

test('POST /api/ai-advice rejects oversized payloads (>16 KB) with HTTP 413', async () => {
  await withServer(async (baseUrl) => {
    const huge = JSON.stringify({ question: 'What should I fix first?', padding: 'A'.repeat(20_000) });
    const res = await fetch(`${baseUrl}/api/ai-advice`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: huge,
    });
    assert.equal(res.status, 413);
    const body = (await res.json()) as { code?: string };
    assert.equal(body.code, 'PAYLOAD_TOO_LARGE');
  });
});

test('validateAdviceRequest enforces consent for custom questions and blocks recognizable secrets', () => {
  const missingConsent = validateAdviceRequest({
    question: 'Explain how phishing works on mobile devices',
    customQuestionConsent: false,
    accounts: [],
  });
  assert.equal(missingConsent.valid, false);
  assert.equal(missingConsent.code, 'CONSENT_REQUIRED');

  const emailInQuestion = validateAdviceRequest({
    question: 'Check victim@example.com for leaks',
    customQuestionConsent: true,
    accounts: [],
  });
  assert.equal(emailInQuestion.valid, false);

  const presetAllowed = validateAdviceRequest({
    question: 'What should I fix first?',
    accounts: [
      {
        label: 'REAL BANK SECRET',
        alias: 'Chase Checking',
        category: 'Banking',
        criticality: 'Critical',
        passwordStatus: 'Reused',
        mfaEnabled: false,
      },
    ],
  });
  assert.equal(presetAllowed.valid, true);
  assert.equal(presetAllowed.data?.accounts[0].label, 'Account 1');
});

test('checkRateLimit enforces sliding window cap', () => {
  const bucket = `test-bucket-${Date.now()}`;
  assert.equal(checkRateLimit(bucket, 2).allowed, true);
  assert.equal(checkRateLimit(bucket, 2).allowed, true);
  const blocked = checkRateLimit(bucket, 2);
  assert.equal(blocked.allowed, false);
  assert.ok(blocked.retryAfterSec >= 1);
});

test('validateAIResponsePayload rejects malformed AI JSON and accepts valid shape', () => {
  assert.equal(validateAIResponsePayload({}), null);
  const valid = validateAIResponsePayload({
    securitySummary: 'Focus on enabling MFA.',
    mainRiskFactors: ['Missing MFA'],
    topPriorityActions: [
      {
        title: 'Enable MFA',
        priority: 'Critical',
        explanation: 'Adds a second layer.',
        steps: ['Open security settings'],
      },
    ],
    protectionImprovements: ['Use a password manager'],
    securityReferences: [{ title: 'NIST SP 800-63B', detail: 'Digital Identity Guidelines' }],
  });
  assert.ok(valid !== null);
  assert.equal(valid?.topPriorityActions.length, 1);
});
