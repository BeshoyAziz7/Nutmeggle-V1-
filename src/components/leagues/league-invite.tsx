import { Share2 } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { ThemedText } from '@/components/themed-text';
import { PillButton } from '@/components/ui/pill-button';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { shareLeagueInvite } from '@/lib/leagues';

type LeagueInviteProps = {
  name: string;
  code: string;
};

export function LeagueInvite({ name, code }: LeagueInviteProps) {
  const theme = useTheme();
  const [sharing, setSharing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const share = async () => {
    if (sharing) {
      return;
    }

    setSharing(true);
    setError(null);

    try {
      await shareLeagueInvite(name, code);
    } catch (shareError) {
      const cancelled =
        typeof shareError === 'object' &&
        shareError !== null &&
        'name' in shareError &&
        (shareError as { name?: unknown }).name === 'AbortError';

      if (!cancelled) {
        setError('Could not share the invite. Copy the code above instead.');
      }
    } finally {
      setSharing(false);
    }
  };

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected },
      ]}
    >
      <View style={styles.heading}>
        <View style={styles.headingLabel}>
          <View style={[styles.iconChip, { backgroundColor: theme.tintMuted }]}>
            <Share2 color={theme.tint} size={13} strokeWidth={2.5} />
          </View>
          <ThemedText themeColor="textSecondary" type="caption">
            Invite code
          </ThemedText>
        </View>
        <ThemedText themeColor="textSecondary" type="caption">
          Friends join with this
        </ThemedText>
      </View>

      <View style={styles.row}>
        <View
          style={[styles.codeBox, { backgroundColor: theme.tintMuted, borderColor: theme.tint }]}
        >
          <ThemedText selectable style={[styles.code, { color: theme.tint }]}>
            {code}
          </ThemedText>
        </View>

        <PillButton
          accessibilityLabel={`Share the invite code ${code}`}
          busy={sharing}
          disabled={sharing}
          Icon={Share2}
          label="Share"
          onPress={() => void share()}
          variant="outline"
        />
      </View>

      {error ? (
        <ThemedText accessibilityLiveRegion="polite" style={{ color: theme.danger }} type="caption">
          {error}
        </ThemedText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: 18,
    borderWidth: 1,
  },
  heading: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  headingLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  iconChip: {
    width: 22,
    height: 22,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
  },
  codeBox: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: 14,
    borderWidth: 1,
    borderStyle: 'dashed',
  },
  code: {
    fontFamily: Fonts.mono,
    fontSize: 26,
    lineHeight: 32,
    fontWeight: '600',
    letterSpacing: 3,
  },
});
