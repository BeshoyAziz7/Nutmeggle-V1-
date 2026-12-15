import type { LucideIcon } from 'lucide-react-native';
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export type PillButtonVariant = 'primary' | 'outline' | 'danger' | 'ghost';

type PillButtonProps = {
  label: string;
  onPress: () => void;
  variant?: PillButtonVariant;
  Icon?: LucideIcon;
  disabled?: boolean;
  busy?: boolean;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
};

export function PillButton({
  label,
  onPress,
  variant = 'primary',
  Icon,
  disabled = false,
  busy = false,
  accessibilityLabel,
  style,
}: PillButtonProps) {
  const theme = useTheme();
  const isDisabled = disabled || busy;

  const surface: Record<PillButtonVariant, ViewStyle> = {
    primary: { backgroundColor: theme.tint, borderColor: theme.tint },
    outline: { backgroundColor: 'transparent', borderColor: theme.backgroundSelected },
    danger: { backgroundColor: theme.dangerMuted, borderColor: theme.danger },
    ghost: { backgroundColor: 'transparent', borderColor: 'transparent' },
  };

  const foreground: Record<PillButtonVariant, string> = {
    primary: theme.onTint,
    outline: theme.tint,
    danger: theme.danger,
    ghost: theme.textSecondary,
  };

  const color = foreground[variant];

  return (
    <Pressable
      accessibilityLabel={accessibilityLabel ?? label}
      accessibilityRole="button"
      accessibilityState={{ busy, disabled: isDisabled }}
      disabled={isDisabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        surface[variant],
        isDisabled && styles.disabled,
        pressed && !isDisabled && styles.pressed,
        style,
      ]}
    >
      {busy ? (
        <ActivityIndicator color={color} size="small" />
      ) : Icon ? (
        <Icon color={color} size={18} strokeWidth={2.5} />
      ) : null}
      <ThemedText style={[styles.label, { color }]} type="smallBold">
        {label}
      </ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: 22,
    borderWidth: 1,
  },
  label: {
    flexShrink: 1,
  },
  pressed: {
    opacity: 0.82,
  },
  disabled: {
    opacity: 0.5,
  },
});
