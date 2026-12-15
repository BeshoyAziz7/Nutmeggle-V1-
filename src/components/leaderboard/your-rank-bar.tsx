import { CircleHelp } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';

import { CountUpText } from '@/components/leaderboard/count-up-text';
import {
  POINTS_COUNT_MS,
  POINTS_COUNT_STEPS,
  exactLabel,
  medalColor,
  movementLabel,
  pointsLabel,
  withAlpha,
} from '@/components/leaderboard/leaderboard-utils';
import { MovementArrow } from '@/components/leaderboard/movement-arrow';
import { ThemedText } from '@/components/themed-text';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import type { LeaderboardEntry } from '@/lib/leaderboard';

type YourRankBarProps = {
  me: LeaderboardEntry | null;
  total: number;
  emptyHint: string;
  countUpKey?: number;
};

export function YourRankBar({ me, total, emptyHint, countUpKey = 0 }: YourRankBarProps) {
  const theme = useTheme();
  const movement = me ? movementLabel(me.movement) : null;

  return (
    <View
      style={[
        styles.bar,
        {
          backgroundColor: theme.backgroundElement,
          borderColor: me ? theme.tint : theme.backgroundSelected,
        },
      ]}
    >
      {me ? (
        <>
          <RankBadge rank={me.rank} />
          <View style={styles.identity}>
            <ThemedText themeColor="textSecondary" type="caption">
              Your position
            </ThemedText>
            <ThemedText numberOfLines={1} style={styles.username} type="smallBold">
              {me.username}
            </ThemedText>
            <ThemedText themeColor="textSecondary" type="caption">
              {total === 1 ? '1 player' : `${total} players`}
            </ThemedText>
          </View>
          <View
            accessibilityLabel={`${pointsLabel(me.points)}, ${exactLabel(
              me.exactScores
            )}${movement ? `, ${movement}` : ''}`}
            accessible
            style={styles.stats}
          >
            <View style={styles.pointsRow}>
              <CountUpText
                count={me.points}
                durationMs={POINTS_COUNT_MS}
                format={pointsLabel}
                key={countUpKey}
                steps={POINTS_COUNT_STEPS}
                style={styles.points}
                type="smallBold"
              />
              <MovementArrow movement={me.movement} size={12} />
            </View>
            <ThemedText themeColor="textSecondary" type="caption">
              {exactLabel(me.exactScores)}
            </ThemedText>
          </View>
        </>
      ) : (
        <>
          <View style={[styles.badge, { backgroundColor: theme.backgroundSelected }]}>
            <CircleHelp color={theme.textSecondary} size={20} strokeWidth={2.5} />
          </View>
          <View style={styles.identity}>
            <ThemedText type="smallBold">You are not ranked yet</ThemedText>
            <ThemedText themeColor="textSecondary" type="caption">
              {emptyHint}
            </ThemedText>
          </View>
        </>
      )}
    </View>
  );
}

function RankBadge({ rank }: { rank: number }) {
  const theme = useTheme();
  const medal = medalColor(rank);

  return (
    <View
      accessibilityLabel={`Your rank, number ${rank}`}
      accessible
      style={[
        styles.badge,
        {
          backgroundColor: medal ? withAlpha(medal, 0.18) : theme.tintMuted,
          borderColor: medal ?? theme.tint,
          borderWidth: 1,
        },
      ]}
    >
      <ThemedText style={[styles.badgeText, medal ? { color: medal } : null]} type="smallBold">
        {rank}
      </ThemedText>
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    minHeight: 64,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: 18,
    borderWidth: 1,
  },
  badge: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  badgeText: {
    fontSize: 18,
  },
  identity: {
    flex: 1,
    minWidth: 0,
  },
  username: {
    fontSize: 16,
  },
  stats: {
    alignItems: 'flex-end',
  },
  pointsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  points: {
    fontFamily: Fonts.display,
    fontWeight: 'normal',
    fontSize: 18,
    fontVariant: ['tabular-nums'],
  },
});
