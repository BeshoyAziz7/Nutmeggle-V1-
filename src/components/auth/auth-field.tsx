import { useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type TextInputProps } from 'react-native';

import { AuthColors } from '@/components/auth/auth-theme';

export type AuthFieldTone = 'hint' | 'error' | 'success';

export type AuthFieldProps = Omit<TextInputProps, 'style'> & {
  label: string;
  message?: string | null;
  messageTone?: AuthFieldTone;
};

const MESSAGE_TONES: Record<AuthFieldTone, { color: string }> = {
  hint: { color: AuthColors.textDim },
  error: { color: AuthColors.danger },
  success: { color: AuthColors.success },
};

export function AuthField({
  label,
  message,
  messageTone = 'hint',
  onBlur,
  onFocus,
  secureTextEntry,
  ...inputProps
}: AuthFieldProps) {
  const [focused, setFocused] = useState(false);
  const [revealed, setRevealed] = useState(false);
  const isSecret = secureTextEntry === true;

  return (
    <View style={[styles.group, message !== undefined && styles.groupWithMessage]}>
      <View style={styles.labelRow}>
        <Text style={styles.label}>{label}</Text>

        {isSecret ? (
          <Pressable
            accessibilityLabel={revealed ? 'Hide password' : 'Show password'}
            accessibilityRole="button"
            hitSlop={8}
            onPress={() => setRevealed((value) => !value)}
          >
            <Text style={styles.toggle}>{revealed ? 'Hide' : 'Show'}</Text>
          </Pressable>
        ) : null}
      </View>

      <View>
        <TextInput
          {...inputProps}
          accessibilityLabel={inputProps.accessibilityLabel ?? label}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          placeholderTextColor={AuthColors.placeholder}
          secureTextEntry={isSecret && !revealed}
          selectionColor={AuthColors.mercury}
          style={[
            styles.input,
            { borderBottomColor: focused ? AuthColors.mercury : AuthColors.line },
          ]}
        />
      </View>

      {message !== undefined ? (
        <Text accessibilityLiveRegion="polite" style={[styles.message, MESSAGE_TONES[messageTone]]}>
          {message || ' '}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: {
    marginBottom: 24,
  },
  groupWithMessage: {
    marginBottom: 8,
  },
  labelRow: {
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  label: {
    color: AuthColors.textDim,
    fontSize: 14,
    lineHeight: 20,
  },
  toggle: {
    color: AuthColors.textDim,
    fontSize: 14,
    lineHeight: 20,
  },
  input: {
    color: AuthColors.text,
    fontSize: 16,
    lineHeight: 24,
    minHeight: 48,
    paddingHorizontal: 0,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  message: {
    fontSize: 12,
    lineHeight: 16,
    marginTop: 8,
    minHeight: 16,
  },
});
