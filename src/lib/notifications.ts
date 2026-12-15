import Constants from 'expo-constants';
import { AndroidImportance } from 'expo-notifications';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

import { authStorage } from '@/lib/auth-storage';
import { supabase } from '@/lib/supabase';

export const PUSH_CHANNEL_ID = 'gameweek-v2';

const ENABLED_KEY_PREFIX = 'nutmeggle.notifications.enabled';

const TOKEN_KEY_PREFIX = 'nutmeggle.notifications.token';

const ASKED_KEY_PREFIX = 'nutmeggle.notifications.asked';

const REGISTER_WAIT_MS = 3_000;

const TOKEN_TIMEOUT_MS = 10_000;

const SAVE_TIMEOUT_MS = 15_000;

const SLOW_STEP_MS = 1_500;

let registered: { userId: string; token: string } | null = null;

let cachedToken: string | null = null;

let tokenRequest: Promise<string> | null = null;

let syncQueued = false;

let queue: Promise<void> = Promise.resolve();

function runExclusive<T>(task: () => Promise<T>): Promise<T> {
  const result = queue.then(task, task);
  queue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

const isNative = Platform.OS !== 'web';

if (isNative) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });

  Notifications.addPushTokenListener(() => {
    cachedToken = null;
  });
}

export type NotificationStatus = 'on' | 'off' | 'blocked' | 'unsupported';

export type EnableFailureReason =
  | 'denied'
  | 'blocked'
  | 'unsupported'
  | 'not-configured'
  | 'no-token'
  | 'token-failed'
  | 'save-failed'
  | 'failed';

export type EnableResult = { ok: true } | { ok: false; reason: EnableFailureReason };

function describe(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function report(stage: string, error: unknown): void {
  console.warn(`[notifications] ${stage} failed: ${describe(error)}`);
}

function withTimeout<T>(promise: PromiseLike<T>, ms: number, stage: string): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`${stage} timed out after ${ms} ms`));
    }, ms);

    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      (error: unknown) => {
        clearTimeout(timer);
        reject(error);
      }
    );
  });
}

function settledWithin<T>(promise: Promise<T>, ms: number): Promise<T | null> {
  return new Promise<T | null>((resolve) => {
    const timer = setTimeout(() => resolve(null), ms);

    promise.then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(null);
      }
    );
  });
}

function noteSlow(stage: string, startedAt: number): void {
  const took = Date.now() - startedAt;
  if (took >= SLOW_STEP_MS) {
    console.warn(`[notifications] ${stage} took ${took} ms`);
  }
}

function namesFirebaseSetup(error: unknown): boolean {
  return /firebase|fcm|google-?services/i.test(describe(error));
}

function enabledKey(userId: string): string {
  return `${ENABLED_KEY_PREFIX}.${userId}`;
}

function readEnabled(userId: string | null): boolean {
  return userId !== null && authStorage?.getItem(enabledKey(userId)) === 'true';
}

function writeEnabled(userId: string, enabled: boolean): void {
  if (!authStorage) {
    return;
  }

  if (enabled) {
    authStorage.setItem(enabledKey(userId), 'true');
  } else {
    authStorage.removeItem(enabledKey(userId));
  }

  authStorage.removeItem(ENABLED_KEY_PREFIX);
}

function tokenKey(userId: string): string {
  return `${TOKEN_KEY_PREFIX}.${userId}`;
}

function readStoredToken(userId: string): string | null {
  return authStorage?.getItem(tokenKey(userId)) ?? null;
}

export function wasAsked(userId: string | null): boolean {
  return userId !== null && authStorage?.getItem(`${ASKED_KEY_PREFIX}.${userId}`) === 'true';
}

export function markAsked(userId: string | null): void {
  if (userId) {
    authStorage?.setItem(`${ASKED_KEY_PREFIX}.${userId}`, 'true');
  }
}

function writeStoredToken(userId: string, token: string | null): void {
  if (!authStorage) {
    return;
  }

  if (token) {
    authStorage.setItem(tokenKey(userId), token);
  } else {
    authStorage.removeItem(tokenKey(userId));
  }
}

function getProjectId(): string | null {
  const extra = Constants.expoConfig?.extra as { eas?: { projectId?: string } } | undefined;
  return extra?.eas?.projectId ?? Constants.easConfig?.projectId ?? null;
}

async function ensureAndroidChannel(): Promise<void> {
  if (Platform.OS !== 'android') {
    return;
  }

  await Notifications.setNotificationChannelAsync(PUSH_CHANNEL_ID, {
    name: 'Gameweek alerts',
    importance: AndroidImportance.HIGH,
    sound: 'default',
    vibrationPattern: [0, 250, 250, 250],
  });

  try {
    await Notifications.deleteNotificationChannelAsync('gameweek');
  } catch {}
}

function requestExpoToken(): Promise<string> {
  if (cachedToken) {
    return Promise.resolve(cachedToken);
  }
  if (tokenRequest) {
    return tokenRequest;
  }

  const projectId = getProjectId();
  if (!projectId) {
    return Promise.reject(new Error('EAS project ID is missing'));
  }

  const startedAt = Date.now();
  const request = Notifications.getExpoPushTokenAsync({ projectId })
    .then((result) => result.data)
    .then(
      (token) => {
        noteSlow('push token', startedAt);
        cachedToken = token;
        return token;
      },
      (error: unknown) => {
        noteSlow('push token (failed)', startedAt);
        throw error;
      }
    );

  tokenRequest = request.finally(() => {
    tokenRequest = null;
  });
  return tokenRequest;
}

