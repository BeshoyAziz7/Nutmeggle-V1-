import { useEffect, useRef } from 'react';
import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

export function useRankGlow(
  rank: number,
  movement: number | null,
  enabled: boolean,
  firstDelayMs = 0
) {
  const reduceMotion = useReducedMotion();
  const glow = useSharedValue(0);
  const previousRank = useRef<number | null>(null);

  useEffect(() => {
    if (!enabled || movement === null) {
      previousRank.current = rank;
      return;
    }

    const previous = previousRank.current;
    previousRank.current = rank;

    const movedSinceLastWeek = movement !== 0;
    const changedOnScreen = previous !== null && previous !== rank;
    if (!changedOnScreen && !(previous === null && movedSinceLastWeek)) {
      return;
    }
    if (reduceMotion) {
      return;
    }

    const pulse = withSequence(
      withTiming(1, { duration: 140 }),
      withTiming(1, { duration: 220 }),
      withTiming(0, { duration: 650 })
    );
    glow.value = previous === null ? withDelay(firstDelayMs, pulse) : pulse;
  }, [enabled, firstDelayMs, glow, movement, rank, reduceMotion]);

  return useAnimatedStyle(() => ({ opacity: glow.value }));
}
