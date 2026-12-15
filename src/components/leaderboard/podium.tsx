import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition, useReducedMotion } from 'react-native-reanimated';

import { CountUpText } from '@/components/leaderboard/count-up-text';
import {
  POINTS_COUNT_MS,
  POINTS_COUNT_STEPS,
  describeEntry,
  exactLabel,
  medalColor,
  withAlpha,
} from '@/components/leaderboard/leaderboard-utils';
import { MovementArrow } from '@/components/leaderboard/movement-arrow';
import { AvatarRing } from '@/components/profile/avatar-ring';
import { ThemedText } from '@/components/themed-text';
import { Fonts, Spacing } from '@/constants/theme';
import { useRankGlow } from '@/hooks/use-rank-glow';
import { useTheme } from '@/hooks/use-theme';
import type { LeaderboardEntry } from '@/lib/leaderboard';

const SLOTS = [1, 0, 2] as const;

const STEP_HEIGHT: readonly number[] = [40, 56, 28];

const MEDALLION_SIZE: readonly number[] = [48, 60, 44];

const HALO_PAD = 18;

type PodiumProps = {
  entries: LeaderboardEntry[];
  idPrefix?: string;
  countUpKey?: number;
};

export function Podium({ entries, idPrefix = 'podium', countUpKey = 0 }: PodiumProps) {
  const top = entries.slice(0, SLOTS.length);

  return (
    <View style={styles.podium}>
      {SLOTS.map((entryIndex, slot) => {
        const entry = top[entryIndex] ?? null;

        return (
          <Column
            countUpKey={countUpKey}
            entry={entry}
            idPrefix={`${idPrefix}-slot-${slot}`}
            key={entry?.username ?? `empty-${slot}`}
            slot={slot}
          />
        );
      })}
    </View>
  );
}

type ColumnProps = {
  entry: LeaderboardEntry | null;
  slot: number;
  idPrefix: string;
  countUpKey: number;
};

function Column({ entry, slot, idPrefix, countUpKey }: ColumnProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const glowStyle = useRankGlow(
    entry?.rank ?? 0,
    entry?.movement ?? null,
    entry?.isMe ?? false,
    slot * 60 + 120
  );

  if (!entry) {
    return <View style={styles.column} />;
  }

  const medal = medalColor(entry.rank) ?? theme.tint;
  const medallion = MEDALLION_SIZE[slot];

  return (
    <Animated.View
      accessibilityLabel={describeEntry(entry)}
      accessible
      entering={FadeInDown.delay(slot * 60).duration(280)}
      layout={reduceMotion ? undefined : LinearTransition.duration(260)}
      style={styles.column}
    >
      <View style={styles.medallion}>
        <Animated.View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          pointerEvents="none"
          style={[
            styles.halo,
            {
              width: medallion + HALO_PAD,
              height: medallion + HALO_PAD,
              borderRadius: (medallion + HALO_PAD) / 2,
              top: -HALO_PAD / 2,
              left: -HALO_PAD / 2,
              backgroundColor: theme.tintMuted,
              borderColor: theme.tint,
            },
            glowStyle,
          ]}
        />
        <AvatarRing idPrefix={`${idPrefix}-avatar`} name={entry.username} size={medallion} />
      </View>

      <ThemedText numberOfLines={1} style={styles.name} type="smallBold">
        {entry.username}
      </ThemedText>

      <View style={styles.pointsRow}>
        <CountUpText
          count={entry.points}
          durationMs={POINTS_COUNT_MS}
          key={countUpKey}
          steps={POINTS_COUNT_STEPS}
          style={[styles.points, { color: medal }]}
        />
        <MovementArrow movement={entry.movement} size={12} />
      </View>
      <ThemedText themeColor="textSecondary" type="caption">
        {exactLabel(entry.exactScores)}
      </ThemedText>

      <View
        style={[
          styles.step,
          {
            height: STEP_HEIGHT[slot],
            backgroundColor: withAlpha(medal, 0.14),
            borderColor: withAlpha(medal, 0.28),
          },
        ]}
      >
        <ThemedText style={[styles.stepRank, { color: medal }]} type="smallBold">
          {entry.rank}
        </ThemedText>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  podium: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: Spacing.two,
  },
  column: {
    flex: 1,
    alignItems: 'center',
    gap: 4,
  },
  medallion: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  halo: {
    position: 'absolute',
    borderWidth: 1,
  },
  name: {
    maxWidth: '100%',
    textAlign: 'center',
  },
  pointsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  points: {
    fontFamily: Fonts.display,
    fontWeight: 'normal',
    fontSize: 24,
    lineHeight: 28,
    fontVariant: ['tabular-nums'],
  },
  step: {
    alignSelf: 'stretch',
    marginTop: Spacing.two,
    alignItems: 'center',
    justifyContent: 'center',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
    borderWidth: 1,
    borderBottomWidth: 0,
  },
  stepRank: {
    fontSize: 14,
  },
});
