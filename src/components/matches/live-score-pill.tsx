import { useEffect, useRef } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

import { ThemedText } from '@/components/themed-text';
import { Fonts, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

type LiveScorePillProps = {
  score: string;
};

const FLASH_MS = 520;
const BOUNCE_MS = 110;
const FLASH_FILL_OPACITY = 0.12;
const BOUNCE_SCALE = 1.16;

export function LiveScorePill({ score }: LiveScorePillProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const previousScore = useRef(score);
  const flash = useSharedValue(0);
  const bounce = useSharedValue(1);

  useEffect(() => {
    if (previousScore.current === score) {
      return;
    }
    previousScore.current = score;

    if (reduceMotion) {
      return;
    }

    flash.value = withSequence(
      withTiming(1, { duration: 90 }),
      withTiming(0, { duration: FLASH_MS })
    );
    bounce.value = withSequence(
      withTiming(BOUNCE_SCALE, { duration: BOUNCE_MS }),
      withSpring(1, { stiffness: 280, damping: 13 })
    );
  }, [bounce, flash, reduceMotion, score]);

  const ringStyle = useAnimatedStyle(() => ({ opacity: flash.value }));
  const fillStyle = useAnimatedStyle(() => ({ opacity: flash.value * FLASH_FILL_OPACITY }));
  const bounceStyle = useAnimatedStyle(() => ({
    transform: [{ scale: bounce.value }],
  }));

  return (
    <View style={[styles.pill, { backgroundColor: theme.dangerSurface }]}>
      <Animated.View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={[styles.fill, { backgroundColor: theme.danger }, fillStyle]}
      />
      <Animated.View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        pointerEvents="none"
        style={[styles.ring, { borderColor: theme.danger }, ringStyle]}
      />
      <Animated.View style={bounceStyle}>
        <ThemedText style={[styles.score, { color: theme.danger }]}>{score}</ThemedText>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    minWidth: 56,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.half,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 10,
  },
  ring: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: 10,
    borderWidth: 1.5,
  },
  score: {
    fontFamily: Fonts.display,
    fontWeight: 'normal',
    fontSize: 20,
    lineHeight: 24,
    fontVariant: ['tabular-nums'],
  },
});
