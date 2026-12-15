import {
  ChevronLeft,
  LogOut,
  Pencil,
  RefreshCw,
  Share2,
  Trash2,
  Trophy,
  Users,
} from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LeagueCardSkeleton } from '@/components/leagues/league-card-skeleton';
import { LeagueInvite } from '@/components/leagues/league-invite';
import { LeagueRoster } from '@/components/leagues/league-roster';
import { LeaderboardSkeleton } from '@/components/leaderboard/leaderboard-skeleton';
import { LeaderboardTable } from '@/components/leaderboard/leaderboard-table';
import { findMe, type LeaderboardScope } from '@/components/leaderboard/leaderboard-utils';
import { Podium } from '@/components/leaderboard/podium';
import { ScopeTabs } from '@/components/leaderboard/scope-tabs';
import { YourRankBar } from '@/components/leaderboard/your-rank-bar';
import { GameweekSelector } from '@/components/matches/gameweek-selector';
import { ThemedText } from '@/components/themed-text';
import { PillButton } from '@/components/ui/pill-button';
import { PullToRefresh } from '@/components/ui/pull-to-refresh';
import { SectionHeader } from '@/components/ui/section-header';
import { TOP_NAV_BAR_HEIGHT } from '@/components/ui/top-nav-bar';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { fetchGameweekBounds, type GameweekBounds, type LeaderboardEntry } from '@/lib/leaderboard';
import {
  deleteLeague,
  fetchLeagueLeaderboard,
  fetchLeagueRoster,
  fetchMyLeagues,
  leaveLeague,
  removeLeagueMember,
  renameLeague,
  type League,
  type LeagueRosterEntry,
} from '@/lib/leagues';

type LoadMode = 'initial' | 'refresh' | 'silent';

const BOUNDS_MAX_AGE_MS = 15 * 60 * 1000;

type LeagueDetailProps = {
  leagueId: string;
  onExit: () => void;
  onChanged: () => void;
};

