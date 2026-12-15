import { useIsFocused } from 'expo-router';
import { ChevronLeft, RefreshCw } from 'lucide-react-native';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ClubHeaderWash } from '@/components/matches/club-header-wash';
import { CommunitySplit } from '@/components/matches/detail/community-split';
import { HeadToHead } from '@/components/matches/detail/head-to-head';
import { TeamForm } from '@/components/matches/detail/team-form';
import { LiveDot } from '@/components/matches/gameweek-status';
import {
  formatKickoffDay,
  formatKickoffTime,
  formatScore,
  teamColor,
} from '@/components/matches/match-utils';
import { TeamBadge } from '@/components/matches/team-badge';
import type { Fixture } from '@/components/matches/types';
import { ThemedText } from '@/components/themed-text';
import { Fonts, MaxContentWidth, Spacing } from '@/constants/theme';
import { useAppActive, useOnAppResume } from '@/hooks/use-app-active';
import { useTheme } from '@/hooks/use-theme';
import { clubColor } from '@/lib/club-colours';
import { fetchMatchDetail, type MatchDetailData } from '@/lib/match-detail';
import { serverNow } from '@/lib/server-time';
import { useThemePreference } from '@/providers/theme-provider';

const HERO_CREST = 56;

const CLOCK_TICK_MS = 30_000;
const LIVE_POLL_MS = 45_000;
const RESUME_FRESH_MS = 5_000;
const POLL_LEAD_MS = 30 * 60 * 1000;

type MatchDetailProps = {
  fixtureId: string;
  onExit: () => void;
};

function statusLineFor(fixture: Fixture, now: number, openGameweek: number): string {
  switch (fixture.status) {
    case 'live':
      return 'Live now';
    case 'finished':
      return 'Full time';
    case 'postponed':
      return 'Postponed';
    case 'cancelled':
      return 'Cancelled';
    default:
      if (fixture.gameweek > openGameweek) {
        return 'Picks not open yet';
      }
      return new Date(fixture.kickoffAt).getTime() > now
        ? 'Picks close at kickoff'
        : 'Picks closed';
  }
}

function MatchHero({
  fixture,
  now,
  openGameweek,
}: {
  fixture: Fixture;
  now: number;
  openGameweek: number;
}) {
  const theme = useTheme();
  const { scheme } = useThemePreference();

  const homeName = fixture.homeTeam;
  const awayName = fixture.awayTeam;
  const homeLabel = fixture.homeShort?.trim() || homeName;
  const awayLabel = fixture.awayShort?.trim() || awayName;

  const homeColor =
    fixture.homeColor ?? clubColor(fixture.homeTeam, fixture.homeShort) ?? teamColor(homeLabel);
  const awayColor =
    fixture.awayColor ?? clubColor(fixture.awayTeam, fixture.awayShort) ?? teamColor(awayLabel);

  const played = fixture.status === 'finished' || fixture.status === 'live';
  const status = statusLineFor(fixture, now, openGameweek);

  const centerMain = played
    ? fixture.actualScore
      ? formatScore(fixture.actualScore)
      : '\u2013'
    : formatKickoffTime(fixture.kickoffAt);
  const centerSub = played
    ? fixture.status === 'live'
      ? 'Live'
      : 'Full time'
    : formatKickoffDay(fixture.kickoffAt, now);

  const points =
    fixture.status === 'finished' && fixture.points !== null ? ` \u00b7 ${fixture.points} pts` : '';
  const picked = fixture.prediction
    ? `Your pick: ${formatScore(fixture.prediction)}${points}`
    : fixture.status === 'finished'
      ? 'No pick'
      : null;

  return (
    <View
      accessibilityLabel={`${homeName} versus ${awayName}. ${centerMain}, ${centerSub}. ${status}.${
        picked ? ` ${picked}.` : ''
      }`}
      accessible
      style={[
        styles.hero,
        { backgroundColor: theme.backgroundElement, borderColor: theme.backgroundSelected },
      ]}
    >
      <ClubHeaderWash
        awayColor={awayColor}
        backgroundColor={theme.backgroundElement}
        homeColor={homeColor}
        opacity={scheme === 'dark' ? 0.2 : 0.13}
      />

      <View style={styles.heroRow}>
        <View style={styles.heroSide}>
          <TeamBadge
            crest={fixture.homeCrest}
            name={homeName}
            short={fixture.homeShort}
            size={HERO_CREST}
          />
          <ThemedText numberOfLines={2} style={styles.heroName} type="smallBold">
            {homeLabel}
          </ThemedText>
        </View>

        <View style={styles.heroCenter}>
          <ThemedText style={styles.heroScore}>{centerMain}</ThemedText>
          <ThemedText themeColor="textSecondary" type="caption">
            {centerSub}
          </ThemedText>
        </View>

        <View style={styles.heroSide}>
          <TeamBadge
            crest={fixture.awayCrest}
            name={awayName}
            short={fixture.awayShort}
            size={HERO_CREST}
          />
          <ThemedText numberOfLines={2} style={styles.heroName} type="smallBold">
            {awayLabel}
          </ThemedText>
        </View>
      </View>

      <View style={[styles.heroFooter, { borderTopColor: theme.backgroundSelected }]}>
        <View style={styles.heroStatus}>
          {fixture.status === 'live' ? <LiveDot color={theme.danger} /> : null}
          <ThemedText
            style={fixture.status === 'live' ? { color: theme.danger } : undefined}
            themeColor={fixture.status === 'live' ? undefined : 'textSecondary'}
            type="caption"
          >
            {status}
          </ThemedText>
        </View>

        {picked ? (
          <ThemedText themeColor="textSecondary" type="caption">
            {picked}
          </ThemedText>
        ) : null}
      </View>
    </View>
  );
}

