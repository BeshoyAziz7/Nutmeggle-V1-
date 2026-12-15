import Constants from 'expo-constants';
import { useFocusEffect } from 'expo-router';
import {
  AtSign,
  ChartColumn,
  Gauge,
  Info,
  KeyRound,
  Medal,
  Palette,
  RefreshCw,
  Target,
  User,
} from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import Animated, { FadeIn, useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Fixture } from '@/components/matches/types';
import { AccountPass } from '@/components/profile/account-pass';
import {
  Achievements,
  ACHIEVEMENT_TOTAL,
  countEarnedAchievements,
} from '@/components/profile/achievements';
import { ChangePasswordForm } from '@/components/profile/change-password-form';
import { DeleteAccountCard } from '@/components/profile/delete-account-card';
import { GameweekChart } from '@/components/profile/gameweek-chart';
import { NotificationSettings } from '@/components/profile/notification-settings';
import { computeProfileStats, formatMemberSince } from '@/components/profile/profile-stats';
import { SeasonRecord } from '@/components/profile/season-record';
import { SettingsGroup } from '@/components/profile/settings-group';
import { SettingsRow } from '@/components/profile/settings-row';
import { SignOutCard } from '@/components/profile/sign-out-card';
import { StatTiles } from '@/components/profile/stat-tiles';
import { THEME_PREFERENCE_LABEL, ThemeSwitcher } from '@/components/profile/theme-switcher';
import { UsernameForm } from '@/components/profile/username-form';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { PullToRefresh } from '@/components/ui/pull-to-refresh';
import { TOP_NAV_BAR_HEIGHT } from '@/components/ui/top-nav-bar';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { deleteAccount } from '@/lib/account';
import { getAuthErrorMessage } from '@/lib/auth-errors';
import { fetchMyPicks } from '@/lib/matches';
import { clearPushRegistration } from '@/lib/notifications';
import { fetchMyProfile, type Profile } from '@/lib/profile';
import { useAuth } from '@/providers/auth-provider';
import { useThemePreference } from '@/providers/theme-provider';

type LoadMode = 'initial' | 'refresh' | 'silent';

type RowKey =
  | 'record'
  | 'highlights'
  | 'chart'
  | 'achievements'
  | 'appearance'
  | 'username'
  | 'password'
  | 'account';

const FOCUS_RELOAD_DELAY_MS = 400;

const SIGN_OUT_CLEANUP_WAIT_MS = 1_500;

function waitAtMost(promise: Promise<unknown>, ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    const timer = setTimeout(resolve, ms);
    const done = () => {
      clearTimeout(timer);
      resolve();
    };
    promise.then(done, done);
  });
}