export function LeagueDetail({ leagueId, onExit, onChanged }: LeagueDetailProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const boundsRef = useRef<GameweekBounds | null>(null);
  const boundsAtRef = useRef(0);
  const hasData = useRef(false);
  const boardRequestId = useRef(0);
  const boardHasData = useRef(false);

  const [summary, setSummary] = useState<League | null>(null);
  const [roster, setRoster] = useState<LeagueRosterEntry[]>([]);
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [bounds, setBounds] = useState<GameweekBounds | null>(null);
  const [scope, setScope] = useState<LeaderboardScope>('all-time');
  const [gameweek, setGameweek] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [boardLoading, setBoardLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [boardError, setBoardError] = useState<string | null>(null);

  const [renaming, setRenaming] = useState(false);
  const [renameValue, setRenameValue] = useState('');
  const [actionBusy, setActionBusy] = useState<'rename' | 'leave' | 'delete' | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [removingUserId, setRemovingUserId] = useState<string | null>(null);
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const loadLeague = useCallback(
    async (mode: LoadMode): Promise<void> => {
      try {
        const leagues = await fetchMyLeagues();
        const found = leagues.find((league) => league.id === leagueId);
        if (!found) {
          onExit();
          return;
        }

        const nextRoster = await fetchLeagueRoster(leagueId);

        hasData.current = true;
        setSummary(found);
        setRoster(nextRoster);
        setLoadError(null);
      } catch (loadError) {
        const message = loadError instanceof Error ? loadError.message : 'Something went wrong.';
        if (mode === 'initial' || !hasData.current) {
          setLoadError(message);
        }
      } finally {
        if (mode !== 'silent') {
          setLoading(false);
        }
      }
    },
    [leagueId, onExit]
  );

  const loadBoard = useCallback(
    async (
      targetScope: LeaderboardScope,
      targetGameweek: number | null,
      mode: LoadMode
    ): Promise<void> => {
      const requestId = boardRequestId.current + 1;
      boardRequestId.current = requestId;

      if (mode === 'initial') {
        setBoardLoading(true);
        setBoardError(null);
      }

      try {
        let gameweekForBoard: number | null = null;

        if (targetScope === 'gameweek') {
          const stale = Date.now() - boundsAtRef.current > BOUNDS_MAX_AGE_MS;

          if (!boundsRef.current || stale || mode === 'refresh') {
            const previousCurrent = boundsRef.current?.current ?? null;
            const next = await fetchGameweekBounds();
            if (requestId !== boardRequestId.current) {
              return;
            }
            boundsRef.current = next;
            boundsAtRef.current = Date.now();
            setBounds(next);
            const follow = targetGameweek === null || targetGameweek === previousCurrent;
            gameweekForBoard = follow
              ? next.current
              : Math.min(next.max, Math.max(next.min, targetGameweek ?? next.current));
            setGameweek(gameweekForBoard);
          } else {
            gameweekForBoard = targetGameweek ?? boundsRef.current.current;
          }
        }

        const board = await fetchLeagueLeaderboard(leagueId, gameweekForBoard);
        if (requestId !== boardRequestId.current) {
          return;
        }
        boardHasData.current = true;
        setEntries(board);
        setBoardError(null);
      } catch (loadError) {
        if (requestId !== boardRequestId.current) {
          return;
        }
        if (mode === 'initial' || !boardHasData.current) {
          setBoardError(
            loadError instanceof Error ? loadError.message : 'Could not load the table.'
          );
        }
      } finally {
        if (requestId === boardRequestId.current) {
          setBoardLoading(false);
        }
      }
    },
    [leagueId]
  );

  useEffect(() => {
    void Promise.resolve().then(() =>
      Promise.all([loadLeague('initial'), loadBoard('all-time', null, 'initial')])
    );
  }, [loadBoard, loadLeague]);

  const handleSelectScope = (next: LeaderboardScope) => {
    if (next === scope) {
      return;
    }
    setScope(next);
    void loadBoard(next, gameweek, 'initial');
  };

  const handleChangeGameweek = (next: number) => {
    setGameweek(next);
    void loadBoard('gameweek', next, 'initial');
  };

  const handleRefresh = () => {
    setRefreshing(true);
    void Promise.all([loadLeague('refresh'), loadBoard(scope, gameweek, 'refresh')]).finally(() =>
      setRefreshing(false)
    );
  };

  const handleRetry = () => {
    setLoading(true);
    setLoadError(null);
    setBoardError(null);
    void Promise.all([loadLeague('initial'), loadBoard(scope, gameweek, 'initial')]);
  };

  const handleRetryBoard = () => {
    void loadBoard(scope, gameweek, 'initial');
  };

  const startRename = () => {
    if (!summary) {
      return;
    }
    setRenameValue(summary.name);
    setActionError(null);
    setRenaming(true);
  };

  const handleRename = async () => {
    const name = renameValue.trim();
    if (name.length < 3) {
      setActionError('League name must be between 3 and 40 characters');
      return;
    }

    setActionBusy('rename');
    setActionError(null);
    try {
      await renameLeague(leagueId, name);
      setSummary((current) => (current ? { ...current, name } : current));
      setRenaming(false);
      onChanged();
    } catch (renameError) {
      setActionError(renameError instanceof Error ? renameError.message : 'Could not rename.');
    } finally {
      setActionBusy(null);
    }
  };

  const handleRemoveMember = async (userId: string) => {
    setRemovingUserId(userId);
    setActionError(null);

    try {
      await removeLeagueMember(leagueId, userId);
    } catch (removeError) {
      setActionError(
        removeError instanceof Error ? removeError.message : 'Could not remove that member.'
      );
      setRemovingUserId(null);
      return;
    }

    setRoster((current) => current.filter((entry) => entry.userId !== userId));
    setSummary((current) =>
      current ? { ...current, memberCount: Math.max(0, current.memberCount - 1) } : current
    );
    setRemovingUserId(null);
    onChanged();
    void loadBoard(scope, gameweek, 'silent');
  };

  const handleLeave = async () => {
    setActionBusy('leave');
    setActionError(null);
    try {
      await leaveLeague(leagueId);
      onExit();
    } catch (leaveError) {
      setActionError(leaveError instanceof Error ? leaveError.message : 'Could not leave.');
      setActionBusy(null);
    }
  };

  const handleDelete = async () => {
    setActionBusy('delete');
    setActionError(null);
    try {
      await deleteLeague(leagueId);
      onExit();
    } catch (deleteError) {
      setActionError(deleteError instanceof Error ? deleteError.message : 'Could not delete.');
      setActionBusy(null);
    }
  };

  const me = findMe(entries);
  const weekly = scope === 'gameweek';
  const memberCount = summary?.memberCount ?? 0;
  const memberLabel = memberCount === 1 ? '1 member' : `${memberCount} members`;
  const subtitle = summary?.isOwner ? `${memberLabel} \u00b7 you own this league` : memberLabel;
  const playerCount = entries.length === 1 ? '1 player' : `${entries.length} players`;
  const canManage = summary?.isOwner ?? false;

  return (
    <>
      <View style={[styles.content, { paddingTop: insets.top + TOP_NAV_BAR_HEIGHT + Spacing.two }]}>
        <View style={styles.header}>
          <Pressable
            accessibilityLabel="Back to your leagues"
            accessibilityRole="button"
            hitSlop={6}
            onPress={onExit}
            style={styles.iconButton}
          >
            <ChevronLeft color={theme.text} size={24} strokeWidth={2.5} />
          </Pressable>

          <View style={styles.headerText}>
            <ThemedText numberOfLines={1} style={styles.title} type="heading">
              {summary?.name ?? 'League'}
            </ThemedText>
            <ThemedText themeColor="textSecondary" type="caption">
              {subtitle}
            </ThemedText>
          </View>

          {canManage ? (
            <Pressable
              accessibilityLabel={renaming ? 'Cancel renaming' : 'Rename league'}
              accessibilityRole="button"
              hitSlop={6}
              onPress={() => (renaming ? setRenaming(false) : startRename())}
              style={styles.iconButton}
            >
              <Pencil color={theme.textSecondary} size={20} strokeWidth={2.25} />
            </Pressable>
          ) : null}
        </View>

        {renaming ? (
          <View
            style={[
              styles.renameCard,
              { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected },
            ]}
          >
            <TextInput
              accessibilityLabel="League name"
              autoFocus
              editable={actionBusy !== 'rename'}
              maxLength={40}
              onChangeText={setRenameValue}
              onSubmitEditing={() => void handleRename()}
              placeholder="League name"
              placeholderTextColor={theme.textSecondary}
              returnKeyType="done"
              selectionColor={theme.tint}
              style={[
                styles.renameInput,
                {
                  backgroundColor: theme.background,
                  borderColor: theme.backgroundSelected,
                  color: theme.text,
                },
              ]}
              value={renameValue}
            />
            <View style={styles.actions}>
              <PillButton
                busy={actionBusy === 'rename'}
                disabled={renameValue.trim().length < 3}
                label="Save"
                onPress={() => void handleRename()}
                style={styles.grow}
              />
              <PillButton
                disabled={actionBusy === 'rename'}
                label="Cancel"
                onPress={() => setRenaming(false)}
                style={styles.grow}
                variant="ghost"
              />
            </View>
          </View>
        ) : null}

        {actionError ? (
          <ThemedText style={{ color: theme.danger }} type="small">
            {actionError}
          </ThemedText>
        ) : null}

        <PullToRefresh onRefresh={handleRefresh} refreshing={refreshing} topGap={Spacing.three}>
          {(scrollProps) => (
            <ScrollView
              {...scrollProps}
              contentContainerStyle={[
                styles.listContent,
                { paddingBottom: insets.bottom + Spacing.six },
              ]}
              showsVerticalScrollIndicator={false}
              style={styles.list}
            >
              {loading ? (
                <View style={styles.skeleton}>
                  <LeagueCardSkeleton />
                  <LeagueCardSkeleton />
                  <LeaderboardSkeleton />
                </View>
              ) : loadError && !summary ? (
                <RetryMessage
                  detail={loadError}
                  label="Retry loading the league"
                  onRetry={handleRetry}
                  title="Could not load this league"
                />
              ) : (
                <>
                  {summary ? (
                    <View style={styles.section}>
                      <SectionHeader
                        caption="Share the code, anyone can join"
                        icon={Share2}
                        title="Invite friends"
                      />
                      <LeagueInvite code={summary.joinCode} name={summary.name} />
                    </View>
                  ) : null}

                  <View style={styles.section}>
                    <SectionHeader
                      caption={weekly ? 'This gameweek' : 'All-time standings'}
                      icon={Trophy}
                      title="League table"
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

                    <ScopeTabs onChangeScope={handleSelectScope} scope={scope} />

                    {weekly && bounds && gameweek !== null ? (
                      <GameweekSelector
                        currentGameweek={bounds.current}
                        gameweek={gameweek}
                        maxGameweek={bounds.max}
                        minGameweek={bounds.min}
                        onChangeGameweek={handleChangeGameweek}
                        subtitle={boardLoading ? 'Loading\u2026' : playerCount}
                      />
                    ) : null}

                    {boardLoading ? (
                      <LeaderboardSkeleton />
                    ) : boardError ? (
                      <RetryMessage
                        detail={boardError}
                        label="Retry loading the league table"
                        onRetry={handleRetryBoard}
                        title="Could not load the table"
                      />
                    ) : entries.length === 0 ? (
                      <View style={styles.centered}>
                        <ThemedText type="smallBold">Nothing to show yet</ThemedText>
                        <ThemedText
                          style={styles.centeredText}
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
                      <View style={styles.board}>
                        {entries.length >= 2 ? (
                          <Podium entries={entries} idPrefix="league-podium" />
                        ) : null}
                        <LeaderboardTable entries={entries} />
                      </View>
                    )}
                  </View>

                  <View style={styles.section}>
                    <SectionHeader
                      caption={
                        canManage ? 'Tap the x to remove someone' : 'Everyone in this league'
                      }
                      icon={Users}
                      title="Members"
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
                            {memberLabel}
                          </ThemedText>
                        </View>
                      }
                    />

                    {roster.length > 0 ? (
                      <LeagueRoster
                        busyUserId={removingUserId}
                        canManage={canManage}
                        entries={roster}
                        onRemove={(userId) => void handleRemoveMember(userId)}
                      />
                    ) : (
                      <View
                        style={[
                          styles.emptyRoster,
                          {
                            backgroundColor: theme.backgroundElement,
                            borderColor: theme.backgroundSelected,
                          },
                        ]}
                      >
                        <ThemedText type="smallBold">No members yet</ThemedText>
                        <ThemedText themeColor="textSecondary" type="caption">
                          Share the code above to bring people in.
                        </ThemedText>
                      </View>
                    )}
                  </View>

                  {summary ? (
                    <View style={styles.dangerZone}>
                      {confirmLeave ? (
                        <ConfirmCard
                          busy={actionBusy === 'leave'}
                          confirmLabel="Leave"
                          description={
                            canManage
                              ? 'Ownership passes to the longest-standing member.'
                              : 'You can rejoin later with the code.'
                          }
                          onCancel={() => setConfirmLeave(false)}
                          onConfirm={() => void handleLeave()}
                          title="Leave this league?"
                        />
                      ) : (
                        <PillButton
                          Icon={LogOut}
                          label="Leave league"
                          onPress={() => {
                            setActionError(null);
                            setConfirmLeave(true);
                            setConfirmDelete(false);
                          }}
                          variant="outline"
                        />
                      )}

                      {canManage ? (
                        confirmDelete ? (
                          <ConfirmCard
                            busy={actionBusy === 'delete'}
                            confirmLabel="Delete"
                            description="This removes every member and cannot be undone."
                            onCancel={() => setConfirmDelete(false)}
                            onConfirm={() => void handleDelete()}
                            title="Delete this league?"
                          />
                        ) : (
                          <PillButton
                            Icon={Trash2}
                            label="Delete league"
                            onPress={() => {
                              setActionError(null);
                              setConfirmDelete(true);
                              setConfirmLeave(false);
                            }}
                            variant="danger"
                          />
                        )
                      ) : null}
                    </View>
                  ) : null}
                </>
              )}
            </ScrollView>
          )}
        </PullToRefresh>
      </View>

      {!loading && !loadError && !boardLoading && !boardError ? (
        <View style={[styles.barWrap, { paddingBottom: insets.bottom + Spacing.two }]}>
          <YourRankBar
            emptyHint="Make a pick to appear on this league's table."
            me={me}
            total={entries.length}
          />
        </View>
      ) : null}
    </>
  );
}

