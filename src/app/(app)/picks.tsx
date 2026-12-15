import { router, useFocusEffect, useIsFocused } from 'expo-router';
import { ListChecks, RefreshCw, Trophy } from 'lucide-react-native';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pressable, SectionList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AccentRule } from '@/components/matches/gameweek-status';
import { GAMEWEEK_MAX, withPrediction } from '@/components/matches/match-utils';
import type { Fixture, Score } from '@/components/matches/types';
import { GameweekHeader } from '@/components/picks/gameweek-header';
import { PickRow } from '@/components/picks/pick-row';
import { PickRowSkeleton } from '@/components/picks/pick-row-skeleton';
import { PicksBackground } from '@/components/picks/picks-background';
import { PicksEmptyState } from '@/components/picks/picks-empty-state';
import { PicksSummary } from '@/components/picks/picks-summary';
import { summarizePicks, toSections } from '@/components/picks/picks-utils';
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
import { useTheme } from '@/hooks/use-theme';
import {
  deletePrediction,
  fetchCurrentGameweek,
  fetchMyPicks,
  savePrediction,
} from '@/lib/matches';
import {
  applyPickChange,
  pickSyncRevision,
  publishPickChange,
  subscribeToPickChanges,
} from '@/lib/picks-sync';
import { claimResultsReveal, type ResultsRevealSummary } from '@/lib/results-reveal';
import { serverNow } from '@/lib/server-time';
import { useAuth } from '@/providers/auth-provider';
import { useBootDone } from '@/providers/boot-provider';

const SKELETON_COUNT = 4;
const CLOCK_TICK_MS = 30_000;
const RESUME_FRESH_MS = 5_000;
const FOCUS_RELOAD_DELAY_MS = 400;

type LoadMode = 'initial' | 'refresh' | 'silent';

