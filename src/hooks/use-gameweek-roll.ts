import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  cancelAnimation,
  Easing,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

const SLIDE_DISTANCE = 32;
const EXIT_MS = 80;
const ENTER_MS = 180;
const ENTER_EASING = Easing.out(Easing.cubic);

const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

type GameweekRollOptions = {
  onBeforeSwap?: () => void;
};

export function useGameweekRoll(gameweek: number | null, options?: GameweekRollOptions) {
  const reduceMotion = useReducedMotion();
  const beforeSwap = options?.onBeforeSwap;
  const [displayed, setDisplayed] = useState<number | null>(null);
  const [rolling, setRolling] = useState(false);
  const slide = useSharedValue(0);
  const fade = useSharedValue(1);
  const target = useRef<number | null>(null);
  const token = useRef(0);
  const entrance = useRef<number | null>(null);

  const displayedWeek = gameweek === null ? null : (displayed ?? gameweek);

  const finishRoll = useCallback((runToken: number) => {
    if (runToken === token.current) {
      setRolling(false);
    }
  }, []);

  const resetScroll = useCallback(() => {
    try {
      beforeSwap?.();
    } catch {}
  }, [beforeSwap]);

  const enter = useCallback(
    (runToken: number, week: number, direction: 1 | -1) => {
      if (runToken !== token.current) {
        return;
      }
      resetScroll();
      slide.set(direction * SLIDE_DISTANCE);
      fade.set(0);
      entrance.current = runToken;
      setDisplayed(week);
    },
    [fade, resetScroll, slide]
  );

  useIsomorphicLayoutEffect(() => {
    const pending = entrance.current;
    entrance.current = null;
    if (pending === null || pending !== token.current) {
      return;
    }
    slide.set(withTiming(0, { duration: ENTER_MS, easing: ENTER_EASING }));
    fade.set(
      withTiming(1, { duration: ENTER_MS, easing: ENTER_EASING }, (finished) => {
        if (finished) {
          runOnJS(finishRoll)(pending);
        }
      })
    );
  }, [displayed, fade, finishRoll, slide]);

  useEffect(() => {
    if (gameweek === null) {
      return;
    }

    const previous = target.current;
    target.current = gameweek;

    if (previous === null) {
      const runToken = (token.current += 1);
      cancelAnimation(slide);
      cancelAnimation(fade);
      slide.set(0);
      fade.set(1);
      void Promise.resolve().then(() => {
        if (runToken === token.current) {
          setDisplayed(gameweek);
          setRolling(false);
        }
      });
      return;
    }

    if (previous === gameweek) {
      return;
    }

    const from = displayed ?? previous;
    const direction: 1 | -1 = gameweek > from ? 1 : -1;
    const runToken = (token.current += 1);
    cancelAnimation(slide);
    cancelAnimation(fade);

    if (gameweek === from) {
      if (entrance.current !== null) {
        entrance.current = null;
        return;
      }
      slide.set(withTiming(0, { duration: ENTER_MS, easing: ENTER_EASING }));
      fade.set(withTiming(1, { duration: ENTER_MS, easing: ENTER_EASING }));
      void Promise.resolve().then(() => finishRoll(runToken));
      return;
    }

    if (reduceMotion) {
      slide.set(0);
      fade.set(1);
      void Promise.resolve().then(() => {
        if (runToken === token.current) {
          resetScroll();
          setDisplayed(gameweek);
          setRolling(false);
        }
      });
      return;
    }

    void Promise.resolve().then(() => {
      if (runToken === token.current) {
        setRolling(true);
      }
    });

    slide.set(
      withTiming(-direction * SLIDE_DISTANCE, {
        duration: EXIT_MS,
        easing: Easing.in(Easing.quad),
      })
    );
    fade.set(
      withTiming(0, { duration: EXIT_MS, easing: Easing.in(Easing.quad) }, (finished) => {
        if (finished) {
          runOnJS(enter)(runToken, gameweek, direction);
        }
      })
    );
  }, [displayed, enter, fade, finishRoll, gameweek, reduceMotion, resetScroll, slide]);

  const listStyle = useAnimatedStyle(() => ({
    opacity: fade.value,
    transform: [{ translateX: slide.value }],
  }));

  return { displayedWeek, listStyle, rolling };
}
