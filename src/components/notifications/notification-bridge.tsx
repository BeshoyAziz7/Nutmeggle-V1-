import * as Notifications from 'expo-notifications';
import { router } from 'expo-router';
import { useEffect, useRef } from 'react';
import { AppState, Platform } from 'react-native';

import { syncPushToken } from '@/lib/notifications';
import { useAuth } from '@/providers/auth-provider';

const ROUTES = {
  matches: '/',
  picks: '/picks',
  leaderboard: '/leaderboard',
} as const;

type NotificationTarget = keyof typeof ROUTES;

function readTarget(data: unknown): NotificationTarget | null {
  if (!data || typeof data !== 'object') {
    return null;
  }

  const route = (data as { route?: unknown }).route;
  return route === 'matches' || route === 'picks' || route === 'leaderboard' ? route : null;
}

export function NotificationBridge() {
  const { session } = useAuth();
  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (userId) {
      void syncPushToken(userId);
    }
  }, [userId]);

  useEffect(() => {
    if (!userId || Platform.OS === 'web') {
      return;
    }

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active' && userId) {
        void syncPushToken(userId);
      }
    });
    return () => subscription.remove();
  }, [userId]);

  if (Platform.OS === 'web') {
    return null;
  }

  return <NotificationResponseBridge signedIn={userId !== null} />;
}

function NotificationResponseBridge({ signedIn }: { signedIn: boolean }) {
  const response = Notifications.useLastNotificationResponse();
  const handled = useRef<string | null>(null);

  useEffect(() => {
    if (!response) {
      return;
    }
    if (response.actionIdentifier !== Notifications.DEFAULT_ACTION_IDENTIFIER) {
      return;
    }

    const requestId = response.notification.request.identifier;
    if (handled.current === requestId) {
      return;
    }
    handled.current = requestId;

    const target = signedIn ? readTarget(response.notification.request.content.data) : null;
    if (target) {
      router.navigate(ROUTES[target]);
    }

    Notifications.clearLastNotificationResponse();
  }, [response, signedIn]);

  return null;
}
