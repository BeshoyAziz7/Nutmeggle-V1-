import { CircleCheck } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { getAuthErrorMessage } from '@/lib/auth-errors';
import { changeUsername, checkUsernameAvailable } from '@/lib/profile';
import { USERNAME_PATTERN } from '@/lib/validation';

const CHECK_DEBOUNCE_MS = 400;

const FORMAT_HINT = 'Use 3-20 lowercase letters, numbers or _';

type UsernameFormProps = {
  userId: string;
  currentUsername: string;
  onSaved: (username: string) => void;
};

type Tone = 'hint' | 'success' | 'danger';

type Mode = 'view' | 'edit';

type StatusInput = {
  error: string | null;
  taken: boolean;
  free: boolean;
  invalid: boolean;
  candidate: string;
};

function getStatus({ error, taken, free, invalid, candidate }: StatusInput): {
  text: string;
  tone: Tone;
} {
  if (error) {
    return { text: error, tone: 'danger' };
  }

  if (taken) {
    return { text: 'That username is already taken.', tone: 'danger' };
  }

  if (free) {
    return { text: `${candidate} is available.`, tone: 'success' };
  }

  return { text: `${FORMAT_HINT}.`, tone: invalid ? 'danger' : 'hint' };
}

export function UsernameForm({ userId, currentUsername, onSaved }: UsernameFormProps) {
  const theme = useTheme();

  const [mode, setMode] = useState<Mode>('view');
  const [value, setValue] = useState(currentUsername);
  const [baseline, setBaseline] = useState(currentUsername);
  const [check, setCheck] = useState<{ username: string; available: boolean } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const trimmed = value.trim();
  const wellFormed = USERNAME_PATTERN.test(trimmed);
  const unchanged = trimmed === baseline;

  useEffect(() => {
    if (mode !== 'edit' || saving || unchanged || !wellFormed) {
      return;
    }

    let cancelled = false;
    const timer = setTimeout(() => {
      void checkUsernameAvailable(trimmed).then((available) => {
        if (cancelled || available === null) {
          return;
        }
        setCheck({ username: trimmed, available });
      });
    }, CHECK_DEBOUNCE_MS);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [mode, saving, trimmed, unchanged, wellFormed]);

  const verdict = check && check.username === trimmed ? check : null;
  const taken = verdict?.available === false;
  const free = verdict?.available === true;
  const canSave = wellFormed && !unchanged && !taken && !saving;

  const startEditing = () => {
    setValue(currentUsername);
    setBaseline(currentUsername);
    setCheck(null);
    setError(null);
    setSaved(false);
    setMode('edit');
  };

  const cancelEditing = () => {
    setValue(currentUsername);
    setBaseline(currentUsername);
    setCheck(null);
    setError(null);
    setMode('view');
  };

  const onChangeText = (next: string) => {
    setValue(next.toLowerCase());
    setCheck(null);
    setError(null);
    setSaved(false);
  };

  const submit = async () => {
    if (!canSave) {
      return;
    }

    setSaving(true);
    setError(null);
    setSaved(false);

    try {
      const stored = await changeUsername(userId, trimmed);
      setBaseline(stored);
      setValue(stored);
      setCheck(null);
      setSaved(true);
      setMode('view');
      onSaved(stored);
    } catch (submitError) {
      setError(getAuthErrorMessage(submitError));
    } finally {
      setSaving(false);
    }
  };

  if (mode === 'view') {
    return (
      <View style={styles.form}>
        <ThemedText style={styles.intro} themeColor="textSecondary">
          This is the name other players see.
        </ThemedText>

        <View
          accessibilityLabel={`Current username: ${currentUsername}`}
          accessible
          style={[
            styles.nameBox,
            { backgroundColor: theme.background, borderColor: theme.hairline },
          ]}
        >
          <ThemedText style={styles.nameLabel} themeColor="textSecondary">
            Current username
          </ThemedText>
          <ThemedText ellipsizeMode="tail" numberOfLines={1} style={styles.name}>
            {currentUsername}
          </ThemedText>
        </View>

        {saved ? (
          <View accessibilityLiveRegion="polite" style={styles.messageRow}>
            <CircleCheck color={theme.success} size={14} strokeWidth={2} />
            <ThemedText style={[styles.message, { color: theme.success }]}>
              Username changed.
            </ThemedText>
          </View>
        ) : null}

        <Pressable
          accessibilityLabel="Change username"
          accessibilityRole="button"
          onPress={startEditing}
          style={({ pressed }) => [
            styles.submit,
            { backgroundColor: theme.tint },
            pressed && styles.pressed,
          ]}
        >
          <ThemedText style={[styles.submitLabel, { color: theme.onTint }]}>
            Change username
          </ThemedText>
        </Pressable>
      </View>
    );
  }

  const message = getStatus({
    error,
    taken,
    free,
    invalid: !wellFormed && trimmed.length > 0,
    candidate: trimmed,
  });
  const messageColor =
    message.tone === 'danger'
      ? theme.danger
      : message.tone === 'success'
        ? theme.success
        : theme.textSecondary;

  return (
    <View style={styles.form}>
      <ThemedText style={styles.intro} themeColor="textSecondary">
        This is the name other players see.
      </ThemedText>

      <View
        style={[
          styles.inputRow,
          { backgroundColor: theme.background, borderColor: theme.hairline },
        ]}
      >
        <TextInput
          accessibilityLabel="New username"
          autoCapitalize="none"
          autoComplete="username-new"
          autoCorrect={false}
          autoFocus
          editable={!saving}
          maxLength={20}
          onChangeText={onChangeText}
          onSubmitEditing={submit}
          placeholder="striker09"
          placeholderTextColor={theme.textSecondary}
          returnKeyType="done"
          selectionColor={theme.tint}
          style={[styles.input, { color: theme.text }]}
          textContentType="username"
          value={value}
        />
      </View>

      <View accessibilityLiveRegion="polite" style={styles.messageSlot}>
        {message.tone === 'success' ? (
          <View style={styles.messageRow}>
            <CircleCheck color={messageColor} size={14} strokeWidth={2} />
            <ThemedText style={[styles.message, { color: messageColor }]}>
              {message.text}
            </ThemedText>
          </View>
        ) : (
          <ThemedText style={[styles.message, { color: messageColor }]}>{message.text}</ThemedText>
        )}
      </View>

      <Pressable
        accessibilityLabel="Save username"
        accessibilityRole="button"
        accessibilityState={{ busy: saving, disabled: !canSave }}
        disabled={!canSave}
        onPress={submit}
        style={[styles.submit, { backgroundColor: theme.tint, opacity: canSave ? 1 : 0.4 }]}
      >
        <ThemedText style={[styles.submitLabel, { color: theme.onTint }]}>
          {saving ? 'Saving\u2026' : 'Save username'}
        </ThemedText>
      </Pressable>

      <Pressable
        accessibilityLabel="Cancel username change"
        accessibilityRole="button"
        disabled={saving}
        onPress={cancelEditing}
        style={({ pressed }) => [styles.cancel, pressed && styles.pressed]}
      >
        <ThemedText style={styles.cancelLabel} themeColor="textSecondary">
          Cancel
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  form: {
    gap: Spacing.two,
  },
  intro: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  nameBox: {
    borderRadius: 10,
    borderWidth: 1,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    gap: 2,
  },
  nameLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  name: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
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
  messageSlot: {
    minHeight: 16,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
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
  cancel: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelLabel: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  pressed: {
    opacity: 0.6,
  },
});
