import { useEffect, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';

import { failureMessage } from '@/components/notifications/failure-message';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  enableNotifications,
  markAsked,
  shouldAskNotifications,
  wasAsked,
} from '@/lib/notifications';
import { isOverlayOpen, RESULTS_REVEAL_OVERLAY } from '@/lib/overlay';
import { useAuth } from '@/providers/auth-provider';

const OPEN_DELAY_MS = 700;
const WAIT_STEP_MS = 800;
const WAIT_STEPS = 15;

export function NotificationPrompt() {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { session, hasRecoveryAccess } = useAuth();
  const userId = session?.user.id ?? null;

  const [openFor, setOpenFor] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!userId || hasRecoveryAccess) {
      return;
    }

    let active = true;
    let timer: ReturnType<typeof setTimeout>;

    const attempt = (steps: number) => {
      if (!active) {
        return;
      }

      if (isOverlayOpen(RESULTS_REVEAL_OVERLAY)) {
        if (steps > 0) {
          timer = setTimeout(() => attempt(steps - 1), WAIT_STEP_MS);
        }
        return;
      }

      shouldAskNotifications(userId)
        .then((ask) => {
          if (active && ask) {
            setOpenFor(userId);
          }
        })
        .catch(() => undefined);
    };

    timer = setTimeout(() => attempt(WAIT_STEPS), OPEN_DELAY_MS);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [userId, hasRecoveryAccess]);

  const visible = openFor !== null && openFor === userId && !hasRecoveryAccess && !wasAsked(userId);

  if (!visible) {
    return null;
  }

  const dismiss = () => {
    if (busy) {
      return;
    }

    if (message === null) {
      markAsked(userId);
    }
    setOpenFor(null);
    setMessage(null);
  };

  const turnOn = async () => {
    if (busy || !userId) {
      return;
    }

    setBusy(true);
    setMessage(null);
    const result = await enableNotifications(userId);
    setBusy(false);

    if (result.ok) {
      setOpenFor(null);
      return;
    }

    setMessage(failureMessage(result.reason));
  };

  const failed = message !== null;

  return (
    <Modal animationType="fade" onRequestClose={dismiss} statusBarTranslucent transparent visible>
      <View style={styles.overlay}>
        <View style={styles.backdrop} />

        <Animated.View
          accessibilityViewIsModal
          entering={reduceMotion ? undefined : FadeIn.duration(180)}
          style={[
            styles.card,
            {
              backgroundColor: theme.backgroundElement,
              borderColor: theme.backgroundSelected,
            },
          ]}
        >
          <ThemedText style={styles.title} type="heading">
            Turn on notifications?
          </ThemedText>

          <ThemedText style={styles.body} themeColor="textSecondary">
            Get a reminder before picks close, your score when results are in, and a notice when
            someone passes you.
          </ThemedText>

          {message ? (
            <ThemedText
              accessibilityLiveRegion="polite"
              style={[styles.body, { color: theme.danger }]}
            >
              {message}
            </ThemedText>
          ) : null}

          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => {
              void turnOn();
            }}
            style={({ pressed }) => [
              styles.primary,
              { backgroundColor: theme.tint },
              (pressed || busy) && styles.pressed,
            ]}
          >
            {busy ? (
              <ActivityIndicator color={theme.onTint} />
            ) : (
              <ThemedText style={[styles.primaryLabel, { color: theme.onTint }]}>
                {failed ? 'Try again' : 'Turn on'}
              </ThemedText>
            )}
          </Pressable>

          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={dismiss}
            style={styles.secondary}
          >
            <ThemedText style={styles.secondaryLabel} themeColor="textSecondary">
              {failed ? 'Close' : 'Not now'}
            </ThemedText>
          </Pressable>
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: Spacing.four,
  },
  backdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: 'rgba(8, 10, 14, 0.72)',
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 20,
    borderWidth: 1,
    padding: Spacing.four,
    gap: Spacing.two,
  },
  title: {
    fontSize: 24,
    lineHeight: 30,
  },
  body: {
    fontSize: 14,
    lineHeight: 20,
  },
  primary: {
    minHeight: 48,
    marginTop: Spacing.two,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
  secondary: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  pressed: {
    opacity: 0.6,
  },
});