type ConfirmCardProps = {
  title: string;
  description: string;
  confirmLabel: string;
  busy: boolean;
  onConfirm: () => void;
  onCancel: () => void;
};

function ConfirmCard({
  title,
  description,
  confirmLabel,
  busy,
  onConfirm,
  onCancel,
}: ConfirmCardProps) {
  const theme = useTheme();

  return (
    <View
      style={[
        styles.confirmCard,
        { backgroundColor: theme.backgroundElement, borderColor: theme.danger },
      ]}
    >
      <View style={styles.confirmText}>
        <ThemedText type="smallBold">{title}</ThemedText>
        <ThemedText themeColor="textSecondary" type="caption">
          {description}
        </ThemedText>
      </View>
      <View style={styles.actions}>
        <PillButton
          busy={busy}
          label={confirmLabel}
          onPress={onConfirm}
          style={styles.grow}
          variant="danger"
        />
        <PillButton
          disabled={busy}
          label="Cancel"
          onPress={onCancel}
          style={styles.grow}
          variant="ghost"
        />
      </View>
    </View>
  );
}

type RetryMessageProps = {
  title: string;
  detail: string;
  label: string;
  onRetry: () => void;
};

function RetryMessage({ title, detail, label, onRetry }: RetryMessageProps) {
  const theme = useTheme();

  return (
    <View style={styles.centered}>
      <ThemedText type="smallBold">{title}</ThemedText>
      <ThemedText style={styles.centeredText} themeColor="textSecondary" type="caption">
        {detail}
      </ThemedText>
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        onPress={onRetry}
        style={[styles.retryButton, { backgroundColor: theme.tint }]}
      >
        <RefreshCw color={theme.onTint} size={16} strokeWidth={2.5} />
        <ThemedText style={[styles.retryText, { color: theme.onTint }]} type="smallBold">
          Retry
        </ThemedText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    paddingHorizontal: Spacing.three,
    gap: Spacing.three,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerText: {
    flex: 1,
    minWidth: 0,
    gap: Spacing.half,
  },
  title: {
    fontSize: 22,
    lineHeight: 28,
  },
  renameCard: {
    gap: Spacing.two,
    padding: Spacing.three,
    borderRadius: 18,
    borderWidth: 1,
  },
  renameInput: {
    minHeight: 48,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 14,
    borderWidth: 1,
    fontSize: 16,
  },
  list: {
    flex: 1,
  },
  listContent: {
    flexGrow: 0,
    gap: Spacing.three,
  },
  skeleton: {
    gap: Spacing.three,
  },
  board: {
    gap: Spacing.three,
  },
  section: {
    gap: Spacing.two + Spacing.half,
  },
  countPill: {
    paddingHorizontal: Spacing.two,
    paddingVertical: Spacing.one,
    borderRadius: 999,
    borderWidth: 1,
  },
  emptyRoster: {
    gap: Spacing.one,
    padding: Spacing.three,
    borderRadius: 18,
    borderWidth: 1,
  },
  centered: {
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.five,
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
  dangerZone: {
    gap: Spacing.two,
    paddingTop: Spacing.two,
  },
  confirmCard: {
    gap: Spacing.three,
    padding: Spacing.three,
    borderRadius: 18,
    borderWidth: 1,
  },
  confirmText: {
    gap: Spacing.half,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  grow: {
    flex: 1,
  },
  barWrap: {
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
    paddingTop: Spacing.two,
  },
});
