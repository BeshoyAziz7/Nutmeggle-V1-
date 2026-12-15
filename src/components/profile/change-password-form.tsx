import { CircleCheck, Eye, EyeOff } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getAuthErrorMessage } from '@/lib/auth-errors';
import { changePassword } from '@/lib/profile';
import { MIN_PASSWORD_LENGTH } from '@/lib/validation';

export function ChangePasswordForm() {
  const theme = useTheme();

  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [revealed, setRevealed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  const problem =
    password.length === 0
      ? null
      : password.length < MIN_PASSWORD_LENGTH
        ? `Use at least ${MIN_PASSWORD_LENGTH} characters.`
        : confirm.length > 0 && password !== confirm
          ? 'Both passwords must match.'
          : null;

  const canSubmit = password.length >= MIN_PASSWORD_LENGTH && password === confirm && !saving;

  const onPasswordChange = (next: string) => {
    setPassword(next);
    setError(null);
  };

  const onConfirmChange = (next: string) => {
    setConfirm(next);
    setError(null);
  };

  const submit = async () => {
    if (!canSubmit) {
      return;
    }

    setSaving(true);
    setError(null);

    try {
      await changePassword(password);
      setSaving(false);
      setDone(true);
    } catch (submitError) {
      setError(getAuthErrorMessage(submitError));
      setSaving(false);
    }
  };

  const message = problem ?? error;

  if (done) {
    return (
      <View accessibilityLiveRegion="polite" style={styles.done}>
        <CircleCheck color={theme.success} size={20} strokeWidth={1.75} />
        <View style={styles.doneText}>
          <ThemedText style={[styles.doneTitle, { color: theme.success }]}>
            Password changed
          </ThemedText>
          <ThemedText style={styles.doneHint} themeColor="textSecondary">
            Use it next time you sign in.
          </ThemedText>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.form}>
      <PasswordField
        label="New password"
        onChangeText={onPasswordChange}
        onSubmitEditing={submit}
        revealed={revealed}
        toggleReveal={() => setRevealed((value) => !value)}
        value={password}
      />

      <PasswordField
        label="Confirm new password"
        onChangeText={onConfirmChange}
        onSubmitEditing={submit}
        revealed={revealed}
        toggleReveal={() => setRevealed((value) => !value)}
        value={confirm}
      />

      <View style={styles.messageSlot}>
        {message ? (
          <ThemedText
            accessibilityLiveRegion="polite"
            style={[styles.message, { color: theme.danger }]}
          >
            {message}
          </ThemedText>
        ) : null}
      </View>

      <Pressable
        accessibilityLabel="Update password"
        accessibilityRole="button"
        accessibilityState={{ busy: saving, disabled: !canSubmit }}
        disabled={!canSubmit}
        onPress={submit}
        style={[styles.submit, { backgroundColor: theme.tint, opacity: canSubmit ? 1 : 0.4 }]}
      >
        <ThemedText style={[styles.submitLabel, { color: theme.onTint }]}>
          {saving ? 'Saving\u2026' : 'Update password'}
        </ThemedText>
      </Pressable>
    </View>
  );
}

type PasswordFieldProps = {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  revealed: boolean;
  toggleReveal: () => void;
  onSubmitEditing: () => void;
};

function PasswordField({
  label,
  value,
  onChangeText,
  revealed,
  toggleReveal,
  onSubmitEditing,
}: PasswordFieldProps) {
  const theme = useTheme();
  const RevealIcon = revealed ? EyeOff : Eye;

  return (
    <View
      style={[styles.inputRow, { backgroundColor: theme.background, borderColor: theme.hairline }]}
    >
      <TextInput
        accessibilityLabel={label}
        autoCapitalize="none"
        autoComplete="new-password"
        onChangeText={onChangeText}
        onSubmitEditing={onSubmitEditing}
        placeholder={label}
        placeholderTextColor={theme.textSecondary}
        secureTextEntry={!revealed}
        selectionColor={theme.tint}
        style={[styles.input, { color: theme.text }]}
        value={value}
      />

      <Pressable
        accessibilityLabel={revealed ? 'Hide passwords' : 'Show passwords'}
        accessibilityRole="button"
        hitSlop={4}
        onPress={toggleReveal}
        style={styles.revealButton}
      >
        <RevealIcon color={theme.textSecondary} size={18} strokeWidth={1.75} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: Spacing.two,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 10,
    borderWidth: 1,
    paddingLeft: Spacing.three,
  },
  input: {
    flex: 1,
    minHeight: 44,
    fontSize: 16,
  },
  revealButton: {
    width: 44,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  messageSlot: {
    minHeight: 16,
  },
  message: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  submit: {
    minHeight: 48,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitLabel: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  done: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    paddingVertical: Spacing.two,
  },
  doneText: {
    flex: 1,
    gap: 2,
  },
  doneTitle: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  doneHint: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
});
