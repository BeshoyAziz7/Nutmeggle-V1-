import { useFonts } from 'expo-font';
import * as Linking from 'expo-linking';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, router } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { configureReanimatedLogger, ReanimatedLogLevel } from 'react-native-reanimated';

import { NotificationBridge } from '@/components/notifications/notification-bridge';
import { NotificationPrompt } from '@/components/notifications/notification-prompt';
import { KickOffLoader } from '@/components/startup/kick-off-loader';
import { useOnAppResume } from '@/hooks/use-app-active';
import { clearRecoveryLinkFromUrl, readRecoveryLink } from '@/lib/deep-links';
import { supabase } from '@/lib/supabase';
import { AuthProvider, useAuth } from '@/providers/auth-provider';
import { BootProvider } from '@/providers/boot-provider';
import { ThemePreferenceProvider, useThemePreference } from '@/providers/theme-provider';

SplashScreen.preventAutoHideAsync();

configureReanimatedLogger({
  level: ReanimatedLogLevel.warn,
  strict: false,
});

const DISPLAY_FONTS = {
  'BarlowCondensed-SemiBold': require('../../assets/fonts/BarlowCondensed-SemiBold.ttf'),
};

const RESET_PASSWORD_ROUTE = '/reset-password';

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={styles.root}>
      <ThemePreferenceProvider>
        <ThemedApp />
      </ThemePreferenceProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});

function ThemedApp() {
  const { scheme } = useThemePreference();

  return (
    <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
      <AuthProvider>
        <RootNavigator />
      </AuthProvider>
    </ThemeProvider>
  );
}

function useRecoveryDeepLink(enabled: boolean, markRecovery: () => void) {
  const url = Linking.useLinkingURL();
  const handledUrl = useRef<string | null>(null);
  const pending = useRef<{ code: string; attempts: number } | null>(null);
  const retrying = useRef(false);

  const retryPending = useCallback(async () => {
    const link = pending.current;
    if (!link || retrying.current || link.attempts >= 3) {
      return;
    }

    retrying.current = true;
    link.attempts += 1;

    try {
      const { data, error } = await supabase.auth.exchangeCodeForSession(link.code);
      if (!error && data.session) {
        pending.current = null;
        markRecovery();
        clearRecoveryLinkFromUrl();
      }
    } catch {
    } finally {
      retrying.current = false;
    }
  }, [markRecovery]);

  const onResume = useCallback(() => {
    void retryPending();
  }, [retryPending]);

  useOnAppResume(enabled, onResume);

  useEffect(() => {
    if (!enabled || !url || handledUrl.current === url) {
      return;
    }

    const link = readRecoveryLink(url);
    if (!link) {
      return;
    }

    handledUrl.current = url;

    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let retryTimer: ReturnType<typeof setTimeout> | undefined;

    const goToResetScreen = () => {
      timer = setTimeout(() => {
        if (active) {
          router.replace(RESET_PASSWORD_ROUTE);
        }
      }, 0);
    };

    if (link.kind === 'expired') {
      clearRecoveryLinkFromUrl();
      goToResetScreen();
    } else {
      supabase.auth
        .exchangeCodeForSession(link.code)
        .then(({ data, error }) => {
          if (!active) {
            return;
          }
          if (!error && data.session) {
            markRecovery();
            clearRecoveryLinkFromUrl();
          } else {
            pending.current = { code: link.code, attempts: 1 };
            retryTimer = setTimeout(() => {
              void retryPending();
            }, 3_000);
          }
        })
        .catch(() => {
          if (active) {
            pending.current = { code: link.code, attempts: 1 };
            retryTimer = setTimeout(() => {
              void retryPending();
            }, 3_000);
          }
        })
        .finally(goToResetScreen);
    }

    return () => {
      active = false;
      if (timer !== undefined) {
        clearTimeout(timer);
      }
      if (retryTimer !== undefined) {
        clearTimeout(retryTimer);
      }
    };
  }, [enabled, url, markRecovery, retryPending]);
}

function RootNavigator() {
  const { isLoading, session, markRecovery } = useAuth();
  const isSignedIn = session !== null;
  const [fontsLoaded, fontError] = useFonts(DISPLAY_FONTS);
  const fontsReady = fontsLoaded || fontError !== null;

  const ready = !isLoading && fontsReady;
  const [bootDone, setBootDone] = useState(false);
  const finishBoot = useCallback(() => setBootDone(true), []);

  useRecoveryDeepLink(ready, markRecovery);

  useEffect(() => {
    if (ready) {
      SplashScreen.hideAsync();
    }
  }, [ready]);

  if (!ready) {
    return null;
  }

  return (
    <BootProvider done={bootDone}>
      <NotificationBridge />
      {bootDone ? <NotificationPrompt /> : null}

      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Protected guard={isSignedIn} redirectTo="/sign-in">
          <Stack.Screen name="(app)" />
          <Stack.Screen name="match/[fixtureId]" />
        </Stack.Protected>

        <Stack.Protected guard={!isSignedIn} redirectTo="/">
          <Stack.Screen name="(auth)" />
        </Stack.Protected>
      </Stack>

      {bootDone ? null : <KickOffLoader onFinish={finishBoot} />}
    </BootProvider>
  );
}
