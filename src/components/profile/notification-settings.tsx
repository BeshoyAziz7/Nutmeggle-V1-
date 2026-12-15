import { Bell } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  AppState,
  Linking,
  Pressable,
  StyleSheet,
  Switch,
  View,
} from 'react-native';

import { failureMessage } from '@/components/notifications/failure-message';
import { SETTINGS_ROW_INSET, SettingsRow } from '@/components/profile/settings-row';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  disableNotifications,
  enableNotifications,
  getNotificationStatus,
  type NotificationStatus,
} from '@/lib/notifications';
import { useAuth } from '@/providers/auth-provider';

type Phase = NotificationStatus | 'checking';

export function NotificationSettings({ divider = false }: { divider?: boolean }) {
  const theme = useTheme();
  const { session } = useAuth();
  const userId = session?.user.id ?? null;

  const [status, setStatus] = useState<Phase>('checking');
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [needsSettings, setNeedsSettings] = useState(false);

  useEffect(() => {
    let active = true;

    const refresh = () => {
      getNotificationStatus(userId)
        .then((next) => {
          if (active) {
            setStatus(next);
            setMessage(null);
            setNeedsSettings(false);
          }
        })
        .catch(() => {
          if (active) {
            setStatus('off');
          }
        });
    };

    refresh();
    const subscription = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        refresh();
      }
    });

    return () => {
      active = false;
      subscription.remove();
    };
  }, [userId]);

  const change = async (next: boolean) => {
    if (busy || !userId || status === 'checking' || status === 'unsupported') {
      return;
    }

    const before = status;
    setBusy(true);
    setMessage(null);
    setNeedsSettings(false);

    try {
      if (next) {
        const result = await enableNotifications(userId);

        if (result.ok) {
          setStatus('on');
          return;
        }

        setMessage(failureMessage(result.reason));
        setNeedsSettings(result.reason === 'blocked' || result.reason === 'denied');
        setStatus(result.reason === 'blocked' ? 'blocked' : 'off');
        return;
      }

      if (await disableNotifications(userId)) {
        setStatus('off');
        return;
      }

      setMessage('Could not turn off notifications. Try again.');
    } catch {
      setMessage('Could not change notifications. Try again.');
      setStatus(before);
    } finally {
      setBusy(false);
    }
  };

  const disabled = busy || status === 'checking' || status === 'unsupported';

  const note = message ?? (status === 'blocked' ? failureMessage('blocked') : null);

  return (
    <>
      <SettingsRow
        divider={divider}
        icon={Bell}
        label="Notifications"
        accessory={
          status === 'checking' || busy ? (
            <ActivityIndicator color={theme.tint} size="small" />
          ) : (
            <Switch
              accessibilityLabel="Notifications"
              disabled={disabled}
              ios_backgroundColor={theme.backgroundSelected}
              onValueChange={(next) => {
                void change(next);
              }}
              thumbColor={theme.onTint}
              trackColor={{ false: theme.backgroundSelected, true: theme.tint }}
              value={status === 'on'}
            />
          )
        }
      />

      {note ? (
        <View style={styles.note}>
          <ThemedText
            accessibilityLiveRegion="polite"
            style={[styles.body, message ? { color: theme.danger } : null]}
            themeColor={message ? undefined : 'textSecondary'}
          >
            {note}
          </ThemedText>

          {status === 'blocked' || needsSettings ? (
            <Pressable
              accessibilityRole="link"
              onPress={() => {
                void Linking.openSettings().catch(() => undefined);
              }}
              style={styles.link}
            >
              <ThemedText style={[styles.body, { color: theme.tint }]}>
                Open phone settings
              </ThemedText>
            </Pressable>
          ) : null}
        </View>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  note: {
    paddingLeft: SETTINGS_ROW_INSET,
    paddingRight: Spacing.three,
    paddingBottom: Spacing.two + Spacing.half,
    gap: Spacing.one,
  },
  body: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  link: {
    minHeight: 32,
    justifyContent: 'center',
  },
});
