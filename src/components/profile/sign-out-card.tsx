import { LogOut } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';

import { SettingsGroup } from '@/components/profile/settings-group';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type SignOutCardProps = {
  confirming: boolean;
  error: string | null;
  signingOut: boolean;
  onToggle: () => void;
  onCancel: () => void;
  onConfirm: () => void;
};

export function SignOutCard({
  confirming,
  error,
  signingOut,
  onToggle,
  onCancel,
  onConfirm,
}: SignOutCardProps) {
  const theme = useTheme();

  return (
    <SettingsGroup>
      <Pressable
        accessibilityLabel="Sign out"
        accessibilityRole="button"
        accessibilityState={{ busy: signingOut, expanded: confirming }}
        disabled={signingOut}
        onPress={onToggle}
        style={({ pressed }) => [styles.row, (pressed || signingOut) && styles.pressed]}
      >
        <LogOut color={theme.danger} size={18} strokeWidth={1.75} />
        <ThemedText style={[styles.label, { color: theme.danger }]}>
          {signingOut ? 'Signing out\u2026' : 'Sign out'}
        </ThemedText>
      </Pressable>

      {confirming ? (
        <View accessibilityLiveRegion="polite">
          <View style={[styles.divider, { backgroundColor: theme.hairline }]} />

          <View style={styles.confirm}>
            <ThemedText style={styles.confirmTitle}>Sign out?</ThemedText>

            <View style={styles.actions}>
              <Pressable
                accessibilityLabel="Cancel sign out"
                accessibilityRole="button"
                disabled={signingOut}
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
                accessibilityLabel="Confirm sign out"
                accessibilityRole="button"
                accessibilityState={{ busy: signingOut }}
                disabled={signingOut}
                onPress={onConfirm}
                style={({ pressed }) => [
                  styles.dangerButton,
                  { backgroundColor: theme.danger },
                  pressed && styles.pressed,
                ]}
              >
                <ThemedText style={[styles.dangerLabel, { color: theme.onTint }]}>
                  {signingOut ? 'Signing out\u2026' : 'Sign out'}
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
