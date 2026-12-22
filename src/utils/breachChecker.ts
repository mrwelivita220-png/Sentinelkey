import type { BreachCheckState } from '../types/security';

const HIBP_RANGE_ENDPOINT = 'https://api.pwnedpasswords.com/range/';
const REQUEST_TIMEOUT_MS = 9000;
const SUFFIX_HEX_PATTERN = /^[0-9A-F]{35}$/;

export async function sha1HexUpper(input: string): Promise<string> {
  if (!globalThis.crypto || !globalThis.crypto.subtle) {
    throw new Error('WEB_CRYPTO_UNAVAILABLE');
  }
  const encoder = new TextEncoder();
  const data = encoder.encode(input);
  const digestBuffer = await globalThis.crypto.subtle.digest('SHA-1', data);
  const digestArray = new Uint8Array(digestBuffer);
  return Array.from(digestArray)
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase();
}

export interface BreachCheckOptions {
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}

/**
 * Privacy-preserving k-anonymity lookup against Have I Been Pwned Pwned Passwords.
 * SHA-1 is used ONLY because the external range API protocol requires it.
 * Only the first 5 uppercase hex characters leave the browser.
 * Network errors, invalid responses, and cancellations NEVER return a false safe result.
 */
export async function checkPasswordBreach(
  password: string,
  options?: BreachCheckOptions
): Promise<BreachCheckState> {
  if (!password) {
    return { status: 'idle' };
  }

  if (options?.signal?.aborted) {
    return {
      status: 'unavailable',
      message: 'Breach check was cancelled before sending a request.',
    };
  }

  let prefix = '';
  let suffix = '';

  try {
    const fullHash = await sha1HexUpper(password);
    prefix = fullHash.slice(0, 5);
    suffix = fullHash.slice(5);
  } catch {
    return {
      status: 'unavailable',
      message:
        'Your browser does not support Web Crypto SHA-1 hashing required for this private lookup.',
    };
  }

  const controller = new AbortController();
  const onExternalAbort = () => controller.abort();
  options?.signal?.addEventListener('abort', onExternalAbort, { once: true });
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  const activeFetch = options?.fetchImpl ?? fetch;

  try {
    const response = await activeFetch(`${HIBP_RANGE_ENDPOINT}${prefix}`, {
      method: 'GET',
      signal: controller.signal,
      headers: {
        'Add-Padding': 'true',
      },
    });

    if (!response.ok) {
      return {
        status: 'unavailable',
        prefix,
        message:
          'The Have I Been Pwned service returned an unexpected status. No safety conclusion can be made.',
      };
    }

    const bodyText = await response.text();
    const lines = bodyText.split(/\r?\n/).filter((line) => line.trim().length > 0);
    if (lines.length === 0) {
      return {
        status: 'unavailable',
        prefix,
        message: 'The breach lookup returned an empty response. Please try again later.',
      };
    }

    let validLineCount = 0;
    let matchCount = 0;
    for (const line of lines) {
      const separatorIdx = line.indexOf(':');
      if (separatorIdx === -1) continue;
      const lineSuffix = line.slice(0, separatorIdx).trim().toUpperCase();
      const rawCount = line.slice(separatorIdx + 1).trim();
      if (!SUFFIX_HEX_PATTERN.test(lineSuffix) || !/^\d+$/.test(rawCount)) {
        continue;
      }
      validLineCount += 1;
      if (lineSuffix === suffix) {
        const parsed = Number.parseInt(rawCount, 10);
        if (Number.isFinite(parsed) && parsed > 0) {
          matchCount = parsed;
          break;
        }
      }
    }

    if (validLineCount === 0) {
      return {
        status: 'unavailable',
        prefix,
        message:
          'The breach lookup returned an unrecognized format. No safety conclusion can be made.',
      };
    }

    const checkedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (matchCount > 0) {
      return {
        status: 'found',
        prefix,
        count: matchCount,
        checkedAt,
      };
    }

    return {
      status: 'not-found',
      prefix,
      checkedAt,
    };
  } catch {
    const cancelled = Boolean(options?.signal?.aborted);
    return {
      status: 'unavailable',
      prefix,
      message: cancelled
        ? 'Breach check was cancelled. No safety conclusion was recorded.'
        : 'Could not reach api.pwnedpasswords.com (network offline or blocked by environment). Local password analysis remains active.',
    };
  } finally {
    clearTimeout(timeoutId);
    options?.signal?.removeEventListener('abort', onExternalAbort);
  }
}
