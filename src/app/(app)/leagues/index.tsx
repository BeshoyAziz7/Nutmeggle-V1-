import { router, useFocusEffect } from 'expo-router';
import { LogIn, Plus, RefreshCw, Users } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LeagueCard } from '@/components/leagues/league-card';
import { LeagueCardSkeleton } from '@/components/leagues/league-card-skeleton';
import { LeagueForm, type LeagueFormMode } from '@/components/leagues/league-form';
import { LeaguesBackground } from '@/components/leagues/leagues-background';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { PillButton } from '@/components/ui/pill-button';
import { PullToRefresh } from '@/components/ui/pull-to-refresh';
import { ScrambleText } from '@/components/ui/scramble-text';
import { SectionHeader } from '@/components/ui/section-header';
import { TOP_NAV_BAR_HEIGHT } from '@/components/ui/top-nav-bar';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { fetchMyLeagues, type JoinedLeague, type League } from '@/lib/leagues';

const SKELETON_COUNT = 3;

const FOCUS_RELOAD_DELAY_MS = 400;

type LoadMode = 'initial' | 'refresh' | 'silent';

export default function LeaguesScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const hasData = useRef(false);
  const focusedOnce = useRef(false);
  const lastPayload = useRef<string | null>(null);

  const [leagues, setLeagues] = useState<League[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<LeagueFormMode | null>(null);

  const load = useCallback(async (mode: LoadMode) => {
    try {
      const next = await fetchMyLeagues();
      hasData.current = true;
      const fingerprint = JSON.stringify(next);
      if (mode !== 'silent' || fingerprint !== lastPayload.current) {
        lastPayload.current = fingerprint;
        setLeagues(next);
      }
      setError(null);
    } catch (loadError) {
      const message = loadError instanceof Error ? loadError.message : 'Something went wrong.';
      if (mode === 'initial' || !hasData.current) {
        setError(message);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void Promise.resolve().then(() => load('initial'));
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      if (!focusedOnce.current) {
        focusedOnce.current = true;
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

  const openLeague = useCallback((leagueId: string) => {
    router.push({ pathname: '/leagues/[leagueId]', params: { leagueId } });
  }, []);

  const handleCreated = (league: JoinedLeague) => {
    setForm(null);
    void load('silent');
    openLeague(league.id);
  };

  const subtitle =
    leagues.length === 0
      ? 'Private leagues, shared by code'
      : leagues.length === 1
        ? '1 league'
        : `${leagues.length} leagues`;

  return (
    <ThemedView style={styles.screen}>
      <LeaguesBackground />

      <View
        style={[styles.content, { paddingTop: insets.top + TOP_NAV_BAR_HEIGHT + Spacing.four }]}
      >
        <View style={styles.header}>
          <ScrambleText text="Leagues" type="heading" />
          <ThemedText themeColor="textSecondary" type="caption">
            {subtitle}
          </ThemedText>
        </View>

        {form ? (
          <LeagueForm mode={form} onCancel={() => setForm(null)} onDone={handleCreated} />
        ) : (
          <View style={styles.actions}>
            <PillButton
              Icon={Plus}
              label="Create a league"
              onPress={() => setForm('create')}
              style={styles.grow}
            />
            <PillButton
              Icon={LogIn}
              label="Join with code"
              onPress={() => setForm('join')}
              style={styles.grow}
              variant="outline"
            />
          </View>
        )}

        {loading ? (
          <View style={styles.skeleton}>
            {Array.from({ length: SKELETON_COUNT }, (_, index) => (
              <LeagueCardSkeleton key={index} />
            ))}
          </View>
        ) : error ? (
          <View style={styles.centered}>
            <ThemedText type="smallBold">Could not load your leagues</ThemedText>
            <ThemedText style={styles.centeredText} themeColor="textSecondary" type="caption">
              {error}
            </ThemedText>
            <Pressable
              accessibilityLabel="Retry loading your leagues"
              accessibilityRole="button"
              onPress={handleRetry}
              style={[styles.retryButton, { backgroundColor: theme.tint }]}
            >
              <RefreshCw color={theme.onTint} size={16} strokeWidth={2.5} />
              <ThemedText style={[styles.retryText, { color: theme.onTint }]} type="smallBold">
                Retry
              </ThemedText>
            </Pressable>
          </View>
        ) : (
          <PullToRefresh onRefresh={handleRefresh} refreshing={refreshing} topGap={Spacing.three}>
            {(scrollProps) => (
              <ScrollView
                {...scrollProps}
                contentContainerStyle={[
                  styles.listContent,
                  { paddingBottom: insets.bottom + Spacing.five },
                  leagues.length === 0 && styles.listContentEmpty,
                ]}
                showsVerticalScrollIndicator={false}
                style={styles.list}
              >
                {leagues.length === 0 ? (
                  <View style={styles.centered}>
                    <View
                      style={[
                        styles.emptyIcon,
                        {
                          backgroundColor: theme.backgroundElement,
                          borderColor: theme.backgroundSelected,
                        },
                      ]}
                    >
                      <Users color={theme.textSecondary} size={22} strokeWidth={1.75} />
                    </View>
                    <ThemedText type="smallBold">No leagues yet</ThemedText>
                    <ThemedText
                      style={styles.centeredText}
                      themeColor="textSecondary"
                      type="caption"
                    >
                      Create one and share its code, or join a league a friend invited you to.
                    </ThemedText>
                  </View>
                ) : (
                  <View style={styles.listSection}>
                    <SectionHeader
                      caption="Tap one to open its table"
                      icon={Users}
                      title="Your leagues"
                      trailing={
                        <View
                          style={[
                            styles.countPill,
                            {
                              backgroundColor: theme.backgroundElement,
                              borderColor: theme.backgroundSelected,
                            },
                          ]}
                        >
                          <ThemedText themeColor="textSecondary" type="caption">
                            {subtitle}
                          </ThemedText>
                        </View>
                      }
                    />
                    <View style={styles.listGap}>
                      {leagues.map((league, index) => (
                        <LeagueCard
                          index={index}
                          key={league.id}
                          league={league}
                          onPress={() => openLeague(league.id)}
                        />
                      ))}
                    </View>
                  </View>
                )}
              </ScrollView>
            )}
          </PullToRefresh>
        )}
      </View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
  },
  content: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.three,
    gap: Spacing.three,
  },
  header: {
    gap: Spacing.half,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  grow: {
    flex: 1,
  },
  skeleton: {
    gap: Spacing.three,
  },
  list: {
    flex: 1,
  },
  listContent: {
    flexGrow: 0,
  },
  listContentEmpty: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  listGap: {
    gap: Spacing.two,
  },
  listSection: {
    gap: Spacing.two + Spacing.half,
  },
  countPill: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: 999,
    borderWidth: 1,
  },
  centered: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.five,
  },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.one,
  },
  centeredText: {
    maxWidth: 320,
    textAlign: 'center',
  },
  retryButton: {
    minHeight: 44,
    marginTop: Spacing.two,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.four,
    borderRadius: 22,
  },
  retryText: {},
});
