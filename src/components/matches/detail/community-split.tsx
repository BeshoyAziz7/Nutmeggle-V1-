import { Users } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { DetailCard } from '@/components/matches/detail/detail-card';
import { formatScore } from '@/components/matches/match-utils';
import type { Score } from '@/components/matches/types';
import { ThemedText } from '@/components/themed-text';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { PickSplit } from '@/lib/match-detail';

type CommunitySplitProps = {
  homeLabel: string;
  awayLabel: string;
  prediction: Score | null;
  split: PickSplit | null;
  error: string | null;
  emptyNote: string;
  splitReleased: boolean;
  weekOpen: boolean;
};

const MIN_SPLIT_PICKS = 5;

function sharesOf(counts: number[]): number[] {
  const total = counts.reduce((sum, count) => sum + count, 0);
  if (total === 0) {
    return counts.map(() => 0);
  }

  const exact = counts.map((count) => (count / total) * 100);
  const shares = exact.map(Math.floor);
  let left = 100 - shares.reduce((sum, share) => sum + share, 0);

  const byRemainder = exact
    .map((value, index) => ({ index, remainder: value - Math.floor(value) }))
    .sort((a, b) => b.remainder - a.remainder);

  for (let i = 0; left > 0; i += 1, left -= 1) {
    shares[byRemainder[i % byRemainder.length].index] += 1;
  }

  return shares;
}

export function CommunitySplit({
  homeLabel,
  awayLabel,
  prediction,
  split,
  error,
  emptyNote,
  splitReleased,
  weekOpen,
}: CommunitySplitProps) {
  const theme = useTheme();

  const counts = split ? [split.home, split.draw, split.away] : [0, 0, 0];
  const shares = sharesOf(counts);
  const total = split?.total ?? 0;
  const hasSplit = splitReleased && total >= MIN_SPLIT_PICKS;

  const rows = [
    { key: 'home', label: homeLabel, share: shares[0], color: theme.tint },
    { key: 'draw', label: 'Draw', share: shares[1], color: theme.chartBar },
    { key: 'away', label: awayLabel, share: shares[2], color: theme.textSecondary },
  ];

  const caption = error
    ? 'Not available'
    : !splitReleased
      ? 'After kickoff'
      : total === 0
        ? 'No picks yet'
        : total === 1
          ? '1 pick'
          : `${total} picks`;

  const spoken = `Community picks. ${shares[0]} percent picked ${homeLabel}, ${shares[1]} percent a draw, ${shares[2]} percent ${awayLabel}. ${total} ${
    total === 1 ? 'pick' : 'picks'
  }.`;

  return (
    <DetailCard caption={caption} icon={Users} title="Community picks">
      {hasSplit ? (
        <>
          <View accessibilityLabel={spoken} accessible style={styles.chart}>
            <View style={styles.bar}>
              {rows
                .filter((row) => row.share > 0)
                .map((row) => (
                  <View
                    key={row.key}
                    style={[styles.segment, { backgroundColor: row.color, flex: row.share }]}
                  />
                ))}
            </View>

            <View style={styles.legend}>
              {rows.map((row) => (
                <View key={row.key} style={styles.legendRow}>
                  <View style={[styles.dot, { backgroundColor: row.color }]} />
                  <ThemedText numberOfLines={1} style={styles.legendName} type="smallBold">
                    {row.label}
                  </ThemedText>
                  <ThemedText style={styles.legendValue} type="smallBold">
                    {`${row.share}%`}
                  </ThemedText>
                </View>
              ))}
            </View>
          </View>
        </>
      ) : (
        <ThemedText themeColor="textSecondary" type="caption">
          {error ??
            (!splitReleased
              ? weekOpen
                ? 'The split appears after picks close.'
                : emptyNote
              : total === 0
                ? emptyNote
                : `The split appears once ${MIN_SPLIT_PICKS} picks are in.`)}
        </ThemedText>
      )}

      {prediction ? (
        <View style={[styles.yourPick, { backgroundColor: theme.backgroundSelected }]}>
          <ThemedText type="caption">{`Your pick: ${formatScore(prediction)}`}</ThemedText>
        </View>
      ) : null}
    </DetailCard>
  );
}

const styles = StyleSheet.create({
  chart: {
    gap: Spacing.two + Spacing.half,
  },
  bar: {
    height: 12,
    flexDirection: 'row',
    gap: 2,
  },
  segment: {
    borderRadius: 999,
  },
  legend: {
    gap: Spacing.one + Spacing.half,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  legendName: {
    flex: 1,
    minWidth: 0,
  },
  legendValue: {
    fontVariant: ['tabular-nums'],
  },
  yourPick: {
    alignSelf: 'flex-start',
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: 999,
  },
});
