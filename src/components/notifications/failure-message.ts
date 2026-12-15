import type { EnableFailureReason } from '@/lib/notifications';

const FAILURE_MESSAGE: Record<EnableFailureReason, string> = {
  denied:
    'Notifications were not allowed. Try the switch again, or allow them in your phone settings.',
  blocked: 'Notifications are blocked for Nutmeggle in your phone settings.',
  unsupported: 'Notifications are not available here.',
  'not-configured': 'Notifications are not set up in this build.',
  'no-token': 'This phone did not get a push token. This build is missing its push setup.',
  'token-failed': 'Could not get a push token. Try again.',
  'save-failed': 'Could not save this phone. Try again.',
  failed: 'Could not turn on notifications. Try again.',
};

export function failureMessage(reason: EnableFailureReason): string {
  return FAILURE_MESSAGE[reason];
}
