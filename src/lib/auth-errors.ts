import type { AuthError } from '@supabase/supabase-js';

export const EMAIL_TAKEN = 'That email is already registered. Sign in instead.';

const CODE_MESSAGES: Record<string, string> = {
  email_address_invalid: 'Check your email address.',
  email_exists: EMAIL_TAKEN,
  email_not_confirmed: 'Confirm your email address before signing in.',
  invalid_credentials: 'Wrong email or password.',
  over_email_send_rate_limit: 'Too many attempts. Try again in a few minutes.',
  over_request_rate_limit: 'Too many attempts. Try again in a few minutes.',
  same_password: 'Choose a password you have not used before.',
  signup_disabled: 'New sign-ups are closed right now.',
  user_already_exists: EMAIL_TAKEN,
  validation_failed: 'Check your email address.',
  weak_password: 'Password is too weak. Use at least 8 characters.',
};

const GENERIC_MESSAGE = 'Something went wrong. Try again.';
const OFFLINE_MESSAGE = 'Check your internet connection.';
const USERNAME_TAKEN_MESSAGE = 'That username is already taken.';

function readCode(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null) {
    const { code } = error as { code?: unknown };
    if (typeof code === 'string') {
      return code;
    }
  }

  return undefined;
}

function readMessage(error: unknown): string {
  if (error instanceof Error) {
    return error.message;
  }

  if (typeof error === 'object' && error !== null) {
    const { message } = error as { message?: unknown };
    if (typeof message === 'string') {
      return message;
    }
  }

  return '';
}

export function getAuthErrorMessage(error: AuthError | Error | unknown): string {
  const code = readCode(error);
  if (code && code in CODE_MESSAGES) {
    return CODE_MESSAGES[code];
  }

  const message = readMessage(error);

  if (/username/i.test(message) || /database error saving new user/i.test(message)) {
    return USERNAME_TAKEN_MESSAGE;
  }

  if (/network|fetch|timeout|offline|connection/i.test(message)) {
    return OFFLINE_MESSAGE;
  }

  return GENERIC_MESSAGE;
}
