import { useState } from 'react';
import { StyleSheet, TextInput, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { PillButton } from '@/components/ui/pill-button';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { createLeague, joinLeague, type JoinedLeague } from '@/lib/leagues';

export type LeagueFormMode = 'create' | 'join';

const MIN_NAME_LENGTH = 3;
const MAX_NAME_LENGTH = 40;
const JOIN_CODE_PATTERN = /^[A-Z0-9]{6}$/;

type LeagueFormProps = {
  mode: LeagueFormMode;
  onCancel: () => void;
  onDone: (league: JoinedLeague) => void;
};

export function LeagueForm({ mode, onCancel, onDone }: LeagueFormProps) {
  const theme = useTheme();
  const creating = mode === 'create';

  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [touched, setTouched] = useState(false);

  const trimmed = value.trim();
  const invalidReason = creating
    ? trimmed.length > 0 && trimmed.length < MIN_NAME_LENGTH
      ? `League names need at least ${MIN_NAME_LENGTH} characters.`
      : trimmed.length > MAX_NAME_LENGTH
        ? `League names can be at most ${MAX_NAME_LENGTH} characters.`
        : null
    : trimmed.length > 0 && !JOIN_CODE_PATTERN.test(trimmed)
      ? 'Join codes are 6 letters or numbers.'
      : null;

  const canSubmit = trimmed.length > 0 && invalidReason === null && !busy;
  const showError = touched && invalidReason !== null;

  const submit = async () => {
    setTouched(true);

    if (!canSubmit) {
      return;
    }

    setBusy(true);
    setError(null);

    try {
      const league = creating ? await createLeague(trimmed) : await joinLeague(trimmed);
      setBusy(false);
      onDone(league);
    } catch (submitError) {
      setError(submitError instanceof Error ? submitError.message : 'Something went wrong.');
      setBusy(false);
    }
  };

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected },
      ]}
    >
      <View style={styles.field}>
        <ThemedText style={styles.label} themeColor="textSecondary" type="caption">
          {creating ? 'League name' : 'Join code'}
        </ThemedText>
        <TextInput
          accessibilityLabel={creating ? 'League name' : 'League join code'}
          autoCapitalize={creating ? 'sentences' : 'characters'}
          autoCorrect={false}
          autoFocus
          editable={!busy}
          maxLength={creating ? MAX_NAME_LENGTH : undefined}
          onBlur={() => setTouched(true)}
          onChangeText={(text) =>
            setValue(
              creating
                ? text
                : text
                    .replace(/[^a-z0-9]/gi, '')
                    .toUpperCase()
                    .slice(0, 6)
            )
          }
          onSubmitEditing={() => void submit()}
          placeholder={creating ? 'Sunday Six-A-Side' : 'ABC123'}
          placeholderTextColor={theme.textSecondary}
          returnKeyType="done"
          selectionColor={theme.tint}
          style={[
            styles.input,
            creating ? null : styles.codeInput,
            {
              backgroundColor: theme.background,
              borderColor: theme.backgroundSelected,
              color: theme.text,
            },
          ]}
          value={value}
        />
        <ThemedText themeColor="textSecondary" type="caption">
          {creating
            ? '3 to 40 characters. You can share the code once it is made.'
            : 'Ask the league creator for the 6-character code.'}
        </ThemedText>
        {showError ? (
          <ThemedText accessibilityLiveRegion="polite" style={{ color: theme.danger }} type="small">
            {invalidReason}
          </ThemedText>
        ) : null}
      </View>

      {error ? (
        <ThemedText style={{ color: theme.danger }} type="small">
          {error}
        </ThemedText>
      ) : null}

      <View style={styles.actions}>
        <PillButton
          busy={busy}
          disabled={!canSubmit}
          label={creating ? 'Create league' : 'Join league'}
          onPress={() => void submit()}
          style={styles.grow}
        />
        <PillButton
          disabled={busy}
          label="Cancel"
          onPress={onCancel}
          variant="ghost"
          style={styles.grow}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: 18,
    borderWidth: 1,
  },
  field: {
    gap: Spacing.one,
  },
  label: {},
  input: {
    minHeight: 48,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 14,
    borderWidth: 1,
    fontSize: 16,
  },
  codeInput: {
    fontFamily: Fonts.mono,
    fontSize: 22,
    letterSpacing: 2,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  grow: {
    flex: 1,
  },
});
