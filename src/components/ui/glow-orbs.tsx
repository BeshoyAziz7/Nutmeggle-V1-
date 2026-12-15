import { useEffect, useSyncExternalStore } from 'react';
import { StyleSheet, View, type DimensionValue } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import Svg, { Circle, Defs, RadialGradient, Stop } from 'react-native-svg';

import { useTheme } from '@/hooks/use-theme';
import { useThemePreference } from '@/providers/theme-provider';

export type GlowOrb = {
  size: number;
  left: number;
  top: number;
  driftX: number;
  driftY: number;
  duration: number;
  peakOpacity: number;
  accent: 0 | 1 | 2;
};

type GlowOrbsProps = {
  orbs: GlowOrb[];
  idPrefix: string;
  active?: boolean;
};

const EXTRA_ACCENT = { light: '#5B9BD5', dark: '#7C5CFF' } as const;

const LIGHT_OPACITY_SCALE = 0.42;

const emptySubscribe = () => () => undefined;

export function GlowOrbs({ orbs, idPrefix, active = true }: GlowOrbsProps) {
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={styles.stage}
    >
      {mounted
        ? orbs.map((orb, index) => (
            <Orb active={active} config={orb} gradientId={`${idPrefix}-orb-${index}`} key={index} />
          ))
        : null}
    </View>
  );
}

function Orb({
  config,
  gradientId,
  active,
}: {
  config: GlowOrb;
  gradientId: string;
  active: boolean;
}) {
  const theme = useTheme();
  const { scheme } = useThemePreference();
  const reduceMotion = useReducedMotion();
  const progress = useSharedValue(0);

  const palette = [theme.tint, theme.success, EXTRA_ACCENT[scheme]];
  const color = palette[config.accent];
  const peak = config.peakOpacity * (scheme === 'dark' ? 1 : LIGHT_OPACITY_SCALE);

  useEffect(() => {
    if (!active || reduceMotion) {
      cancelAnimation(progress);
      progress.value = 0.5;
      return;
    }

    progress.value = withRepeat(
      withTiming(1, { duration: config.duration, easing: Easing.inOut(Easing.ease) }),
      -1,
      true
    );
  }, [active, config.duration, progress, reduceMotion]);

  const driftStyle = useAnimatedStyle(() => ({
    opacity: peak * (0.6 + 0.4 * progress.value),
    transform: [
      { translateX: progress.value * config.driftX },
      { translateY: progress.value * config.driftY },
      { scale: 0.9 + progress.value * 0.2 },
    ],
  }));

  const size = `${config.size * 100}%` as DimensionValue;

  return (
    <Animated.View
      style={[
        styles.orb,
        {
          width: size,
          height: size,
          left: `${config.left * 100}%` as DimensionValue,
          top: `${config.top * 100}%` as DimensionValue,
        },
        driftStyle,
      ]}
    >
      <Svg height="100%" viewBox="0 0 100 100" width="100%">
        <Defs>
          <RadialGradient cx="50%" cy="50%" id={gradientId} r="50%">
            <Stop offset="0%" stopColor={color} stopOpacity={0.9} />
            <Stop offset="45%" stopColor={color} stopOpacity={0.35} />
            <Stop offset="100%" stopColor={color} stopOpacity={0} />
          </RadialGradient>
        </Defs>
        <Circle cx="50" cy="50" fill={`url(#${gradientId})`} r="50" />
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  stage: {
    bottom: 0,
    left: 0,
    overflow: 'hidden',
    position: 'absolute',
    right: 0,
    top: 0,
  },
  orb: {
    position: 'absolute',
  },
});