async function isStillSignedIn(userId: string): Promise<boolean> {
  try {
    const { data } = await withTimeout(supabase.auth.getSession(), SAVE_TIMEOUT_MS, 'session read');
    return data.session?.user.id === userId;
  } catch (error) {
    report('session read', error);
    return false;
  }
}

async function storeToken(userId: string, token: string): Promise<boolean> {
  if (!(await isStillSignedIn(userId))) {
    return false;
  }

  const startedAt = Date.now();
  try {
    const { error } = await withTimeout(
      supabase.rpc('register_push_token', {
        p_token: token,
        p_platform: Platform.OS === 'android' ? 'android' : 'ios',
      }),
      SAVE_TIMEOUT_MS,
      'token save'
    );

    if (error) {
      return false;
    }
  } catch (error) {
    report('token save', error);
    return false;
  }

  noteSlow('token save', startedAt);

  registered = { userId, token };
  writeStoredToken(userId, token);
  return true;
}

async function currentToken(userId: string): Promise<string | null> {
  if (registered?.userId === userId) {
    return registered.token;
  }

  const stored = readStoredToken(userId);
  if (stored) {
    return stored;
  }

  try {
    const permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) {
      return null;
    }
    return await requestExpoToken();
  } catch {
    return null;
  }
}

async function tokenToRemove(userId: string): Promise<string | null> {
  try {
    return await withTimeout(currentToken(userId), TOKEN_TIMEOUT_MS, 'token lookup');
  } catch (error) {
    report('token lookup', error);
    return null;
  }
}

export async function getNotificationStatus(userId: string | null): Promise<NotificationStatus> {
  if (!isNative) {
    return 'unsupported';
  }
  if (!userId) {
    return 'off';
  }

  try {
    const permission = await Notifications.getPermissionsAsync();

    if (readEnabled(userId) && permission.granted) {
      return 'on';
    }
    if (!permission.granted && !permission.canAskAgain) {
      return 'blocked';
    }
    return 'off';
  } catch {
    return 'off';
  }
}

export async function shouldAskNotifications(userId: string | null): Promise<boolean> {
  if (!isNative || !userId || wasAsked(userId)) {
    return false;
  }

  return (await getNotificationStatus(userId)) === 'off';
}

export async function enableNotifications(userId: string | null): Promise<EnableResult> {
  if (!isNative) {
    return { ok: false, reason: 'unsupported' };
  }
  if (!userId) {
    return { ok: false, reason: 'failed' };
  }
  if (!getProjectId()) {
    return { ok: false, reason: 'not-configured' };
  }

  try {
    await ensureAndroidChannel();

    let permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) {
      permission = await Notifications.requestPermissionsAsync();
    }

    if (!permission.granted) {
      return { ok: false, reason: permission.canAskAgain ? 'denied' : 'blocked' };
    }
  } catch (error) {
    report('permission', error);
    return { ok: false, reason: 'failed' };
  }

  writeEnabled(userId, true);

  const registration = registerDevice(userId);
  registration.catch(() => undefined);

  const result = await settledWithin(registration, REGISTER_WAIT_MS);

  if (result && !result.ok) {
    writeEnabled(userId, false);
    return result;
  }

  markAsked(userId);
  return { ok: true };
}

async function registerDevice(userId: string): Promise<EnableResult> {
  let token: string;
  try {
    token = await requestExpoToken();
  } catch (error) {
    report('push token', error);
    return {
      ok: false,
      reason: namesFirebaseSetup(error) ? 'no-token' : 'token-failed',
    };
  }

  if (registered?.userId === userId && registered.token === token) {
    return { ok: true };
  }

  return runExclusive(async () => {
    if (!readEnabled(userId)) {
      return { ok: false, reason: 'failed' } as const;
    }

    const saved = await storeToken(userId, token);
    return saved ? ({ ok: true } as const) : ({ ok: false, reason: 'save-failed' } as const);
  });
}

export function disableNotifications(userId: string | null): Promise<boolean> {
  if (!userId) {
    return Promise.resolve(false);
  }
  if (!isNative) {
    writeEnabled(userId, false);
    markAsked(userId);
    return Promise.resolve(true);
  }

  return runExclusive(async () => {
    const token = await tokenToRemove(userId);
    if (token) {
      try {
        const { error } = await withTimeout(
          supabase.rpc('unregister_push_token', { p_token: token }),
          SAVE_TIMEOUT_MS,
          'token removal'
        );
        if (error) {
          return false;
        }
      } catch (error) {
        report('token removal', error);
        return false;
      }
    }

    writeEnabled(userId, false);
    writeStoredToken(userId, null);
    markAsked(userId);
    if (registered?.userId === userId) {
      registered = null;
    }
    return true;
  });
}

export async function syncPushToken(userId: string | null): Promise<void> {
  if (!isNative || !userId || !readEnabled(userId) || syncQueued) {
    return;
  }

  syncQueued = true;
  try {
    await ensureAndroidChannel();

    const permission = await Notifications.getPermissionsAsync();
    if (!permission.granted) {
      return;
    }

    if (!readEnabled(userId)) {
      return;
    }

    await registerDevice(userId);
  } catch (error) {
    report('token sync', error);
  } finally {
    syncQueued = false;
  }
}

export async function clearPushRegistration(userId: string | null): Promise<void> {
  if (!userId) {
    registered = null;
    return;
  }

  await runExclusive(async () => {
    if (isNative) {
      const token = await tokenToRemove(userId);
      if (token) {
        try {
          await withTimeout(
            supabase.rpc('unregister_push_token', { p_token: token }),
            SAVE_TIMEOUT_MS,
            'token removal'
          );
        } catch {}
      }
    }

    writeEnabled(userId, false);
    writeStoredToken(userId, null);
    if (!registered || registered.userId === userId) {
      registered = null;
    }
  });
}
