import { CalendarDays, ChevronLeft, ChevronRight, Goal, Lock } from 'lucide-react-native';
import { useEffect } from 'react';
import { Pressable, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { GAMEWEEK_MAX, GAMEWEEK_MIN, type DeadlineInfo } from '@/components/matches/match-utils';
import { PickProgress } from '@/components/matches/pick-progress';
import { SeasonRoadmap } from '@/components/matches/season-roadmap';
import { ThemedText } from '@/components/themed-text';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const ARROW_SIZE = 44;

const ROLL_ROW_HEIGHT = 32;
const ROLL_WIDTH = 48;
const ROLL_MS = 260;

const WEEKS = Array.from(
  { length: GAMEWEEK_MAX - GAMEWEEK_MIN + 1 },
  (_, index) => GAMEWEEK_MIN + index
);

type GameweekSelectorProps = {
  gameweek: number;
  subtitle: string;
  onChangeGameweek: (gameweek: number) => void;
  locked?: boolean;
  minGameweek?: number;
  maxGameweek?: number;
  currentGameweek: number;
  progress?: { picked: number; total: number };
  deadline?: DeadlineInfo | null;
};

export function GameweekSelector({
  gameweek,
  subtitle,
  onChangeGameweek,
  locked,
  minGameweek = GAMEWEEK_MIN,
  maxGameweek = GAMEWEEK_MAX,
  currentGameweek,
  progress,
  deadline,
}: GameweekSelectorProps) {
  const theme = useTheme();
  const isLocked = locked ?? gameweek > currentGameweek;
  const deadlineLine = deadline
    ? {
        text: `Next deadline in ${deadline.short}`,
        spoken: `Next deadline in ${deadline.spoken}`,
      }
    : null;
  const centerLabel = deadlineLine
    ? `Gameweek ${gameweek}. ${subtitle}. ${deadlineLine.spoken}.`
    : `Gameweek ${gameweek}. ${subtitle}`;

  return (
    <View
      style={[
        styles.card,
        { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected },
      ]}
    >
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={StyleSheet.absoluteFill}
      >
        <Goal color={theme.tint} size={124} strokeWidth={1.5} style={styles.watermark} />
      </View>

      <View style={styles.row}>
        <ArrowButton
          direction="previous"
          disabled={gameweek <= minGameweek}
          onPress={() => onChangeGameweek(gameweek - 1)}
        />

        <View accessibilityLabel={centerLabel} accessible style={styles.center}>
          <View style={styles.weekLabel}>
            <CalendarDays color={theme.tint} size={12} strokeWidth={2.5} />
            <ThemedText themeColor="textSecondary" type="caption">
              Gameweek
            </ThemedText>
          </View>

          <View style={styles.weekLine}>
            <WeekNumberRoll gameweek={gameweek} />
            {isLocked ? (
              <View
                accessibilityElementsHidden
                importantForAccessibility="no"
                style={[styles.lockChip, { backgroundColor: theme.warningMuted }]}
              >
                <Lock color={theme.warning} size={12} strokeWidth={2.5} />
              </View>
            ) : null}
          </View>

          <ThemedText numberOfLines={1} themeColor="textSecondary" type="caption">
            {subtitle}
          </ThemedText>

          {deadlineLine ? (
            <ThemedText numberOfLines={1} style={styles.deadline} themeColor="textSecondary">
              {deadlineLine.text}
            </ThemedText>
          ) : null}
        </View>

        <ArrowButton
          direction="next"
          disabled={gameweek >= maxGameweek}
          onPress={() => onChangeGameweek(gameweek + 1)}
        />
      </View>

      <View style={styles.roadmapSection}>
        <View style={[styles.divider, { backgroundColor: theme.backgroundSelected }]} />
        <SeasonRoadmap
          currentGameweek={currentGameweek}
          gameweek={gameweek}
          maxGameweek={maxGameweek}
          minGameweek={minGameweek}
          onChangeGameweek={onChangeGameweek}
        />
      </View>

      {progress ? (
        <>
          <View style={[styles.divider, { backgroundColor: theme.backgroundSelected }]} />
          <PickProgress picked={progress.picked} total={progress.total} />
        </>
      ) : null}
    </View>
  );
}

function WeekNumberRoll({ gameweek }: { gameweek: number }) {
  const reduceMotion = useReducedMotion();
  const { fontScale } = useWindowDimensions();
  const rowHeight = ROLL_ROW_HEIGHT * fontScale;
  const offset = useSharedValue(-(gameweek - GAMEWEEK_MIN) * rowHeight);

  useEffect(() => {
    const next = -(gameweek - GAMEWEEK_MIN) * rowHeight;
    offset.value = reduceMotion
      ? next
      : withTiming(next, { duration: ROLL_MS, easing: Easing.out(Easing.cubic) });
  }, [gameweek, offset, reduceMotion, rowHeight]);

  const rollStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: offset.value }],
  }));

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[styles.rollWindow, { height: rowHeight, width: ROLL_WIDTH * fontScale }]}
    >
      <Animated.View style={rollStyle}>
        {WEEKS.map((week) => (
          <ThemedText key={week} style={[styles.weekNumber, { height: rowHeight }]}>
            {week}
          </ThemedText>
        ))}
      </Animated.View>
    </View>
  );
}

type ArrowButtonProps = {
  direction: 'previous' | 'next';
  disabled: boolean;
  onPress: () => void;
};

function ArrowButton({ direction, disabled, onPress }: ArrowButtonProps) {
  const theme = useTheme();
  const Icon = direction === 'previous' ? ChevronLeft : ChevronRight;

  return (
    <Pressable
      accessibilityLabel={direction === 'previous' ? 'Previous gameweek' : 'Next gameweek'}
      accessibilityRole="button"
      accessibilityState={{ disabled }}
      disabled={disabled}
      hitSlop={4}
      onPress={onPress}
      style={[
        styles.arrow,
        {
          backgroundColor: theme.background,
          borderColor: theme.backgroundSelected,
          opacity: disabled ? 0.4 : 1,
        },
      ]}
    >
      <Icon color={theme.text} size={22} strokeWidth={2.5} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: Spacing.three,
    gap: Spacing.three,
    overflow: 'hidden',
  },
  watermark: {
    position: 'absolute',
    right: -30,
    bottom: -42,
    opacity: 0.35,
    transform: [{ rotate: '-10deg' }],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
  },
  center: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: 1,
  },
  weekLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  weekLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  deadline: {
    marginTop: Spacing.half,
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  rollWindow: {
    overflow: 'hidden',
    alignItems: 'center',
  },
  weekNumber: {
    fontFamily: Fonts.display,
    fontSize: 28,
    lineHeight: ROLL_ROW_HEIGHT,
    includeFontPadding: false,
    fontVariant: ['tabular-nums'],
    letterSpacing: -0.5,
    width: '100%',
    textAlign: 'center',
  },
  lockChip: {
    position: 'absolute',
    left: '100%',
    top: '50%',
    marginTop: -11,
    marginLeft: Spacing.one,
    width: 22,
    height: 22,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  roadmapSection: {
    gap: Spacing.two,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
  arrow: {
    width: ARROW_SIZE,
    height: ARROW_SIZE,
    borderRadius: ARROW_SIZE / 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
