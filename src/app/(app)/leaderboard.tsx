import { useFocusEffect } from 'expo-router';
import { RefreshCw, Trophy } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LeaderboardBackground } from '@/components/leaderboard/leaderboard-background';
import { LeaderboardSkeleton } from '@/components/leaderboard/leaderboard-skeleton';
import { LeaderboardTable } from '@/components/leaderboard/leaderboard-table';
import { findMe, type LeaderboardScope } from '@/components/leaderboard/leaderboard-utils';
import { Podium } from '@/components/leaderboard/podium';
import { ScopeTabs } from '@/components/leaderboard/scope-tabs';
import { YourRankBar } from '@/components/leaderboard/your-rank-bar';
import { GameweekSelector } from '@/components/matches/gameweek-selector';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { PullToRefresh } from '@/components/ui/pull-to-refresh';
import { ScrambleText } from '@/components/ui/scramble-text';
import { SectionHeader } from '@/components/ui/section-header';
import { TOP_NAV_BAR_HEIGHT } from '@/components/ui/top-nav-bar';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  fetchGameweekBounds,
  fetchLeaderboard,
  type GameweekBounds,
  type LeaderboardEntry,
} from '@/lib/leaderboard';

type LoadMode = 'initial' | 'refresh' | 'silent';

const FOCUS_RELOAD_DELAY_MS = 400;
const BOUNDS_MAX_AGE_MS = 15 * 60 * 1000;

