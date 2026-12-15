import { useEffect } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { teamColor } from '@/components/matches/match-utils';
import { useTheme } from '@/hooks/use-theme';

type AvatarRingProps = {
  name: string;
  size?: number;
  idPrefix?: string;
};

function monogram(name: string): string {
  const cleaned = name.replace(/[^a-z0-9]/gi, '');
  return (cleaned.slice(0, 2) || '?').toUpperCase();
}

export function AvatarRing({ name, size = 96 }: AvatarRingProps) {
  const theme = useTheme();
  const reduceMotion = useReducedMotion();
  const reveal = useSharedValue(reduceMotion ? 1 : 0);

  useEffect(() => {
    reveal.value = reduceMotion
      ? 1
      : withTiming(1, { duration: 420, easing: Easing.out(Easing.cubic) });
  }, [reduceMotion, reveal]);

  const revealStyle = useAnimatedStyle(() => ({
    opacity: reveal.value,
    transform: [{ scale: 0.96 + reveal.value * 0.04 }],
  }));

  const innerSize = size - 8;

  return (
    <Animated.View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        styles.ring,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          borderColor: theme.hairline,
        },
        revealStyle,
      ]}
    >
      <View
        style={[
          styles.disc,
          {
            width: innerSize,
            height: innerSize,
            borderRadius: innerSize / 2,
            backgroundColor: teamColor(name),
          },
        ]}
      >
        <Text style={[styles.monogram, { fontSize: Math.round(size * 0.28) }]}>
          {monogram(name)}
        </Text>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  ring: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  disc: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  monogram: {
    color: '#FFFFFF',
    fontWeight: '600',
    letterSpacing: 0.5,
  },
});
