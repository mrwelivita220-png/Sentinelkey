import assert from 'node:assert/strict';
import test from 'node:test';
import { checkPasswordBreach, sha1HexUpper } from '../src/utils/breachChecker';

test('sha1HexUpper matches known SHA-1 vector for "password"', async () => {
  const digest = await sha1HexUpper('password');
  assert.equal(digest, '5BAA61E4C9B93F3F0682250B6CF8331B7EE68FD8');
});

test('checkPasswordBreach sends ONLY 5-char prefix and detects matching suffix', async () => {
  let capturedUrl = '';
  const result = await checkPasswordBreach('password', {
    fetchImpl: (async (url: string | URL | Request) => {
      capturedUrl = String(url);
      return new Response(
        '0018A45C4D1DEF81644B54AB7F969B88D65:21\n' +
          '1E4C9B93F3F0682250B6CF8331B7EE68FD8:12345\n',
        { status: 200 }
      );
    }) as typeof fetch,
  });

  assert.equal(capturedUrl, 'https://api.pwnedpasswords.com/range/5BAA6');
  assert.equal(result.status, 'found');
  if (result.status === 'found') {
    assert.equal(result.count, 12345);
    assert.equal(result.prefix, '5BAA6');
  }
});

test('checkPasswordBreach returns not-found only for valid non-matching range corpus', async () => {
  const result = await checkPasswordBreach('password', {
    fetchImpl: (async () =>
      new Response('0018A45C4D1DEF81644B54AB7F969B88D65:1\n', { status: 200 })) as typeof fetch,
  });
  assert.equal(result.status, 'not-found');
});

test('checkPasswordBreach never returns false safe on HTTP error, malformed body, or cancellation', async () => {
  const httpErr = await checkPasswordBreach('password', {
    fetchImpl: (async () => new Response('Service down', { status: 503 })) as typeof fetch,
  });
  assert.equal(httpErr.status, 'unavailable');

  const malformed = await checkPasswordBreach('password', {
    fetchImpl: (async () => new Response('<html>blocked</html>', { status: 200 })) as typeof fetch,
  });
  assert.equal(malformed.status, 'unavailable');

  const controller = new AbortController();
  controller.abort();
  const cancelled = await checkPasswordBreach('password', {
    signal: controller.signal,
    fetchImpl: (async () => {
      throw new Error('should not be called');
    }) as typeof fetch,
  });
  assert.equal(cancelled.status, 'unavailable');
});
