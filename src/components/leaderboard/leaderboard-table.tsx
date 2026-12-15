import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition, useReducedMotion } from 'react-native-reanimated';

import { CountUpText } from '@/components/leaderboard/count-up-text';
import {
  POINTS_COUNT_MS,
  POINTS_COUNT_STEPS,
  describeEntry,
  medalColor,
} from '@/components/leaderboard/leaderboard-utils';
import { MovementArrow } from '@/components/leaderboard/movement-arrow';
import { ThemedText } from '@/components/themed-text';
import { Fonts, Spacing } from '@/constants/theme';
import { useRankGlow } from '@/hooks/use-rank-glow';
import { useTheme } from '@/hooks/use-theme';
import type { LeaderboardEntry } from '@/lib/leaderboard';

export const RANK_WIDTH = 44;
export const POINTS_WIDTH = 46;
export const EXACT_WIDTH = 56;

const MAX_STAGGER = 14;

type LeaderboardTableProps = {
  entries: LeaderboardEntry[];
  countUpKey?: number;
};

export function LeaderboardTable({ entries, countUpKey = 0 }: LeaderboardTableProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.table,
        { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected },
      ]}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={[styles.headerRow, { backgroundColor: theme.backgroundSelected }]}
      >
        <ThemedText style={[styles.cell, styles.rankCell, styles.headerLabel]} type="caption">
          #
        </ThemedText>
        <ThemedText style={[styles.cell, styles.nameCell, styles.headerLabel]} type="caption">
          Player
        </ThemedText>
        <ThemedText
          style={[styles.cell, styles.pointsCell, styles.numeric, styles.headerLabel]}
          type="caption"
        >
          Pts
        </ThemedText>
        <ThemedText
          style={[styles.cell, styles.exactCell, styles.numeric, styles.headerLabel]}
          type="caption"
        >
          Exact
        </ThemedText>
      </View>

      {entries.map((entry, index) => (
        <Row countUpKey={countUpKey} entry={entry} index={index} key={entry.username} />
      ))}
    </View>
  );
}

type RowProps = {
  entry: LeaderboardEntry;
  index: number;
  countUpKey: number;
};

function Row({ entry, index, countUpKey }: RowProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const glowStyle = useRankGlow(
    entry.rank,
    entry.movement,
    entry.isMe,
    Math.min(index, MAX_STAGGER) * 26 + 120
  );
  const medal = medalColor(entry.rank);

  return (
    <Animated.View
      accessibilityLabel={describeEntry(entry)}
      accessible
      entering={FadeInDown.delay(Math.min(index, MAX_STAGGER) * 26).duration(340)}
      layout={reduceMotion ? undefined : LinearTransition.duration(240)}
      style={[
        styles.row,
        index > 0 && {
          borderTopColor: theme.backgroundSelected,
          borderTopWidth: StyleSheet.hairlineWidth,
        },
        entry.isMe && { backgroundColor: theme.tintMuted },
      ]}
    >
      {entry.isMe ? (
        <>
          <View pointerEvents="none" style={[styles.accent, { backgroundColor: theme.tint }]} />
          <Animated.View
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            pointerEvents="none"
            style={[
              styles.glow,
              { backgroundColor: theme.tintMuted, borderColor: theme.tint },
              glowStyle,
            ]}
          />
        </>
      ) : null}

      <View style={[styles.cell, styles.rankCell, styles.rankInner]}>
        <ThemedText style={[styles.rankText, medal ? { color: medal } : null]} type="smallBold">
          {entry.rank}
        </ThemedText>
        <MovementArrow movement={entry.movement} />
      </View>

      <View style={[styles.cell, styles.nameCell, styles.nameInner]}>
        <ThemedText numberOfLines={1} style={styles.username} type="smallBold">
          {entry.username}
        </ThemedText>
        {entry.isMe ? (
          <View style={[styles.chip, { backgroundColor: theme.tint }]}>
            <ThemedText style={[styles.chipText, { color: theme.onTint }]} type="caption">
              You
            </ThemedText>
          </View>
        ) : null}
      </View>

      <CountUpText
        count={entry.points}
        durationMs={POINTS_COUNT_MS}
        key={countUpKey}
        steps={POINTS_COUNT_STEPS}
        style={[styles.cell, styles.pointsCell, styles.numeric, styles.pointsText]}
        type="smallBold"
      />
      <ThemedText
        style={[styles.cell, styles.exactCell, styles.numeric]}
        themeColor="textSecondary"
        type="small"
      >
        {entry.exactScores}
      </ThemedText>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  table: {
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  headerLabel: {},
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    minHeight: 50,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
  },
  accent: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    width: 3,
  },
  glow: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderWidth: 1,
  },
  cell: {
    flexShrink: 0,
  },
  numeric: {
    textAlign: 'right',
  },
  rankCell: {
    width: RANK_WIDTH,
  },
  rankInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
  },
  nameCell: {
    flex: 1,
    minWidth: 0,
  },
  pointsCell: {
    width: POINTS_WIDTH,
  },
  exactCell: {
    width: EXACT_WIDTH,
  },
  rankText: {
    fontSize: 15,
  },
  nameInner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  username: {
    flexShrink: 1,
  },
  chip: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: 999,
  },
  chipText: {
    fontWeight: '500',
  },
  pointsText: {
    fontFamily: Fonts.display,
    fontWeight: 'normal',
    fontSize: 16,
    fontVariant: ['tabular-nums'],
  },
});