export default function PicksScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const { session } = useAuth();
  const userId = session?.user.id ?? null;

  const lastLoadedAt = useRef(0);
  const hasData = useRef(false);
  const lastPayload = useRef<string | null>(null);

  const [picks, setPicks] = useState<Fixture[]>([]);
  const [currentGw, setCurrentGw] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [reveal, setReveal] = useState<ResultsRevealSummary | null>(null);
  const [now, setNow] = useState(() => serverNow());

  const load = useCallback(async (mode: LoadMode) => {
    const revision = mode === 'silent' ? pickSyncRevision() : 0;
    try {
      const [nextPicks, nextCurrentGw] = await Promise.all([
        fetchMyPicks(),
        fetchCurrentGameweek(),
      ]);
      if (mode === 'silent' && pickSyncRevision() !== revision) {
        return;
      }
      hasData.current = true;
      lastLoadedAt.current = Date.now();
      const fingerprint = JSON.stringify([nextPicks, nextCurrentGw]);
      if (mode !== 'silent' || fingerprint !== lastPayload.current) {
        lastPayload.current = fingerprint;
        setNow(serverNow());
        setPicks(nextPicks);
        setCurrentGw(nextCurrentGw);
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
  const bootDone = useBootDone();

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
      const claimed = claimResultsReveal(picks, userId);
      if (claimed) {
        setReveal(claimed);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [bootDone, error, expandedId, isFocused, loading, picks, reveal, userId]);

  useOnAppResume(
    isFocused,
    useCallback(() => {
      if (lastLoadedAt.current === 0 || Date.now() - lastLoadedAt.current < RESUME_FRESH_MS) {
        return;
      }
      void load('silent');
    }, [load])
  );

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

  const sections = useMemo(() => toSections(picks), [picks]);
  const summary = useMemo(() => summarizePicks(picks), [picks]);

  const handleToggleEdit = (fixtureId: string) => {
    setExpandedId((current) => (current === fixtureId ? null : fixtureId));
  };

  const handleConfirmPick = async (fixtureId: string, score: Score) => {
    if (!userId) {
      throw new Error('You need to be signed in to save a pick.');
    }
    const saved = picks.find((fixture) => fixture.id === fixtureId);
    await savePrediction(fixtureId, score);
    setPicks((current) =>
      current.map((fixture) =>
        fixture.id === fixtureId ? withPrediction(fixture, score) : fixture
      )
    );
    if (saved) {
      publishPickChange({
        type: 'saved',
        source: 'picks',
        fixture: withPrediction(saved, score),
      });
    }
  };

  const handleOpenDetails = (fixtureId: string) => {
    router.push({ pathname: '/match/[fixtureId]', params: { fixtureId } });
  };

  const handlePickSaved = (fixtureId: string) => {
    setExpandedId((current) => (current === fixtureId ? null : current));
  };

  const handleDelete = async (fixtureId: string) => {
    if (!userId) {
      throw new Error('You need to be signed in to delete a pick.');
    }
    await deletePrediction(userId, fixtureId);
    setPicks((current) => current.filter((fixture) => fixture.id !== fixtureId));
    setExpandedId(null);
    publishPickChange({ type: 'deleted', source: 'picks', fixtureId });
  };

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    void load('initial');
  };

  useEffect(
    () =>
      subscribeToPickChanges('picks', (change) => {
        setPicks((current) => applyPickChange(current, change));
      }),
    []
  );

  const handleRefresh = () => {
    setRefreshing(true);
    void load('refresh');
  };

  return (
    <ThemedView style={styles.screen}>
      <PicksBackground />
      <View
        style={[styles.content, { paddingTop: insets.top + TOP_NAV_BAR_HEIGHT + Spacing.four }]}
      >
        <View style={styles.header}>
          <View style={styles.titleRow}>
            <ScrambleText numberOfLines={1} style={styles.title} text="My Picks" type="heading" />
            <View
              accessibilityLabel="Season history"
              accessible
              style={[
                styles.scopeChip,
                {
                  backgroundColor: theme.backgroundElement,
                  borderColor: theme.backgroundSelected,
                },
              ]}
            >
              <Trophy color={theme.tint} size={14} strokeWidth={2.5} />
              <ThemedText style={{ color: theme.tint }} type="caption">
                Season
              </ThemedText>
            </View>
          </View>
          <AccentRule idPrefix="picks-accent" />
        </View>

        <DemoModeBanner />

        {loading ? (
          <View style={styles.skeletonList}>
            {Array.from({ length: SKELETON_COUNT }, (_, index) => (
              <PickRowSkeleton key={index} />
            ))}
          </View>
        ) : error ? (
          <View style={styles.centered}>
            <ThemedText type="smallBold">Could not load your picks</ThemedText>
            <ThemedText style={styles.errorDetail} themeColor="textSecondary" type="caption">
              {error}
            </ThemedText>
            <Pressable
              accessibilityLabel="Retry loading your picks"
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
              <SectionList
                {...scrollProps}
                contentContainerStyle={[
                  styles.listContent,
                  { paddingBottom: insets.bottom + Spacing.five },
                  sections.length === 0 && styles.listContentEmpty,
                ]}
                ItemSeparatorComponent={ItemSeparator}
                keyExtractor={(item) => item.id}
                ListEmptyComponent={<PicksEmptyState />}
                ListHeaderComponent={
                  picks.length > 0 ? (
                    <View style={styles.summarySection}>
                      <SectionHeader
                        caption={
                          summary.total === 1
                            ? 'Your single pick so far'
                            : `${summary.total} picks across the season`
                        }
                        icon={ListChecks}
                        title="Season record"
                      />
                      <PicksSummary
                        counts={summary.counts}
                        points={summary.points}
                        total={summary.total}
                      />
                    </View>
                  ) : undefined
                }
                renderItem={({ item }) => (
                  <CollapseScale open={expandedId === item.id}>
                    <PickRow
                      currentGameweek={currentGw ?? GAMEWEEK_MAX}
                      fixture={item}
                      isEditing={expandedId === item.id}
                      now={now}
                      onConfirmPick={handleConfirmPick}
                      onPickSaved={handlePickSaved}
                      onDelete={handleDelete}
                      onOpenDetails={handleOpenDetails}
                      onToggleEdit={handleToggleEdit}
                    />
                  </CollapseScale>
                )}
                renderSectionHeader={({ section }) => <GameweekHeader section={section} />}
                sections={sections}
                showsVerticalScrollIndicator={false}
                stickySectionHeadersEnabled
                style={styles.list}
              />
            )}
          </PullToRefresh>
        )}
      </View>

      <ResultsReveal onClose={() => setReveal(null)} summary={reveal} />
    </ThemedView>
  );
}

function ItemSeparator() {
  return <View style={styles.separator} />;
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
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.three,
  },
  title: {
    flexShrink: 1,
  },
  scopeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: 999,
    borderWidth: 1,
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
  summarySection: {
    gap: Spacing.two + Spacing.half,
    paddingBottom: Spacing.two,
  },
  separator: {
    height: Spacing.two,
  },
  skeletonList: {
    gap: Spacing.three,
  },
  centered: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.five,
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
