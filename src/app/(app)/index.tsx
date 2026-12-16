import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { CalendarX, Lock, RefreshCw, Swords } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { GameweekProgress } from '@/components/matches/gameweek-progress';
import {
  AccentRule,
  GameweekStatusChip,
  type GameweekPhase,
} from '@/components/matches/gameweek-status';
import { MatchCard } from '@/components/matches/match-card';
import { MatchCardSkeleton } from '@/components/matches/match-card-skeleton';
import {
  GAMEWEEK_MAX,
  GAMEWEEK_MIN,
  currentGameweek,
  withPrediction,
} from '@/components/matches/match-utils';
import { MatchesBackground } from '@/components/matches/matches-background';
import type { Fixture, Score } from '@/components/matches/types';
import { ResultsReveal } from '@/components/picks/results-reveal';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { CollapseScale } from '@/components/ui/collapse-scale';
import { DemoModeBanner } from '@/components/ui/demo-mode-banner';
import { PullToRefresh } from '@/components/ui/pull-to-refresh';
import { ScrambleText } from '@/components/ui/scramble-text';
import { SectionHeader } from '@/components/ui/section-header';
import { TOP_NAV_BAR_HEIGHT } from '@/components/ui/top-nav-bar';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useAppActive, useOnAppResume } from '@/hooks/use-app-active';
import { useGameweekRoll } from '@/hooks/use-gameweek-roll';
import { useTheme } from '@/hooks/use-theme';
import { fetchMatches, savePrediction } from '@/lib/matches';
import { claimResultsReveal, type ResultsRevealSummary } from '@/lib/results-reveal';
import {
  applyPickChange,
  pickSyncRevision,
  publishPickChange,
  subscribeToPickChanges,
} from '@/lib/picks-sync';
import { serverNow } from '@/lib/server-time';
import { useAuth } from '@/providers/auth-provider';
import { useBootDone } from '@/providers/boot-provider';

const CLOCK_TICK_MS = 30_000;
const RESUME_FRESH_MS = 5_000;
const LIVE_POLL_MS = 45_000;
const FOCUS_RELOAD_DELAY_MS = 400;
const SKELETON_COUNT = 4;

type LoadMode = 'initial' | 'refresh' | 'silent';

function fixturesForWeek(fixtures: Fixture[], week: number | null): Fixture[] {
  if (week === null) {
    return [];
  }
  return fixtures
    .filter((fixture) => fixture.gameweek === week)
    .sort((a, b) => new Date(a.kickoffAt).getTime() - new Date(b.kickoffAt).getTime());
}