function MatchDetailContent({ data, now }: { data: MatchDetailData; now: number }) {
  const { fixture } = data;

  const picksClosed = fixture.status !== 'scheduled' || Date.parse(fixture.kickoffAt) <= now;

  const splitNote =
    fixture.gameweek > data.openGameweek
      ? 'Picks are not open for this gameweek yet.'
      : fixture.status === 'cancelled'
        ? 'This match was cancelled.'
        : fixture.status === 'finished'
          ? 'Nobody picked this match.'
          : picksClosed
            ? 'Picks closed before anyone picked this match.'
            : 'No picks yet. Be the first to pick this match.';

  return (
    <View style={styles.sections}>
      <MatchHero fixture={fixture} now={now} openGameweek={data.openGameweek} />

      <CommunitySplit
        awayLabel={fixture.awayShort?.trim() || fixture.awayTeam}
        emptyNote={splitNote}
        error={data.splitError}
        homeLabel={fixture.homeShort?.trim() || fixture.homeTeam}
        prediction={fixture.prediction}
        split={data.split}
        splitReleased={picksClosed}
        weekOpen={fixture.gameweek <= data.openGameweek}
      />

      <TeamForm
        away={{
          crest: fixture.awayCrest,
          form: data.awayForm,
          name: fixture.awayTeam,
          short: fixture.awayShort,
        }}
        home={{
          crest: fixture.homeCrest,
          form: data.homeForm,
          name: fixture.homeTeam,
          short: fixture.homeShort,
        }}
      />

      <HeadToHead
        awayShort={fixture.awayShort}
        awayTeam={fixture.awayTeam}
        homeShort={fixture.homeShort}
        homeTeam={fixture.homeTeam}
        meetings={data.meetings}
        nextMeeting={data.nextMeeting}
        now={now}
      />
    </View>
  );
}

