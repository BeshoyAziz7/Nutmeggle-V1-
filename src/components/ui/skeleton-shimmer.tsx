import { LinearGradient } from 'expo-linear-gradient';
import { useEffect } from 'react';
import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';

import { useTheme } from '@/hooks/use-theme';
import { useThemePreference } from '@/providers/theme-provider';

const SWEEP_MS = 1150;
const BAND_WIDTH = 56;
const OVERSCAN = 44;

export function useShimmer(): SharedValue<number> {
  const reduceMotion = useReducedMotion();
  const sweep = useSharedValue(0);

  useEffect(() => {
    if (reduceMotion) {
      cancelAnimation(sweep);
      sweep.value = 0;
      return;
    }
    sweep.value = withRepeat(
      withTiming(1, { duration: SWEEP_MS, easing: Easing.inOut(Easing.ease) }),
      -1,
      false
    );
    return () => cancelAnimation(sweep);
  }, [reduceMotion, sweep]);

  return sweep;
}

type SkeletonBlockProps = {
  sweep: SharedValue<number>;
  style?: StyleProp<ViewStyle>;
};

export function SkeletonBlock({ sweep, style }: SkeletonBlockProps) {
  const theme = useTheme();
  const { scheme } = useThemePreference();
  const width = useSharedValue(0);
  const highlight = scheme === 'dark' ? 'rgba(255, 255, 255, 0.14)' : 'rgba(255, 255, 255, 0.5)';

  const bandStyle = useAnimatedStyle(() => ({
    transform: [
      {
        translateX:
          -BAND_WIDTH - OVERSCAN + sweep.value * (width.value + BAND_WIDTH + OVERSCAN * 2),
      },
      { rotate: '18deg' },
    ],
  }));

  return (
    <View
      onLayout={(event) => {
        width.value = event.nativeEvent.layout.width;
      }}
      style={[styles.block, { backgroundColor: theme.backgroundSelected }, style]}
    >
      <Animated.View pointerEvents="none" style={[styles.band, bandStyle]}>
        <LinearGradient
          colors={['rgba(255, 255, 255, 0)', highlight, 'rgba(255, 255, 255, 0)']}
          end={{ x: 1, y: 0 }}
          start={{ x: 0, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  block: {
    overflow: 'hidden',
  },
  band: {
    position: 'absolute',
    left: 0,
    top: -40,
    bottom: -40,
    width: BAND_WIDTH,
  },
});
