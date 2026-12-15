import { currentGameweek } from '@/components/matches/match-utils';
import type { Fixture, Score } from '@/components/matches/types';
import { MOCK_FIXTURES_ENABLED, fetchMatches } from '@/lib/matches';
import { serverNow } from '@/lib/server-time';
import { supabase } from '@/lib/supabase';

const FORM_LENGTH = 5;
const MEETING_LENGTH = 5;

const LOAD_FAILED = 'Could not load this match. Please try again.';
const NOT_SET_UP =
  'Community picks are not set up yet. Run supabase/migrations/20261212000000_fixture_pick_split.sql.';
const DEMO_SPLIT = 'Community picks are off while the app shows demo fixtures.';

export type FormResult = 'win' | 'draw' | 'loss';

export type FormMatch = {
  fixtureId: string;
  result: FormResult;
  summary: string;
};

export type Meeting = {
  fixtureId: string;
  gameweek: number;
  kickoffAt: string;
  homeTeam: string;
  awayTeam: string;
  homeScore: number;
  awayScore: number;
};

export type UpcomingMeeting = {
  fixtureId: string;
  gameweek: number;
  kickoffAt: string;
  homeTeam: string;
  awayTeam: string;
};

export type PickSplit = {
  home: number;
  draw: number;
  away: number;
  total: number;
};

export type MatchDetailData = {
  fixture: Fixture;
  openGameweek: number;
  homeForm: FormMatch[];
  awayForm: FormMatch[];
  meetings: Meeting[];
  nextMeeting: UpcomingMeeting | null;
  split: PickSplit | null;
  splitError: string | null;
};

const RESULT_WORD: Record<FormResult, string> = {
  win: 'Won',
  draw: 'Drew',
  loss: 'Lost',
};

type PlayedFixture = Fixture & { actualScore: Score; status: 'finished' };

function hasResult(fixture: Fixture): fixture is PlayedFixture {
  return fixture.status === 'finished' && fixture.actualScore !== null;
}

function kickoffMs(fixture: Fixture): number {
  return new Date(fixture.kickoffAt).getTime();
}

function buildForm(played: PlayedFixture[], team: string): FormMatch[] {
  const form: FormMatch[] = [];

  for (const fixture of played) {
    if (fixture.homeTeam !== team && fixture.awayTeam !== team) {
      continue;
    }

    const home = fixture.homeTeam === team;
    const goalsFor = home ? fixture.actualScore.homeScore : fixture.actualScore.awayScore;
    const goalsAgainst = home ? fixture.actualScore.awayScore : fixture.actualScore.homeScore;
    const opponent = home ? fixture.awayTeam : fixture.homeTeam;
    const result: FormResult =
      goalsFor > goalsAgainst ? 'win' : goalsFor === goalsAgainst ? 'draw' : 'loss';

    form.push({
      fixtureId: fixture.id,
      result,
      summary: `${RESULT_WORD[result]} ${goalsFor}\u2013${goalsAgainst} ${
        home ? 'at home to' : 'away to'
      } ${opponent}`,
    });

    if (form.length === FORM_LENGTH) {
      break;
    }
  }

  return form;
}

function toMeeting(fixture: PlayedFixture): Meeting {
  return {
    fixtureId: fixture.id,
    gameweek: fixture.gameweek,
    kickoffAt: fixture.kickoffAt,
    homeTeam: fixture.homeTeam,
    awayTeam: fixture.awayTeam,
    homeScore: fixture.actualScore.homeScore,
    awayScore: fixture.actualScore.awayScore,
  };
}

type SplitResult = { split: PickSplit | null; error: string | null };

type PgError = { code?: string; message?: string };

function friendlySplitError(error: PgError): string {
  const code = error.code ?? '';
  const message = error.message ?? '';

  if (code === 'PGRST202' || code === '42883' || /could not find the function/i.test(message)) {
    return NOT_SET_UP;
  }

  return LOAD_FAILED;
}

async function loadSplit(fixtureId: string): Promise<SplitResult> {
  if (MOCK_FIXTURES_ENABLED) {
    return { split: null, error: DEMO_SPLIT };
  }

  const { data, error } = await supabase.rpc('fixture_pick_split', { p_fixture: fixtureId });

  if (error) {
    return { split: null, error: friendlySplitError(error) };
  }

  const row = data?.[0];
  if (!row) {
    return { split: null, error: LOAD_FAILED };
  }

  return {
    split: {
      home: Number(row.home_picks ?? 0),
      draw: Number(row.draw_picks ?? 0),
      away: Number(row.away_picks ?? 0),
      total: Number(row.total_picks ?? 0),
    },
    error: null,
  };
}

export async function fetchMatchDetail(fixtureId: string): Promise<MatchDetailData> {
  const [fixtures, splitResult] = await Promise.all([fetchMatches(), loadSplit(fixtureId)]);

  const fixture = fixtures.find((row) => row.id === fixtureId);
  if (!fixture) {
    throw new Error('This match is no longer available.');
  }

  const now = serverNow();
  const viewedKickoff = kickoffMs(fixture);
  const played = fixtures
    .filter(hasResult)
    .filter((row) => kickoffMs(row) < viewedKickoff)
    .sort((a, b) => kickoffMs(b) - kickoffMs(a));

  const isSamePair = (row: Fixture) =>
    (row.homeTeam === fixture.homeTeam && row.awayTeam === fixture.awayTeam) ||
    (row.homeTeam === fixture.awayTeam && row.awayTeam === fixture.homeTeam);

  const meetings = played.filter(isSamePair).slice(0, MEETING_LENGTH).map(toMeeting);

  const next = fixtures
    .filter(
      (row) =>
        row.id !== fixture.id &&
        isSamePair(row) &&
        row.status === 'scheduled' &&
        kickoffMs(row) > now
    )
    .sort((a, b) => kickoffMs(a) - kickoffMs(b))[0];

  return {
    fixture,
    openGameweek: currentGameweek(fixtures, now),
    homeForm: buildForm(played, fixture.homeTeam),
    awayForm: buildForm(played, fixture.awayTeam),
    meetings,
    nextMeeting: next
      ? {
          fixtureId: next.id,
          gameweek: next.gameweek,
          kickoffAt: next.kickoffAt,
          homeTeam: next.homeTeam,
          awayTeam: next.awayTeam,
        }
      : null,
    split: splitResult.split,
    splitError: splitResult.error,
  };
}
