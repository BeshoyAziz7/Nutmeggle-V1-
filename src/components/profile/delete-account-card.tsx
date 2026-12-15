import { Trash2 } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { SettingsGroup } from '@/components/profile/settings-group';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type DeleteAccountCardProps = {
  confirming: boolean;
  error: string | null;
  deleting: boolean;
  onToggle: () => void;
  onCancel: () => void;
  onConfirm: () => void;
};

export function DeleteAccountCard({
  confirming,
  error,
  deleting,
  onToggle,
  onCancel,
  onConfirm,
}: DeleteAccountCardProps) {
  const theme = useTheme();

  return (
    <SettingsGroup>
      <Pressable
        accessibilityLabel="Delete account"
        accessibilityRole="button"
        accessibilityState={{ busy: deleting, expanded: confirming }}
        disabled={deleting}
        onPress={onToggle}
        style={({ pressed }) => [styles.row, (pressed || deleting) && styles.pressed]}
      >
        <Trash2 color={theme.danger} size={18} strokeWidth={1.75} />
        <ThemedText style={[styles.label, { color: theme.danger }]}>
          {deleting ? 'Deleting\u2026' : 'Delete account'}
        </ThemedText>
      </Pressable>

      {confirming ? (
        <View accessibilityLiveRegion="polite">
          <View style={[styles.divider, { backgroundColor: theme.hairline }]} />

          <View style={styles.confirm}>
            <ThemedText style={styles.confirmTitle}>Delete your account?</ThemedText>

            <ThemedText style={styles.confirmBody} themeColor="textSecondary">
              This removes your profile, your picks and your leagues. A league you own passes to its
              longest-standing member, or is deleted when you are the only member. This cannot be
              undone.
            </ThemedText>

            <View style={styles.actions}>
              <Pressable
                accessibilityLabel="Cancel account deletion"
                accessibilityRole="button"
                disabled={deleting}
                onPress={onCancel}
                style={({ pressed }) => [
                  styles.cancelButton,
                  { borderColor: theme.hairline },
                  pressed && styles.pressed,
                ]}
              >
                <ThemedText style={styles.cancelLabel}>Cancel</ThemedText>
              </Pressable>

              <Pressable
                accessibilityLabel="Confirm account deletion"
                accessibilityRole="button"
                accessibilityState={{ busy: deleting }}
                disabled={deleting}
                onPress={onConfirm}
                style={({ pressed }) => [
                  styles.dangerButton,
                  { backgroundColor: theme.danger },
                  pressed && styles.pressed,
                ]}
              >
                <ThemedText style={[styles.dangerLabel, { color: theme.onTint }]}>
                  {deleting ? 'Deleting\u2026' : 'Delete account'}
                </ThemedText>
              </Pressable>
            </View>

            {error ? (
              <ThemedText
                accessibilityLiveRegion="polite"
                style={[styles.error, { color: theme.danger }]}
              >
                {error}
              </ThemedText>
            ) : null}
          </View>
        </View>
      ) : null}
    </SettingsGroup>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 52,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
  },
  label: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '500',
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  confirm: {
    gap: Spacing.two,
    padding: Spacing.three,
  },
  confirmTitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  confirmBody: {
    fontSize: 12,
    lineHeight: 18,
    fontWeight: '500',
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  cancelButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelLabel: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  dangerButton: {
    flex: 1,
    minHeight: 44,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dangerLabel: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  error: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  pressed: {
    opacity: 0.6,
  },
});
