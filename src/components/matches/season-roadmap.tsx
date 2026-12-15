import { type ComponentRef, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useReducedMotion } from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { setTabSwipeLocked } from '@/lib/tab-swipe-lock';

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

const CHIP_WIDTH = 44;
const CHIP_HEIGHT = 46;
const CHIP_GAP = Spacing.two;
const STRIDE = CHIP_WIDTH + CHIP_GAP;
const DOT_SIZE = 6;

type RoadmapStatus = 'results' | 'current' | 'locked';

const STATUS_LABEL: Record<RoadmapStatus, string> = {
  results: 'results',
  current: 'current gameweek',
  locked: 'locked',
};

function roadmapStatus(week: number, currentGameweek: number): RoadmapStatus {
  if (week < currentGameweek) {
    return 'results';
  }
  if (week === currentGameweek) {
    return 'current';
  }
  return 'locked';
}

type SeasonRoadmapProps = {
  gameweek: number;
  currentGameweek: number;
  minGameweek: number;
  maxGameweek: number;
  onChangeGameweek: (gameweek: number) => void;
};

export function SeasonRoadmap({
  gameweek,
  currentGameweek,
  minGameweek,
  maxGameweek,
  onChangeGameweek,
}: SeasonRoadmapProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [viewportWidth, setViewportWidth] = useState(0);
  const positioned = useRef(false);

  const weekCount = Math.max(0, maxGameweek - minGameweek + 1);

  useEffect(() => () => setTabSwipeLocked(false), []);

  useIsomorphicLayoutEffect(() => {
    if (viewportWidth <= 0 || weekCount === 0) {
      return;
    }

    const index = Math.min(Math.max(gameweek - minGameweek, 0), weekCount - 1);
    const contentWidth = weekCount * STRIDE - CHIP_GAP;
    const selectedCenter = index * STRIDE + CHIP_WIDTH / 2;
    const x = Math.max(
      0,
      Math.min(selectedCenter - viewportWidth / 2, contentWidth - viewportWidth)
    );

    scrollRef.current?.scrollTo({
      x,
      animated: positioned.current && !reduceMotion,
    });
    positioned.current = true;
  }, [gameweek, minGameweek, reduceMotion, viewportWidth, weekCount]);

  if (weekCount === 0) {
    return null;
  }

  return (
    <ScrollView
      bounces={false}
      contentContainerStyle={styles.content}
      horizontal
      onLayout={(event) => setViewportWidth(event.nativeEvent.layout.width)}
      onMomentumScrollEnd={() => setTabSwipeLocked(false)}
      onScrollEndDrag={() => setTabSwipeLocked(false)}
      onTouchCancel={() => setTabSwipeLocked(false)}
      onTouchEnd={() => setTabSwipeLocked(false)}
      onTouchStart={() => setTabSwipeLocked(true)}
      ref={scrollRef}
      showsHorizontalScrollIndicator={false}
    >
      {Array.from({ length: weekCount }, (_, index) => {
        const week = minGameweek + index;
        const status = roadmapStatus(week, currentGameweek);
        const selected = week === gameweek;
        const isCurrent = status === 'current';
        const hollow = status === 'locked';
        const accent = selected ? theme.onTint : isCurrent ? theme.tint : theme.text;
        const dotColor = selected ? theme.onTint : isCurrent ? theme.tint : theme.textSecondary;

        return (
          <Pressable
            accessibilityLabel={`Gameweek ${week}, ${STATUS_LABEL[status]}`}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            key={week}
            onPress={() => {
              if (!selected) {
                onChangeGameweek(week);
              }
            }}
            style={({ pressed }) => [
              styles.chip,
              selected && { backgroundColor: theme.tint },
              pressed && styles.pressed,
            ]}
          >
            <ThemedText style={[styles.number, { color: accent }]}>{week}</ThemedText>
            <View
              style={[
                styles.dot,
                hollow
                  ? { borderColor: dotColor, borderWidth: 1.5 }
                  : { backgroundColor: dotColor },
                status === 'results' && !selected && styles.pastDot,
              ]}
            />
          </Pressable>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: CHIP_GAP,
  },
  chip: {
    width: CHIP_WIDTH,
    height: CHIP_HEIGHT,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
  },
  number: {
    fontFamily: Fonts.display,
    fontSize: 16,
    lineHeight: 18,
    includeFontPadding: false,
    fontVariant: ['tabular-nums'],
  },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: DOT_SIZE / 2,
  },
  pastDot: {
    opacity: 0.5,
  },
  pressed: {
    opacity: 0.6,
  },
});
