import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';

import { averagePoints } from '@/components/profile/profile-stats';
import { ThemedText } from '@/components/themed-text';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const BAR_MAX = 96;

const DENSE_WEEKS = 14;
const LABEL_STEP_DENSE = 4;
const LABEL_STEP_TIGHT = 2;

export type WeeklyPoint = {
  gameweek: number;
  points: number;
};

type GameweekChartProps = {
  weekly: WeeklyPoint[];
};

export function GameweekChart({ weekly }: GameweekChartProps) {
  const theme = useTheme();

  const hasWeeks = weekly.length > 0;
  const average = hasWeeks ? averagePoints(weekly) : null;

  const max = hasWeeks ? Math.max(...weekly.map((week) => week.points), 1) : 1;
  const best = hasWeeks ? Math.max(...weekly.map((week) => week.points)) : 0;

  const showAverage = weekly.length > 1 && average !== null;
  const averageBottom = average === null ? 0 : Math.round(BAR_MAX * (average / max));

  const step =
    weekly.length > DENSE_WEEKS ? LABEL_STEP_DENSE : weekly.length > 9 ? LABEL_STEP_TIGHT : 1;
  const showValues = step === 1;
  const gap = step === 1 ? Spacing.one : Spacing.half;
  const lastIndex = weekly.length - 1;

  return (
    <View
      style={[styles.panel, { backgroundColor: theme.background, borderColor: theme.hairline }]}
    >
      <View style={styles.header}>
        <ThemedText style={styles.title}>The shape of the season</ThemedText>
        <ThemedText style={styles.meta} themeColor="textSecondary">
          {hasWeeks
            ? `${weekly.length} ${weekly.length === 1 ? 'week' : 'weeks'} scored`
            : 'no weeks yet'}
        </ThemedText>
      </View>

      {hasWeeks ? (
        <>
          <View style={[styles.story, { borderLeftColor: theme.tint }]}>
            <ThemedText style={styles.storyText}>
              {chartStory(weekly, average ?? 0, best)}
            </ThemedText>
          </View>

          <View style={styles.chart}>
            {showValues ? (
              <View
                accessibilityElementsHidden
                importantForAccessibility="no-hide-descendants"
                style={[styles.row, { gap }]}
              >
                {weekly.map((week) => {
                  const isBest = best > 0 && week.points === best;

                  return (
                    <View key={week.gameweek} style={styles.cell}>
                      <ThemedText
                        maxFontSizeMultiplier={1.3}
                        style={[styles.value, isBest && styles.valueBest]}
                        themeColor={isBest ? undefined : 'textSecondary'}
                      >
                        {week.points}
                      </ThemedText>
                    </View>
                  );
                })}
              </View>
            ) : null}

            <View style={[styles.row, styles.plot, { borderColor: theme.hairline, gap }]}>
              {weekly.map((week, index) => (
                <Bar best={best} index={index} key={week.gameweek} max={max} week={week} />
              ))}

              {showAverage ? (
                <View
                  accessibilityElementsHidden
                  importantForAccessibility="no-hide-descendants"
                  pointerEvents="none"
                  style={[
                    styles.averageLine,
                    { backgroundColor: theme.textSecondary, bottom: averageBottom },
                  ]}
                />
              ) : null}
            </View>

            <View
              accessibilityElementsHidden
              importantForAccessibility="no-hide-descendants"
              style={[styles.row, { gap }]}
            >
              {weekly.map((week, index) => (
                <View key={week.gameweek} style={styles.cell}>
                  <ThemedText
                    maxFontSizeMultiplier={1.3}
                    style={styles.week}
                    themeColor="textSecondary"
                  >
                    {(lastIndex - index) % step === 0 ? week.gameweek : ''}
                  </ThemedText>
                </View>
              ))}
            </View>

            {showAverage ? (
              <View style={styles.averageRow}>
                <View style={[styles.averageKey, { backgroundColor: theme.textSecondary }]} />
                <ThemedText style={styles.averageLabel} themeColor="textSecondary">
                  Season average
                </ThemedText>
                <ThemedText style={styles.averageValue} themeColor="textSecondary">
                  {average === null ? '\u2014' : average.toFixed(1)}
                </ThemedText>
              </View>
            ) : null}
          </View>
        </>
      ) : (
        <ThemedText style={styles.empty} themeColor="textSecondary">
          The first bar lands after your first scored week.
        </ThemedText>
      )}
    </View>
  );
}

function chartStory(weekly: WeeklyPoint[], average: number, best: number): string {
  if (weekly.length === 1) {
    return 'One week in the books. The story has just started.';
  }

  const last = weekly[weekly.length - 1];

  if (last.points >= best && last.points > 0) {
    return `Gameweek ${last.gameweek} was your peak. You closed at the top.`;
  }
  if (last.points > average) {
    return 'You closed above your average. A strong finish.';
  }
  if (last.points === 0) {
    return 'A quiet close. The next week is a clean slate.';
  }
  return 'A steady line through the season. Keep it rolling.';
}

type BarProps = {
  week: WeeklyPoint;
  max: number;
  best: number;
  index: number;
};

function Bar({ week, max, best, index }: BarProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const grow = useSharedValue(reduceMotion ? 1 : 0);
  const height = Math.max(4, Math.round(BAR_MAX * (week.points / max)));
  const isBest = best > 0 && week.points === best;

  useEffect(() => {
    grow.value = reduceMotion
      ? 1
      : withDelay(
          Math.min(index, 8) * 40,
          withTiming(1, { duration: 360, easing: Easing.out(Easing.cubic) })
        );
  }, [grow, index, reduceMotion]);

  const fillStyle = useAnimatedStyle(() => ({
    transform: [{ scaleY: grow.value }],
  }));

  return (
    <View
      accessibilityLabel={`Gameweek ${week.gameweek}: ${week.points} ${
        week.points === 1 ? 'point' : 'points'
      }${isBest ? ', best gameweek' : ''}`}
      accessible
      style={[styles.cell, styles.barCell]}
    >
      <Animated.View
        style={[
          styles.bar,
          {
            backgroundColor: isBest ? theme.tint : theme.chartBar,
            height,
            transformOrigin: 'bottom',
          },
          fillStyle,
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  panel: {
    borderRadius: 14,
    borderWidth: 1,
    padding: Spacing.three,
    gap: 12,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    columnGap: Spacing.two,
    rowGap: 2,
  },
  title: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '600',
  },
  meta: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  story: {
    borderLeftWidth: 2,
    paddingLeft: 10,
  },
  storyText: {
    fontFamily: Fonts.serif,
    fontStyle: 'italic',
    fontSize: 15,
    lineHeight: 22,
  },
  chart: {
    gap: Spacing.two,
  },
  row: {
    flexDirection: 'row',
  },
  cell: {
    flex: 1,
    alignItems: 'center',
  },
  plot: {
    height: BAR_MAX,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  averageLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 1,
    opacity: 0.3,
  },
  averageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    marginTop: Spacing.one,
  },
  averageKey: {
    width: 14,
    height: 1,
    opacity: 0.3,
  },
  averageLabel: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
  averageValue: {
    fontFamily: Fonts.mono,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  barCell: {
    justifyContent: 'flex-end',
  },
  bar: {
    width: '70%',
    maxWidth: 28,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
  },
  value: {
    fontFamily: Fonts.mono,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  valueBest: {
    fontWeight: '600',
  },
  week: {
    fontFamily: Fonts.mono,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  empty: {
    fontFamily: Fonts.serif,
    fontStyle: 'italic',
    fontSize: 15,
    lineHeight: 22,
  },
});
