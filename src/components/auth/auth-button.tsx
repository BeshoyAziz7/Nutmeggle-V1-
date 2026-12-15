import { Pressable, StyleSheet, Text, View } from 'react-native';

import { AuthColors } from '@/components/auth/auth-theme';

type AuthButtonProps = {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  busy?: boolean;
};

export function AuthButton({ label, onPress, disabled = false, busy = false }: AuthButtonProps) {
  const isDisabled = disabled || busy;

  return (
    <View style={[styles.wrap, isDisabled && styles.disabled]}>
      <Pressable
        accessibilityRole="button"
        accessibilityState={{ busy, disabled: isDisabled }}
        disabled={isDisabled}
        onPress={onPress}
        style={({ pressed }) => [styles.button, pressed && !isDisabled && styles.pressed]}
      >
        <Text style={styles.label}>{busy ? 'Please wait' : label}</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    marginTop: 32,
  },
  button: {
    alignItems: 'center',
    backgroundColor: AuthColors.text,
    borderRadius: 12,
    justifyContent: 'center',
    minHeight: 52,
    paddingHorizontal: 24,
    paddingVertical: 12,
  },
  label: {
    color: '#000000',
    fontSize: 16,
    fontWeight: '500',
  },
  pressed: {
    opacity: 0.88,
  },
  disabled: {
    opacity: 0.5,
  },
});
