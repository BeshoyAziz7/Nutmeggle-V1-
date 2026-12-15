import { Activity } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { DetailCard } from '@/components/matches/detail/detail-card';
import { TeamBadge } from '@/components/matches/team-badge';
import { ThemedText } from '@/components/themed-text';
import { Spacing, type ThemeColor } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { FormMatch, FormResult } from '@/lib/match-detail';

type TeamFormSide = {
  name: string;
  short?: string | null;
  crest?: string | null;
  form: FormMatch[];
};

type TeamFormProps = {
  home: TeamFormSide;
  away: TeamFormSide;
};

const CHIP_LETTER: Record<FormResult, string> = { win: 'W', draw: 'D', loss: 'L' };

const CHIP_PALETTE: Record<FormResult, { color: ThemeColor; background: ThemeColor }> = {
  win: { color: 'success', background: 'successMuted' },
  draw: { color: 'textSecondary', background: 'backgroundSelected' },
  loss: { color: 'danger', background: 'dangerMuted' },
};

function FormRow({ side }: { side: TeamFormSide }) {
  const theme = useTheme();
  const label = side.short?.trim() || side.name;

  const spoken =
    side.form.length === 0
      ? `${side.name} has no finished matches yet`
      : `${side.name} form, most recent first: ${side.form
          .map((match) => match.summary)
          .join('; ')}`;

  return (
    <View accessibilityLabel={spoken} accessible style={styles.row}>
      <TeamBadge crest={side.crest} name={side.name} short={side.short} size={28} />
      <ThemedText numberOfLines={1} style={styles.name} type="smallBold">
        {label}
      </ThemedText>

      {side.form.length === 0 ? (
        <ThemedText themeColor="textSecondary" type="caption">
          No results
        </ThemedText>
      ) : (
        <View style={styles.chips}>
          {side.form.map((match) => {
            const palette = CHIP_PALETTE[match.result];
            return (
              <View
                key={match.fixtureId}
                style={[styles.chip, { backgroundColor: theme[palette.background] }]}
              >
                <ThemedText style={[styles.chipText, { color: theme[palette.color] }]}>
                  {CHIP_LETTER[match.result]}
                </ThemedText>
              </View>
            );
          })}
        </View>
      )}
    </View>
  );
}

export function TeamForm({ home, away }: TeamFormProps) {
  const shown = Math.max(home.form.length, away.form.length);
  const caption =
    shown === 0
      ? 'No results yet'
      : shown === 1
        ? '1 match · newest first'
        : `Last ${shown} matches · newest first`;

  return (
    <DetailCard caption={caption} icon={Activity} title="Form" tone="neutral">
      {shown === 0 ? (
        <ThemedText themeColor="textSecondary" type="caption">
          No finished matches for either club yet.
        </ThemedText>
      ) : (
        <View style={styles.rows}>
          <FormRow side={home} />
          <FormRow side={away} />
        </View>
      )}
    </DetailCard>
  );
}

const CHIP_SIZE = 22;

const styles = StyleSheet.create({
  rows: {
    gap: Spacing.two + Spacing.half,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  name: {
    flex: 1,
    minWidth: 0,
  },
  chips: {
    flexDirection: 'row',
    gap: Spacing.one,
  },
  chip: {
    width: CHIP_SIZE,
    height: CHIP_SIZE,
    borderRadius: 7,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipText: {
    fontSize: 11,
    lineHeight: 14,
    fontWeight: '700',
  },
});