export default function MatchesScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const userId = session?.user.id ?? null;
  const bootDone = useBootDone();

  const listRef = useRef<FlatList<Fixture>>(null);
  const lastLoadedAt = useRef(0);
  const hasData = useRef(false);
  const lastPayload = useRef<string | null>(null);
  const requestId = useRef(0);
  const gameweekRef = useRef<number | null>(null);
  const followCurrentRef = useRef(true);

  const [fixtures, setFixtures] = useState<Fixture[]>([]);
  const [gameweek, setGameweek] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [reveal, setReveal] = useState<ResultsRevealSummary | null>(null);
  const [now, setNow] = useState(() => serverNow());
  const resetListScroll = useCallback(() => {
    listRef.current?.scrollToOffset({ offset: 0, animated: false });
  }, []);
  const { displayedWeek, listStyle, rolling } = useGameweekRoll(gameweek, {
    onBeforeSwap: resetListScroll,
  });

  const load = useCallback(async (mode: LoadMode) => {
    const id = requestId.current + 1;
    requestId.current = id;
    const revision = mode === 'silent' ? pickSyncRevision() : 0;
    try {
      const next = await fetchMatches();
      if (id !== requestId.current) {
        return;
      }
      if (mode === 'silent' && pickSyncRevision() !== revision) {
        return;
      }
      const syncedNow = serverNow();
      hasData.current = true;
      lastLoadedAt.current = Date.now();
      setNow(syncedNow);
      const fingerprint = JSON.stringify(next);
      if (mode !== 'silent' || fingerprint !== lastPayload.current) {
        lastPayload.current = fingerprint;
        setFixtures(next);
      }
      const nextCurrent = currentGameweek(next, syncedNow);
      const previousWeek = gameweekRef.current;
      const targetWeek =
        followCurrentRef.current || previousWeek === null ? nextCurrent : previousWeek;
      if (targetWeek !== previousWeek) {
        gameweekRef.current = targetWeek;
        setGameweek(targetWeek);
        if (previousWeek !== null) {
          setExpandedId(null);
        }
      }
      setError(null);
    } catch (loadError) {
      if (id !== requestId.current) {
        return;
      }
      const message = loadError instanceof Error ? loadError.message : 'Something went wrong.';
      if (mode === 'initial' || !hasData.current) {
        setError(message);
      }
    } finally {
      if (id === requestId.current) {
        setLoading(false);
      }
      setRefreshing(false);
    }
  }, []);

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

  const isFocused = useIsFocused();
  const appIsActive = useAppActive();
  const onScreen = isFocused && appIsActive;

  useEffect(() => {
    if (
      !isFocused ||
      !bootDone ||
      loading ||
      error !== null ||
      expandedId !== null ||
      reveal !== null
    ) {
      return;
    }
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (cancelled) {
        return;
      }
      const claimed = claimResultsReveal(fixtures, userId);
      if (claimed) {
        setReveal(claimed);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [bootDone, error, expandedId, fixtures, isFocused, loading, reveal, userId]);

  useEffect(() => {
    if (!onScreen) {
      return;
    }
    let cancelled = false;
    void Promise.resolve().then(() => {
      if (!cancelled) {
        setNow((prev) => {
          const next = serverNow();
          return Math.abs(next - prev) < 5_000 ? prev : next;
        });
      }
    });
    const timer = setInterval(() => setNow(serverNow()), CLOCK_TICK_MS);
    return () => {
      cancelled = true;
      clearInterval(timer);
    };
  }, [onScreen]);

  useEffect(() => {
    if (!onScreen) {
      return;
    }
    const timer = setInterval(() => {
      void load('silent');
    }, LIVE_POLL_MS);
    return () => clearInterval(timer);
  }, [load, onScreen]);

  useOnAppResume(
    isFocused,
    useCallback(() => {
      if (lastLoadedAt.current === 0 || Date.now() - lastLoadedAt.current < RESUME_FRESH_MS) {
        return;
      }
      void load('silent');
    }, [load])
  );

  const gameweeks = fixtures.map((fixture) => fixture.gameweek);
  const minGameweek = gameweeks.length > 0 ? Math.min(...gameweeks) : GAMEWEEK_MIN;
  const maxGameweek = gameweeks.length > 0 ? Math.max(...gameweeks) : GAMEWEEK_MAX;

  const currentGw = currentGameweek(fixtures, now);

  const shownWeek = displayedWeek;
  const shownFixtures = fixturesForWeek(fixtures, shownWeek);
  const shownIsLocked = shownWeek !== null && shownWeek > currentGw;

  const pickedCount = shownFixtures.filter((fixture) => fixture.prediction !== null).length;
  const hasLiveMatch = shownFixtures.some((fixture) => fixture.status === 'live');

  const shownPhase: GameweekPhase =
    shownWeek === null
      ? 'open'
      : shownWeek > currentGw
        ? 'locked'
        : shownWeek === currentGw
          ? hasLiveMatch
            ? 'live'
            : 'open'
          : 'results';

  const showProgress = shownFixtures.length > 0;

  const fixturesHint =
    shownFixtures.length === 0
      ? 'No matches scheduled this week'
      : shownPhase === 'locked'
        ? 'Picks open when the previous gameweek ends'
        : shownPhase === 'live'
          ? 'Live scores update as matches are played'
          : shownPhase === 'results'
            ? 'Final scores and your points'
            : 'Tap a match to make your pick';

  const handleToggle = (fixtureId: string) => {
    setExpandedId(expandedId === fixtureId ? null : fixtureId);
  };

  const handleEditPick = (fixtureId: string) => {
    setExpandedId(fixtureId);
  };

  const handleConfirmPick = async (fixtureId: string, score: Score) => {
    if (!userId) {
      throw new Error('You need to be signed in to save a pick.');
    }
    const saved = fixtures.find((fixture) => fixture.id === fixtureId);
    await savePrediction(fixtureId, score);
    setFixtures((current) =>
      current.map((fixture) =>
        fixture.id === fixtureId ? withPrediction(fixture, score) : fixture
      )
    );
    if (saved) {
      publishPickChange({
        type: 'saved',
        source: 'matches',
        fixture: withPrediction(saved, score),
      });
    }
  };

  const handlePickSaved = (fixtureId: string) => {
    setExpandedId((current) => (current === fixtureId ? null : current));
  };

  useEffect(
    () =>
      subscribeToPickChanges('matches', (change) => {
        setFixtures((current) => applyPickChange(current, change));
        if (change.type === 'deleted') {
          setExpandedId((current) => (current === change.fixtureId ? null : current));
        }
      }),
    []
  );

  const handleChangeGameweek = (next: number) => {
    const clamped = Math.min(maxGameweek, Math.max(minGameweek, next));
    followCurrentRef.current = clamped === currentGw;
    gameweekRef.current = clamped;
    setGameweek(clamped);
    setExpandedId(null);
  };

  const handleOpenDetails = (fixtureId: string) => {
    router.push({ pathname: '/match/[fixtureId]', params: { fixtureId } });
  };

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    void load('initial');
  };

  const handleRefresh = () => {
    setRefreshing(true);
    void load('refresh');
  };

  return (
    <ThemedView style={styles.screen}>
      <MatchesBackground />
      <View
        style={[styles.content, { paddingTop: insets.top + TOP_NAV_BAR_HEIGHT + Spacing.four }]}
      >
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <ScrambleText numberOfLines={1} style={styles.title} text="Matches" type="heading" />
            {shownWeek !== null ? <GameweekStatusChip phase={shownPhase} /> : null}
          </View>
          <AccentRule idPrefix="matches-accent" />
        </View>

        {loading ? (
          <View style={styles.skeletonList}>
            {Array.from({ length: SKELETON_COUNT }, (_, index) => (
              <MatchCardSkeleton key={index} />
            ))}
          </View>
        ) : error ? (
          <View style={styles.centered}>
            <ThemedText type="smallBold">Could not load fixtures</ThemedText>
            <ThemedText style={styles.errorDetail} themeColor="textSecondary" type="caption">
              {error}
            </ThemedText>
            <Pressable
              accessibilityLabel="Retry loading fixtures"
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
          <PullToRefresh onRefresh={handleRefresh} refreshing={refreshing} topGap={Spacing.four}>
            {(scrollProps) => (
              <View style={styles.body}>
                {gameweek !== null ? (
                  <GameweekProgress
                    currentGameweek={currentGw}
                    gameweek={gameweek}
                    maxGameweek={maxGameweek}
                    minGameweek={minGameweek}
                    onChangeGameweek={handleChangeGameweek}
                    progress={
                      showProgress ? { picked: pickedCount, total: shownFixtures.length } : null
                    }
                  />
                ) : null}

                <DemoModeBanner />

                {shownIsLocked && shownWeek !== null ? (
                  <View
                    style={[
                      styles.banner,
                      {
                        backgroundColor: theme.backgroundElement,
                        borderColor: theme.backgroundSelected,
                      },
                    ]}
                  >
                    <View style={[styles.bannerChip, { backgroundColor: theme.warningMuted }]}>
                      <Lock color={theme.warning} size={16} strokeWidth={2.25} />
                    </View>
                    <View style={styles.bannerText}>
                      <ThemedText type="smallBold">{`Gameweek ${shownWeek} is locked`}</ThemedText>
                      <ThemedText themeColor="textSecondary" type="caption">
                        {`Picks open once Gameweek ${shownWeek - 1} ends.`}
                      </ThemedText>
                    </View>
                  </View>
                ) : null}

                <Animated.View style={[styles.list, listStyle]}>
                  <FlatList
                    {...scrollProps}
                    ref={(instance) => {
                      if (instance) {
                        listRef.current = instance;
                        scrollProps.ref(instance);
                      }
                    }}
                    contentContainerStyle={[
                      styles.listContent,
                      { paddingBottom: insets.bottom + Spacing.five },
                      shownFixtures.length === 0 && styles.listContentEmpty,
                    ]}
                    data={shownFixtures}
                    keyExtractor={(item) => item.id}
                    ListEmptyComponent={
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
                          <CalendarX color={theme.textSecondary} size={22} strokeWidth={1.75} />
                        </View>
                        <ThemedText type="smallBold">No fixtures for this gameweek</ThemedText>
                        <ThemedText
                          style={styles.errorDetail}
                          themeColor="textSecondary"
                          type="caption"
                        >
                          Try another gameweek above.
                        </ThemedText>
                      </View>
                    }
                    ListHeaderComponent={
                      shownWeek !== null ? (
                        <SectionHeader
                          caption={fixturesHint}
                          icon={Swords}
                          title={`Gameweek ${shownWeek} Fixtures`}
                        />
                      ) : undefined
                    }
                    renderItem={({ item, index }) => (
                      <CollapseScale open={expandedId === item.id}>
                        <MatchCard
                          animateEntrance={!rolling}
                          currentGameweek={currentGw}
                          fixture={item}
                          index={index}
                          isExpanded={expandedId === item.id}
                          now={now}
                          onConfirmPick={handleConfirmPick}
                          onPickSaved={handlePickSaved}
                          onEditPick={handleEditPick}
                          onOpenDetails={handleOpenDetails}
                          onToggle={handleToggle}
                        />
                      </CollapseScale>
                    )}
                    showsVerticalScrollIndicator={false}
                    style={styles.list}
                  />
                </Animated.View>
              </View>
            )}
          </PullToRefresh>
        )}
      </View>

      <ResultsReveal onClose={() => setReveal(null)} summary={reveal} />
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
    gap: Spacing.four,
  },
  header: {
    gap: Spacing.three,
  },
  body: {
    flex: 1,
    gap: Spacing.four,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  title: {
    flexShrink: 1,
  },
  banner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: 16,
    borderWidth: 1,
  },
  bannerChip: {
    width: 36,
    height: 36,
    borderRadius: 11,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerText: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.half,
  },
  list: {
    flex: 1,
  },
  listContent: {
    gap: Spacing.three,
  },
  listContentEmpty: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  skeletonList: {
    gap: Spacing.three,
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
  errorDetail: {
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