export default function LeaderboardScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const boundsRef = useRef<GameweekBounds | null>(null);
  const boundsAtRef = useRef(0);
  const hasData = useRef(false);
  const lastLoadedAt = useRef(0);
  const lastPayload = useRef<string | null>(null);
  const requestId = useRef(0);
  const selectionRef = useRef<{ scope: LeaderboardScope; gameweek: number | null }>({
    scope: 'all-time',
    gameweek: null,
  });

  const [scope, setScope] = useState<LeaderboardScope>('all-time');
  const [gameweek, setGameweek] = useState<number | null>(null);
  const [bounds, setBounds] = useState<GameweekBounds | null>(null);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [countUpKey, setCountUpKey] = useState(0);

  const load = useCallback(
    async (mode: LoadMode, targetScope: LeaderboardScope, targetGameweek: number | null) => {
      const id = requestId.current + 1;
      requestId.current = id;

      try {
        let scopedGameweek = targetGameweek;
        const staleBounds = Date.now() - boundsAtRef.current > BOUNDS_MAX_AGE_MS;

        if (!boundsRef.current || staleBounds || mode === 'refresh') {
          const previousCurrent = boundsRef.current?.current ?? null;
          const next = await fetchGameweekBounds();
          if (id !== requestId.current) {
            return;
          }
          boundsRef.current = next;
          boundsAtRef.current = Date.now();
          setBounds(next);
          const chosen = targetScope === 'gameweek' ? targetGameweek : null;
          const follow = chosen === null || chosen === previousCurrent;
          scopedGameweek = follow
            ? next.current
            : Math.min(next.max, Math.max(next.min, chosen ?? next.current));
          setGameweek(scopedGameweek);
        }

        const standings = await fetchLeaderboard(
          targetScope === 'gameweek' ? scopedGameweek : null
        );
        if (id !== requestId.current) {
          return;
        }
        hasData.current = true;
        lastLoadedAt.current = Date.now();
        const fingerprint = JSON.stringify(standings);
        if (mode !== 'silent' || fingerprint !== lastPayload.current) {
          lastPayload.current = fingerprint;
          setEntries(standings);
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
    },
    []
  );

  useEffect(() => {
    void Promise.resolve().then(() => load('initial', 'all-time', null));
  }, [load]);

  useFocusEffect(
    useCallback(() => {
      setCountUpKey((current) => current + 1);
    }, [])
  );

  useEffect(() => {
    selectionRef.current = { scope, gameweek };
  }, [scope, gameweek]);

  useFocusEffect(
    useCallback(() => {
      if (lastLoadedAt.current === 0) {
        return;
      }
      const timer = setTimeout(() => {
        const { scope: currentScope, gameweek: currentGameweek } = selectionRef.current;
        void load('silent', currentScope, currentGameweek);
      }, FOCUS_RELOAD_DELAY_MS);
      return () => clearTimeout(timer);
    }, [load])
  );

  const handleSelectScope = (next: LeaderboardScope) => {
    if (next === scope) {
      return;
    }
    setScope(next);
    setLoading(true);
    setEntries([]);
    void load('initial', next, gameweek);
  };

  const handleChangeGameweek = (next: number) => {
    setGameweek(next);
    setLoading(true);
    setEntries([]);
    void load('initial', 'gameweek', next);
  };

  const handleRefresh = () => {
    setRefreshing(true);
    void load('refresh', scope, gameweek);
  };

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    void load('initial', scope, gameweek);
  };

  const me = findMe(entries);
  const weekly = scope === 'gameweek';
  const playerCount = entries.length === 1 ? '1 player' : `${entries.length} players`;
  const scopeSubtitle = weekly
    ? gameweek !== null
      ? `Gameweek ${gameweek} standings`
      : 'Gameweek standings'
    : 'Season standings';
  const emptyHint = weekly
    ? `No scored picks for gameweek ${gameweek ?? bounds?.current ?? ''} yet.`
    : 'Make a pick to join the standings.';

  const previousGameweek = weekly && gameweek !== null ? gameweek - 1 : null;
  const showMovementCaption =
    previousGameweek !== null &&
    previousGameweek >= 1 &&
    entries.some((entry) => entry.movement !== null && entry.movement !== 0);
  const standingsCaption = showMovementCaption
    ? `Ranked by points \u00b7 arrows vs gameweek ${previousGameweek}`
    : weekly
      ? 'Ranked by points, then exact scores'
      : 'Ranked by points \u00b7 movement shows in Gameweek';

  return (
    <ThemedView style={styles.screen}>
      <LeaderboardBackground />

      <View
        style={[styles.content, { paddingTop: insets.top + TOP_NAV_BAR_HEIGHT + Spacing.four }]}
      >
        <View style={styles.header}>
          <ScrambleText key={scope} text="Leaderboard" type="heading" />
          <ThemedText themeColor="textSecondary" type="caption">
            {scopeSubtitle}
          </ThemedText>
        </View>

        <ScopeTabs onChangeScope={handleSelectScope} scope={scope} />

        {weekly && bounds && gameweek !== null ? (
          <GameweekSelector
            currentGameweek={bounds.current}
            gameweek={gameweek}
            maxGameweek={bounds.max}
            minGameweek={bounds.min}
            onChangeGameweek={handleChangeGameweek}
            subtitle={loading ? 'Loading\u2026' : playerCount}
          />
        ) : null}

        {loading ? (
          <LeaderboardSkeleton />
        ) : error ? (
          <View style={styles.centered}>
            <ThemedText type="smallBold">Could not load the leaderboard</ThemedText>
            <ThemedText style={styles.errorDetail} themeColor="textSecondary" type="caption">
              {error}
            </ThemedText>
            <Pressable
              accessibilityLabel="Retry loading the leaderboard"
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
                  entries.length === 0 && styles.listContentEmpty,
                ]}
                showsVerticalScrollIndicator={false}
                style={styles.list}
              >
                {entries.length === 0 ? (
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
                      <Trophy color={theme.textSecondary} size={22} strokeWidth={1.75} />
                    </View>
                    <ThemedText type="smallBold">Nothing to show yet</ThemedText>
                    <ThemedText
                      style={styles.errorDetail}
                      themeColor="textSecondary"
                      type="caption"
                    >
                      {weekly
                        ? `No picks have been scored for gameweek ${
                            gameweek ?? bounds?.current ?? ''
                          } yet.`
                        : 'Standings appear here once a match has been scored.'}
                    </ThemedText>
                  </View>
                ) : (
                  <View style={styles.boardSection}>
                    <SectionHeader
                      caption={standingsCaption}
                      icon={Trophy}
                      title="Standings"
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
                            {playerCount}
                          </ThemedText>
                        </View>
                      }
                    />
                    {entries.length >= 2 ? (
                      <Podium
                        countUpKey={countUpKey}
                        entries={entries}
                        idPrefix="leaderboard-podium"
                      />
                    ) : null}
                    <LeaderboardTable countUpKey={countUpKey} entries={entries} />
                  </View>
                )}
              </ScrollView>
            )}
          </PullToRefresh>
        )}
      </View>

      {!loading && !error ? (
        <View style={[styles.barWrap, { paddingBottom: insets.bottom + Spacing.two }]}>
          <YourRankBar
            countUpKey={countUpKey}
            emptyHint={emptyHint}
            me={me}
            total={entries.length}
          />
        </View>
      ) : null}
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
  list: {
    flex: 1,
  },
  listContent: {
    flexGrow: 0,
    gap: Spacing.three,
    paddingBottom: Spacing.three,
  },
  listContentEmpty: {
    flexGrow: 1,
    justifyContent: 'center',
  },
  boardSection: {
    gap: Spacing.three,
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
  barWrap: {
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
  },
});
