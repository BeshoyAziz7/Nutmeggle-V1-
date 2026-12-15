import { useEffect, useRef, useState } from 'react';
import { AppState } from 'react-native';

type AppStateSubscription = { remove: () => void } | undefined;

function readActive(): boolean {
  const state = AppState?.currentState;
  return state !== 'background' && state !== 'inactive';
}

export function useAppActive(): boolean {
  const [active, setActive] = useState(readActive);

  useEffect(() => {
    const subscription: AppStateSubscription = AppState.addEventListener('change', (state) => {
      setActive(state === 'active');
    });
    return () => subscription?.remove();
  }, []);

  return active;
}

export function useOnAppResume(enabled: boolean, onResume: () => void): void {
  const onResumeRef = useRef(onResume);
  const enabledRef = useRef(enabled);

  useEffect(() => {
    onResumeRef.current = onResume;
    enabledRef.current = enabled;
  }, [enabled, onResume]);

  useEffect(() => {
    let wasActive = readActive();
    const subscription: AppStateSubscription = AppState.addEventListener('change', (state) => {
      const active = state === 'active';
      const resumed = active && !wasActive;
      wasActive = active;
      if (resumed && enabledRef.current) {
        onResumeRef.current();
      }
    });
    return () => subscription?.remove();
  }, []);
}
