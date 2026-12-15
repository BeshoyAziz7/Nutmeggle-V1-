import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import type { LeaderboardScope } from '@/components/leaderboard/leaderboard-utils';
import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';

const TRACK_PADDING = 4;
const SLIDE_MS = 200;

const OPTIONS: { value: LeaderboardScope; label: string }[] = [
  { value: 'all-time', label: 'All-time' },
  { value: 'gameweek', label: 'Gameweek' },
];

type ScopeTabsProps = {
  scope: LeaderboardScope;
  onChangeScope: (scope: LeaderboardScope) => void;
};

export function ScopeTabs({ scope, onChangeScope }: ScopeTabsProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();

  const [trackWidth, setTrackWidth] = useState(0);
  const index = Math.max(
    0,
    OPTIONS.findIndex((option) => option.value === scope)
  );

  const slide = useSharedValue(index);

  useEffect(() => {
    slide.value = reduceMotion ? index : withTiming(index, { duration: SLIDE_MS });
  }, [index, reduceMotion, slide]);

  const segmentWidth = trackWidth > 0 ? (trackWidth - TRACK_PADDING * 2) / OPTIONS.length : 0;

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: slide.value * segmentWidth }],
  }));

  return (
    <View
      accessibilityLabel="Standings scope"
      accessibilityRole="radiogroup"
      onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
      style={[styles.track, { backgroundColor: theme.backgroundSelected }]}
    >
      {segmentWidth > 0 ? (
        <Animated.View
          style={[
            styles.indicator,
            { width: segmentWidth, backgroundColor: theme.background, borderColor: theme.tint },
            indicatorStyle,
          ]}
        />
      ) : null}

      {OPTIONS.map((option) => {
        const selected = option.value === scope;

        return (
          <Pressable
            accessibilityLabel={`${option.label} standings`}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            key={option.value}
            onPress={() => onChangeScope(option.value)}
            style={styles.segment}
          >
            <ThemedText
              style={{ color: selected ? theme.tint : theme.textSecondary }}
              type="smallBold"
            >
              {option.label}
            </ThemedText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    flexDirection: 'row',
    borderRadius: 14,
    padding: TRACK_PADDING,
    minHeight: 44,
  },
  indicator: {
    position: 'absolute',
    top: TRACK_PADDING,
    bottom: TRACK_PADDING,
    left: TRACK_PADDING,
    borderRadius: 10,
    borderWidth: 1,
  },
  segment: {
    flex: 1,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
