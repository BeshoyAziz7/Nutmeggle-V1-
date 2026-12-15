import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedProps,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';

import { ThemedText } from '@/components/themed-text';
import { Fonts, Spacing } from '@/constants/theme';
import { useCountUp } from '@/hooks/use-count-up';
import { useTheme } from '@/hooks/use-theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const DEFAULT_SIZE = 132;
const DEFAULT_STROKE = 10;
const SWEEP_MS = 800;
const COUNT_STEPS = 20;

type AccuracyRingProps = {
  accuracy: number;
  size?: number;
  strokeWidth?: number;
};

export function AccuracyRing({
  accuracy,
  size = DEFAULT_SIZE,
  strokeWidth = DEFAULT_STROKE,
}: AccuracyRingProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();

  const clamped = Math.min(1, Math.max(0, accuracy));
  const percent = Math.round(clamped * 100);
  const shown = useCountUp(percent, SWEEP_MS, COUNT_STEPS);

  const center = size / 2;
  const radius = center - strokeWidth / 2;
  const circumference = 2 * Math.PI * radius;

  const progress = useSharedValue(0);

  useEffect(() => {
    progress.value = reduceMotion
      ? clamped
      : withTiming(clamped, { duration: SWEEP_MS, easing: Easing.out(Easing.cubic) });
  }, [clamped, progress, reduceMotion]);

  const animatedProps = useAnimatedProps(() => ({
    strokeDashoffset: circumference * (1 - progress.value),
  }));

  return (
    <View
      accessibilityLabel={`Accuracy ${percent} percent`}
      accessible
      style={{ width: size, height: size }}
    >
      <Svg height={size} style={styles.svg} width={size}>
        <Circle
          cx={center}
          cy={center}
          fill="none"
          r={radius}
          stroke={theme.hairline}
          strokeWidth={strokeWidth}
        />
        <AnimatedCircle
          animatedProps={animatedProps}
          cx={center}
          cy={center}
          fill="none"
          r={radius}
          stroke={theme.tint}
          strokeDasharray={circumference}
          strokeDashoffset={circumference}
          strokeLinecap="round"
          strokeWidth={strokeWidth}
        />
      </Svg>

      <View style={styles.center}>
        <ThemedText
          style={[
            styles.value,
            { fontSize: Math.round(size * 0.24), lineHeight: Math.round(size * 0.28) },
          ]}
        >
          {shown}%
        </ThemedText>
        <ThemedText themeColor="textSecondary" style={styles.label}>
          Accuracy
        </ThemedText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  svg: {
    transform: [{ rotate: '-90deg' }],
  },
  center: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.half,
  },
  value: {
    fontFamily: Fonts.mono,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  label: {
    fontSize: 12,
    lineHeight: 16,
    fontWeight: '500',
  },
});