export function MatchDetail({ fixtureId, onExit }: MatchDetailProps) {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  const [data, setData] = useState<MatchDetailData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [now, setNow] = useState(() => serverNow());
  const requestId = useRef(0);
  const lastLoadedAt = useRef(0);
  const hasData = useRef(false);
  const lastPayload = useRef<string | null>(null);

  const load = useCallback(
    async (mode: 'initial' | 'silent') => {
      const id = requestId.current + 1;
      requestId.current = id;

      try {
        const next = await fetchMatchDetail(fixtureId);
        if (requestId.current !== id) {
          return;
        }
        hasData.current = true;
        lastLoadedAt.current = Date.now();
        const fingerprint = JSON.stringify(next);
        if (mode !== 'silent' || fingerprint !== lastPayload.current) {
          lastPayload.current = fingerprint;
          setData(next);
          setNow(serverNow());
          setError(null);
        }
      } catch (loadError) {
        if (requestId.current !== id) {
          return;
        }
        if (mode === 'initial' || !hasData.current) {
          setError(loadError instanceof Error ? loadError.message : 'Something went wrong.');
        }
      } finally {
        if (requestId.current === id) {
          setLoading(false);
        }
      }
    },
    [fixtureId]
  );

  useEffect(() => {
    void Promise.resolve().then(() => load('initial'));
  }, [load]);

  const retry = () => {
    setLoading(true);
    setError(null);
    void load('initial');
  };

  const isFocused = useIsFocused();
  const appIsActive = useAppActive();
  const onScreen = isFocused && appIsActive;

  const fixture = data?.fixture ?? null;
  const kickoffMs = fixture ? new Date(fixture.kickoffAt).getTime() : Number.NaN;
  const shouldPoll =
    onScreen &&
    fixture !== null &&
    (fixture.status === 'live' ||
      (fixture.status === 'scheduled' &&
        Number.isFinite(kickoffMs) &&
        kickoffMs - now < POLL_LEAD_MS));

  useEffect(() => {
    if (!shouldPoll) {
      return;
    }
    const timer = setInterval(() => {
      void load('silent');
    }, LIVE_POLL_MS);
    return () => clearInterval(timer);
  }, [load, shouldPoll]);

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

  useOnAppResume(
    isFocused,
    useCallback(() => {
      if (lastLoadedAt.current === 0 || Date.now() - lastLoadedAt.current < RESUME_FRESH_MS) {
        return;
      }
      void load('silent');
    }, [load])
  );

  const homeShort = data?.fixture.homeShort?.trim() || data?.fixture.homeTeam;
  const awayShort = data?.fixture.awayShort?.trim() || data?.fixture.awayTeam;
  const title = homeShort && awayShort ? `${homeShort} v ${awayShort}` : 'Match';
  const caption = data ? `Gameweek ${data.fixture.gameweek}` : 'Fixtures, form and picks';

  return (
    <View style={[styles.content, { paddingTop: insets.top + Spacing.three }]}>
      <View style={styles.header}>
        <Pressable
          accessibilityLabel="Go back"
          accessibilityRole="button"
          hitSlop={6}
          onPress={onExit}
          style={styles.iconButton}
        >
          <ChevronLeft color={theme.text} size={24} strokeWidth={2.5} />
        </Pressable>

        <View style={styles.headerText}>
          <ThemedText numberOfLines={1} style={styles.title} type="heading">
            {title}
          </ThemedText>
          <ThemedText themeColor="textSecondary" type="caption">
            {caption}
          </ThemedText>
        </View>
      </View>

      {loading && !data ? (
        <View style={styles.centered}>
          <ActivityIndicator color={theme.tint} size="small" />
          <ThemedText themeColor="textSecondary" type="caption">
            Loading match
          </ThemedText>
        </View>
      ) : error && !data ? (
        <View style={styles.centered}>
          <ThemedText type="smallBold">Could not load this match</ThemedText>
          <ThemedText style={styles.errorDetail} themeColor="textSecondary" type="caption">
            {error}
          </ThemedText>
          <Pressable
            accessibilityLabel="Retry loading the match"
            accessibilityRole="button"
            onPress={retry}
            style={[styles.retryButton, { backgroundColor: theme.tint }]}
          >
            <RefreshCw color={theme.onTint} size={16} strokeWidth={2.5} />
            <ThemedText style={{ color: theme.onTint }} type="smallBold">
              Retry
            </ThemedText>
          </Pressable>
        </View>
      ) : data ? (
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          style={styles.scrollView}
        >
          <MatchDetailContent data={data} now={now} />
        </ScrollView>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
    paddingHorizontal: Spacing.three,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingBottom: Spacing.three,
  },
  iconButton: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 20,
  },
  headerText: {
    flex: 1,
    minWidth: 0,
    gap: 1,
  },
  title: {
    fontSize: 24,
    lineHeight: 28,
  },
  scrollView: {
    flex: 1,
  },
  scroll: {
    gap: Spacing.three,
    paddingBottom: Spacing.six,
  },
  sections: {
    gap: Spacing.three,
  },
  hero: {
    position: 'relative',
    borderRadius: 18,
    borderWidth: 1,
    overflow: 'hidden',
  },
  heroRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingTop: Spacing.four,
    paddingBottom: Spacing.three,
    paddingHorizontal: Spacing.three,
  },
  heroSide: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    gap: Spacing.two,
  },
  heroName: {
    textAlign: 'center',
  },
  heroCenter: {
    minWidth: 96,
    alignItems: 'center',
    gap: Spacing.half,
  },
  heroScore: {
    fontFamily: Fonts.display,
    fontWeight: 'normal',
    fontSize: 40,
    lineHeight: 44,
    fontVariant: ['tabular-nums'],
  },
  heroFooter: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.two,
    borderTopWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + Spacing.half,
  },
  heroStatus: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
  },
  errorDetail: {
    maxWidth: 320,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: Spacing.one,
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: 22,
  },
});
