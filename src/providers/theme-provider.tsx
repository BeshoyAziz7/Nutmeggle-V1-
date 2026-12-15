import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from 'react';

import { useColorScheme } from '@/hooks/use-color-scheme';
import { themeStorage } from '@/lib/theme-storage';

export type ThemePreference = 'system' | 'light' | 'dark';

export type ColorScheme = 'light' | 'dark';

const STORAGE_KEY = 'myapp.theme-preference';

const emptySubscribe = () => () => undefined;

function isPreference(value: unknown): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark';
}

function readStoredPreference(): ThemePreference {
  try {
    const stored = themeStorage?.getItem(STORAGE_KEY);
    return isPreference(stored) ? stored : 'system';
  } catch {
    return 'system';
  }
}

type ThemeContextValue = {
  preference: ThemePreference;
  scheme: ColorScheme;
  setPreference: (next: ThemePreference) => void;
};

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemePreferenceProvider({ children }: { children: ReactNode }) {
  const systemScheme = useColorScheme();
  const [stored, setStored] = useState<ThemePreference>(readStoredPreference);

  const hydrated = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const preference: ThemePreference = hydrated ? stored : 'system';

  const setPreference = useCallback((next: ThemePreference) => {
    setStored(next);
    try {
      themeStorage?.setItem(STORAGE_KEY, next);
    } catch {}
  }, []);

  const scheme: ColorScheme =
    preference === 'system' ? (systemScheme === 'dark' ? 'dark' : 'light') : preference;

  const value = useMemo(
    () => ({ preference, scheme, setPreference }),
    [preference, scheme, setPreference]
  );

  return <ThemeContext value={value}>{children}</ThemeContext>;
}

export function useThemePreference() {
  const value = useContext(ThemeContext);

  if (!value) {
    throw new Error('useThemePreference must be used inside a ThemePreferenceProvider');
  }

  return value;
}
