import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { useTheme } from '@/hooks/use-theme';
import { useThemePreference, type ThemePreference } from '@/providers/theme-provider';

const TRACK_PADDING = 4;
const SLIDE_MS = 200;

export const THEME_PREFERENCE_LABEL: Record<ThemePreference, string> = {
  system: 'System',
  light: 'Light',
  dark: 'Dark',
};

const OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: THEME_PREFERENCE_LABEL.system },
  { value: 'light', label: THEME_PREFERENCE_LABEL.light },
  { value: 'dark', label: THEME_PREFERENCE_LABEL.dark },
];

export function ThemeSwitcher() {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const { preference, setPreference } = useThemePreference();

  const [trackWidth, setTrackWidth] = useState(0);
  const index = Math.max(
    0,
    OPTIONS.findIndex((option) => option.value === preference)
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
      accessibilityLabel="Theme"
      accessibilityRole="radiogroup"
      onLayout={(event) => setTrackWidth(event.nativeEvent.layout.width)}
      style={[styles.track, { backgroundColor: theme.chip, borderColor: theme.hairline }]}
    >
      {segmentWidth > 0 ? (
        <Animated.View
          style={[
            styles.indicator,
            {
              width: segmentWidth,
              backgroundColor: theme.backgroundElement,
              borderColor: theme.hairline,
            },
            indicatorStyle,
          ]}
        />
      ) : null}

      {OPTIONS.map((option) => {
        const selected = option.value === preference;

        return (
          <Pressable
            accessibilityLabel={`${option.label} theme`}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            key={option.value}
            onPress={() => setPreference(option.value)}
            style={styles.segment}
          >
            <ThemedText
              style={[styles.label, { color: selected ? theme.text : theme.textSecondary }]}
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
    borderRadius: 10,
    padding: TRACK_PADDING,
    minHeight: 44,
    borderWidth: 1,
  },
  indicator: {
    position: 'absolute',
    top: TRACK_PADDING,
    bottom: TRACK_PADDING,
    left: TRACK_PADDING,
    borderRadius: 6,
    borderWidth: 1,
  },
  label: {
    fontSize: 13,
    lineHeight: 18,
  },
  segment: {
    flex: 1,
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
