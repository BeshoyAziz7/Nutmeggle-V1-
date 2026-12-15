import { useSyncExternalStore } from 'react';

const MAX_LOCK_MS = 20_000;

let locked = false;
let releaseTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

function clearReleaseTimer(): void {
  if (releaseTimer !== null) {
    clearTimeout(releaseTimer);
    releaseTimer = null;
  }
}

function isTabSwipeLocked(): boolean {
  return locked;
}

export function setTabSwipeLocked(next: boolean): void {
  if (next === locked) {
    return;
  }
  locked = next;
  clearReleaseTimer();
  if (locked) {
    releaseTimer = setTimeout(() => setTabSwipeLocked(false), MAX_LOCK_MS);
  }
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useTabSwipeLocked(): boolean {
  return useSyncExternalStore(subscribe, isTabSwipeLocked, isTabSwipeLocked);
}