export default function ProfileScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const reduceMotion = useReducedMotion();
  const { session, signOut } = useAuth();
  const { preference } = useThemePreference();
  const userId = session?.user.id ?? null;

  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (Platform.OS !== 'android') {
      return;
    }

    const show = Keyboard.addListener('keyboardDidShow', (event) => {
      setKeyboardHeight(event.endCoordinates.height);
    });
    const hide = Keyboard.addListener('keyboardDidHide', () => {
      setKeyboardHeight(0);
    });

    return () => {
      show.remove();
      hide.remove();
    };
  }, []);
  const deletingRef = useRef(false);

  const lastLoadedAt = useRef(0);
  const hasData = useRef(false);
  const lastPayload = useRef<string | null>(null);

  const [profile, setProfile] = useState<Profile | null>(null);
  const [picks, setPicks] = useState<Fixture[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [openRow, setOpenRow] = useState<RowKey | null>(null);
  const [confirmingSignOut, setConfirmingSignOut] = useState(false);
  const [signOutError, setSignOutError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(
    async (mode: LoadMode) => {
      if (!userId) {
        return;
      }

      try {
        const [nextProfile, nextPicks] = await Promise.all([
          fetchMyProfile(userId),
          fetchMyPicks(),
        ]);
        hasData.current = true;
        lastLoadedAt.current = Date.now();
        const fingerprint = JSON.stringify([nextProfile, nextPicks]);
        if (mode !== 'silent' || fingerprint !== lastPayload.current) {
          lastPayload.current = fingerprint;
          setProfile(nextProfile);
          setPicks(nextPicks);
        }
        setError(null);
      } catch (loadError) {
        const message = 'Could not load your season. Check your connection and try again.';
        if (loadError instanceof Error) {
          console.warn('[profile] load failed:', loadError.message);
        }
        if (mode === 'initial' || !hasData.current) {
          setError(message);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [userId]
  );

  useEffect(() => {
    void Promise.resolve().then(() => load('initial'));
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      if (lastLoadedAt.current === 0) {
        return;
      }
      const timer = setTimeout(() => {
        void load('silent');
      }, FOCUS_RELOAD_DELAY_MS);
      return () => clearTimeout(timer);
    }, [load])
  );

  const handleRefresh = () => {
    setRefreshing(true);
    void load('refresh');
  };

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    void load('initial');
  };

  const handleSignOut = async () => {
    if (signingOut) {
      return;
    }

    setSignOutError(null);
    setSigningOut(true);

    try {
      await waitAtMost(clearPushRegistration(userId), SIGN_OUT_CLEANUP_WAIT_MS);
      await signOut();
    } catch (signOutFailure) {
      setSignOutError(getAuthErrorMessage(signOutFailure));
      setSigningOut(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deletingRef.current) {
      return;
    }

    deletingRef.current = true;
    setDeleteError(null);
    setDeleting(true);

    try {
      await deleteAccount();
      deletingRef.current = false;
      setDeleting(false);
    } catch (deleteFailure) {
      deletingRef.current = false;
      setDeleteError(getAuthErrorMessage(deleteFailure));
      setDeleting(false);
    }
  };

  const revealConfirmation = () => {
    requestAnimationFrame(() => scrollRef.current?.scrollToEnd({ animated: true }));
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 320);
  };

  const toggleRow = (key: RowKey) => {
    setOpenRow((current) => (current === key ? null : key));
  };

  const handleUsernameSaved = (nextUsername: string) => {
    setProfile((current) => (current ? { ...current, username: nextUsername } : current));
  };

  const stats = useMemo(() => computeProfileStats(picks), [picks]);

  const email = session?.user.email ?? 'Unknown';
  const emailName = email.split('@')[0];
  const username = profile?.username ?? (emailName.length > 0 ? emailName : 'player');
  const appVersion = Constants.expoConfig?.version ?? '\u2014';

  const earnedAchievements = countEarnedAchievements(stats);

  const memberSince = profile ? formatMemberSince(profile.createdAt) : '\u2014';

  return (
    <ThemedView style={styles.screen}>
      <PullToRefresh
        indicatorOffset={insets.top + TOP_NAV_BAR_HEIGHT + Spacing.three}
        onRefresh={handleRefresh}
        refreshing={refreshing}
        style={styles.refresh}
      >
        {(scrollProps) => (
          <ScrollView
            {...scrollProps}
            ref={(instance) => {
              scrollRef.current = instance;
              scrollProps.ref(instance);
            }}
            automaticallyAdjustKeyboardInsets={Platform.OS === 'ios'}
            contentContainerStyle={[
              styles.content,
              {
                paddingTop: insets.top + TOP_NAV_BAR_HEIGHT + Spacing.four,
                paddingBottom: insets.bottom + Spacing.six + keyboardHeight,
              },
            ]}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Animated.View
              entering={reduceMotion ? undefined : FadeIn.duration(200)}
              style={styles.groups}
            >
              <SettingsGroup label="Stats">
                {loading ? (
                  <View style={styles.status}>
                    <ActivityIndicator color={theme.tint} />
                    <ThemedText style={styles.statusText} themeColor="textSecondary">
                      {'Loading your season\u2026'}
                    </ThemedText>
                  </View>
                ) : error ? (
                  <View style={styles.error}>
                    <ThemedText style={styles.errorTitle}>Could not load your season</ThemedText>
                    <ThemedText style={styles.errorDetail} themeColor="textSecondary">
                      {error}
                    </ThemedText>
                    <Pressable
                      accessibilityLabel="Retry loading your season"
                      accessibilityRole="button"
                      onPress={handleRetry}
                      style={({ pressed }) => [
                        styles.retryButton,
                        { backgroundColor: theme.tint },
                        pressed && styles.pressed,
                      ]}
                    >
                      <RefreshCw color={theme.onTint} size={16} strokeWidth={1.75} />
                      <ThemedText style={[styles.retryLabel, { color: theme.onTint }]}>
                        Retry
                      </ThemedText>
                    </Pressable>
                  </View>
                ) : (
                  <>
                    <SettingsRow
                      expanded={openRow === 'record'}
                      icon={Target}
                      label="Season record"
                      onToggle={() => toggleRow('record')}
                      value={`${stats.points} pts`}
                    >
                      <SeasonRecord stats={stats} />
                    </SettingsRow>

                    <SettingsRow
                      divider
                      expanded={openRow === 'highlights'}
                      icon={Gauge}
                      label="Season highlights"
                      onToggle={() => toggleRow('highlights')}
                    >
                      <StatTiles stats={stats} />
                    </SettingsRow>

                    <SettingsRow
                      divider
                      expanded={openRow === 'chart'}
                      icon={ChartColumn}
                      label="Points by gameweek"
                      onToggle={() => toggleRow('chart')}
                    >
                      <GameweekChart weekly={stats.weekly} />
                    </SettingsRow>

                    <SettingsRow
                      divider
                      expanded={openRow === 'achievements'}
                      icon={Medal}
                      label="Achievements"
                      onToggle={() => toggleRow('achievements')}
                      value={`${earnedAchievements} of ${ACHIEVEMENT_TOTAL}`}
                    >
                      <Achievements stats={stats} />
                    </SettingsRow>
                  </>
                )}
              </SettingsGroup>

              <SettingsGroup label="Preferences">
                <SettingsRow
                  expanded={openRow === 'appearance'}
                  icon={Palette}
                  label="Appearance"
                  onToggle={() => toggleRow('appearance')}
                  value={THEME_PREFERENCE_LABEL[preference]}
                >
                  <ThemeSwitcher />
                </SettingsRow>

                <NotificationSettings divider />

                {profile && userId ? (
                  <SettingsRow
                    divider
                    expanded={openRow === 'username'}
                    icon={AtSign}
                    label="Username"
                    onToggle={() => toggleRow('username')}
                    value={profile.username}
                  >
                    <UsernameForm
                      currentUsername={profile.username}
                      onSaved={handleUsernameSaved}
                      userId={userId}
                    />
                  </SettingsRow>
                ) : null}

                <SettingsRow
                  divider
                  expanded={openRow === 'password'}
                  icon={KeyRound}
                  label="Change password"
                  onToggle={() => toggleRow('password')}
                >
                  <ChangePasswordForm />
                </SettingsRow>
              </SettingsGroup>

              <SettingsGroup label="About">
                <SettingsRow
                  expanded={openRow === 'account'}
                  icon={User}
                  label="Account"
                  onToggle={() => toggleRow('account')}
                  value={memberSince}
                >
                  <AccountPass
                    email={email}
                    memberSince={memberSince}
                    picks={stats.picks}
                    points={stats.points}
                    showSeason={!loading && !error}
                    username={username}
                  />
                </SettingsRow>

                <SettingsRow divider icon={Info} label="App version" value={appVersion} />
              </SettingsGroup>

              <DeleteAccountCard
                confirming={confirmingDelete}
                deleting={deleting}
                error={deleteError}
                onCancel={() => {
                  setDeleteError(null);
                  setConfirmingDelete(false);
                }}
                onConfirm={handleDeleteAccount}
                onToggle={() => {
                  setDeleteError(null);
                  const next = !confirmingDelete;
                  setConfirmingDelete(next);
                  if (next) {
                    revealConfirmation();
                  }
                }}
              />

              <SignOutCard
                confirming={confirmingSignOut}
                error={signOutError}
                onCancel={() => {
                  setSignOutError(null);
                  setConfirmingSignOut(false);
                }}
                onConfirm={handleSignOut}
                onToggle={() => {
                  setSignOutError(null);
                  const next = !confirmingSignOut;
                  setConfirmingSignOut(next);
                  if (next) {
                    revealConfirmation();
                  }
                }}
                signingOut={signingOut}
              />
            </Animated.View>
          </ScrollView>
        )}
      </PullToRefresh>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
  },
  content: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.four,
  },
  refresh: {
    width: '100%',
    maxWidth: MaxContentWidth,
  },
  groups: {
    gap: Spacing.four,
  },
  status: {
    minHeight: 96,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  statusText: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
  error: {
    alignItems: 'flex-start',
    gap: Spacing.two,
    padding: Spacing.three,
  },
  errorTitle: {
    fontSize: 15,
    lineHeight: 20,
    fontWeight: '500',
  },
  errorDetail: {
    fontSize: 13,
    lineHeight: 18,
    fontWeight: '500',
  },
  retryButton: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: 10,
    marginTop: Spacing.one,
  },
  retryLabel: {
    fontSize: 14,
    lineHeight: 20,
    fontWeight: '500',
  },
  pressed: {
    opacity: 0.6,
  },
});
