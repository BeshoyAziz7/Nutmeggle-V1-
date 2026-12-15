import { useEffect, useRef } from 'react';
import {
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

const DIP_SCALE = 0.02;

export function useCollapseDip(open: boolean) {
  const reduceMotion = useReducedMotion();
  const dip = useSharedValue(0);
  const wasOpen = useRef(open);

  useEffect(() => {
    const was = wasOpen.current;
    wasOpen.current = open;
    if (!was || open || reduceMotion) {
      return;
    }

    dip.value = withSequence(
      withTiming(1, { duration: 90 }),
      withSpring(0, { stiffness: 260, damping: 24 })
    );
  }, [dip, open, reduceMotion]);

  return useAnimatedStyle(() => ({
    transform: [{ scale: 1 - dip.value * DIP_SCALE }],
  }));
}
