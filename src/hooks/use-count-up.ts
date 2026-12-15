import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'react-native-reanimated';

export function useCountUp(target: number, durationMs: number, steps: number): number {
  const reduceMotion = useReducedMotion();
  const [value, setValue] = useState(0);
  const shown = useRef(0);

  useEffect(() => {
    if (reduceMotion) {
      return;
    }

    const start = shown.current;
    if (start === target) {
      return;
    }

    const totalSteps = Math.max(1, steps);
    let step = 0;
    const timer = setInterval(() => {
      step += 1;
      if (step >= totalSteps) {
        clearInterval(timer);
        shown.current = target;
        setValue(target);
        return;
      }
      const next = Math.round(start + ((target - start) * step) / totalSteps);
      shown.current = next;
      setValue(next);
    }, durationMs / totalSteps);

    return () => clearInterval(timer);
  }, [durationMs, reduceMotion, steps, target]);

  return reduceMotion ? target : value;
}
