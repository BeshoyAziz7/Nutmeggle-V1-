import * as Linking from 'expo-linking';
import { Platform } from 'react-native';

const RESET_PASSWORD_PATH = 'reset-password';

const RECOVERY_PARAMS = [
  'access_token',
  'refresh_token',
  'expires_in',
  'expires_at',
  'token_type',
  'type',
  'provider_token',
  'code',
  'token_hash',
  'error',
  'error_code',
  'error_description',
] as const;

export function parseUrlParams(url: string): Record<string, string> {
  const hashIndex = url.indexOf('#');
  const queryIndex = url.indexOf('?');

  const queryEnd = hashIndex >= 0 && hashIndex > queryIndex ? hashIndex : url.length;
  const query = queryIndex >= 0 ? url.slice(queryIndex + 1, queryEnd) : '';
  const fragment = hashIndex >= 0 ? url.slice(hashIndex + 1) : '';

  const params: Record<string, string> = {};

  for (const chunk of [query, fragment]) {
    for (const pair of chunk.split('&')) {
      if (pair === '') {
        continue;
      }

      const separator = pair.indexOf('=');
      const rawKey = separator >= 0 ? pair.slice(0, separator) : pair;
      const rawValue = separator >= 0 ? pair.slice(separator + 1) : '';

      params[decodeSafely(rawKey)] = decodeSafely(rawValue);
    }
  }

  return params;
}

function decodeSafely(value: string): string {
  try {
    return decodeURIComponent(value);
  } catch {
    return value;
  }
}

export type RecoveryLink = { kind: 'code'; code: string } | { kind: 'expired' };

function getRoute(url: string): string | null {
  try {
    const { hostname, path } = Linking.parse(url);
    const route = path?.replace(/^\/+|\/+$/g, '') || hostname?.replace(/^\/+|\/+$/g, '') || '';
    return route || null;
  } catch {
    return null;
  }
}

function isRecoveryRoute(url: string): boolean {
  return getRoute(url) === RESET_PASSWORD_PATH;
}

export function readRecoveryLink(url: string): RecoveryLink | null {
  if (!isRecoveryRoute(url)) {
    return null;
  }

  const params = parseUrlParams(url);
  const type = params.type?.toLowerCase();
  const hasError = Boolean(params.error || params.error_code);

  if (hasError) {
    return type && type !== 'recovery' ? null : { kind: 'expired' };
  }

  if (type && type !== 'recovery') {
    return null;
  }

  const code = params.code;
  if (!code) {
    return { kind: 'expired' };
  }

  return { kind: 'code', code };
}

export function clearRecoveryLinkFromUrl(): void {
  if (Platform.OS === 'web') {
    if (typeof window === 'undefined') {
      return;
    }

    try {
      const url = new URL(window.location.href);
      url.hash = '';
      for (const key of RECOVERY_PARAMS) {
        url.searchParams.delete(key);
      }
      window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}`);
    } catch {}
    return;
  }

  Linking.clearInitialURL();
}
