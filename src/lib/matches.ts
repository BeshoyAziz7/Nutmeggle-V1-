import {
  computePoints,
  currentGameweek,
  type GameweekFixture,
} from '@/components/matches/match-utils';
import type { Fixture, MatchStatus, Score } from '@/components/matches/types';
import { clubColor } from '@/lib/club-colours';
import { refreshServerTime, serverNow } from '@/lib/server-time';
import { supabase } from '@/lib/supabase';
import type { Tables } from '@/types/database';

const USE_MOCK = __DEV__ && process.env.EXPO_PUBLIC_USE_MOCK_FIXTURES === 'true';

export const MOCK_FIXTURES_ENABLED = USE_MOCK;

const FIXTURE_COLUMNS =
  'id, gameweek, home_team, away_team, home_short, away_short, home_crest, away_crest, kickoff_at, home_score, away_score, status' as const;

const VALID_STATUSES: MatchStatus[] = ['scheduled', 'live', 'finished', 'postponed', 'cancelled'];

type FixtureRow = Pick<
  Tables<'fixtures'>,
  | 'id'
  | 'gameweek'
  | 'home_team'
  | 'away_team'
  | 'home_short'
  | 'away_short'
  | 'home_crest'
  | 'away_crest'
  | 'kickoff_at'
  | 'home_score'
  | 'away_score'
  | 'status'
>;

type StoredPrediction = {
  score: Score;
  points: number | null;
};

export function asStatus(value: string): MatchStatus {
  return VALID_STATUSES.includes(value as MatchStatus) ? (value as MatchStatus) : 'scheduled';
}

function asPoints(value: number | null | undefined): 0 | 1 | 2 | null {
  return value === 0 || value === 1 || value === 2 ? value : null;
}

function mapFixture(
  row: FixtureRow,
  prediction: Score | null,
  storedPoints: number | null
): Fixture {
  const status = asStatus(row.status);
  const actualScore: Score | null =
    (status === 'finished' || status === 'live') &&
    row.home_score !== null &&
    row.away_score !== null
      ? { homeScore: row.home_score, awayScore: row.away_score }
      : null;

  const points =
    status === 'finished'
      ? (asPoints(storedPoints) ?? computePoints(status, prediction, actualScore))
      : computePoints(status, prediction, actualScore);

  return {
    id: row.id,
    gameweek: row.gameweek,
    homeTeam: row.home_team,
    awayTeam: row.away_team,
    homeShort: row.home_short,
    awayShort: row.away_short,
    homeCrest: row.home_crest,
    awayCrest: row.away_crest,
    homeColor: clubColor(row.home_team, row.home_short),
    awayColor: clubColor(row.away_team, row.away_short),
    kickoffAt: row.kickoff_at,
    status,
    prediction,
    actualScore,
    points,
  };
}

export async function fetchMatches(): Promise<Fixture[]> {
  if (USE_MOCK) {
    const { mockFixtures } = await import('@/components/matches/mock-fixtures');
    return mockFixtures;
  }

  const [, fixturesResult, predictionsResult] = await Promise.all([
    refreshServerTime(),
    supabase.from('fixtures').select(FIXTURE_COLUMNS).order('kickoff_at'),
    supabase.from('predictions').select('fixture_id, home_pred, away_pred, points'),
  ]);

  if (fixturesResult.error) {
    throw new Error(fixturesResult.error.message);
  }
  if (predictionsResult.error) {
    throw new Error(predictionsResult.error.message);
  }

  const fixtures = fixturesResult.data ?? [];
  const predictionRows = predictionsResult.data ?? [];

  const predictions = new Map<string, StoredPrediction>();
  for (const row of predictionRows) {
    predictions.set(row.fixture_id, {
      score: { homeScore: row.home_pred, awayScore: row.away_pred },
      points: row.points,
    });
  }

  return fixtures.map((row) => {
    const stored = predictions.get(row.id) ?? null;
    return mapFixture(row, stored?.score ?? null, stored?.points ?? null);
  });
}

export async function fetchCurrentGameweek(): Promise<number> {
  if (USE_MOCK) {
    const { mockFixtures } = await import('@/components/matches/mock-fixtures');
    return currentGameweek(mockFixtures);
  }

  await refreshServerTime();

  const { data, error } = await supabase.from('fixtures').select('gameweek, status, kickoff_at');

  if (error) {
    throw new Error(error.message);
  }

  const rows: GameweekFixture[] = (data ?? []).map((row) => ({
    gameweek: row.gameweek,
    status: asStatus(row.status),
    kickoffAt: row.kickoff_at,
  }));

  return currentGameweek(rows, serverNow());
}

export async function fetchMyPicks(): Promise<Fixture[]> {
  if (USE_MOCK) {
    const { mockFixtures } = await import('@/components/matches/mock-fixtures');
    return mockFixtures.filter((fixture) => fixture.prediction !== null);
  }

  await refreshServerTime();

  const { data: predictionData, error: predictionsError } = await supabase
    .from('predictions')
    .select('fixture_id, home_pred, away_pred, points');

  if (predictionsError) {
    throw new Error(predictionsError.message);
  }

  const predictions = predictionData ?? [];
  if (predictions.length === 0) {
    return [];
  }

  const { data: fixtureData, error: fixturesError } = await supabase
    .from('fixtures')
    .select(FIXTURE_COLUMNS);

  if (fixturesError) {
    throw new Error(fixturesError.message);
  }

  const fixtures = fixtureData ?? [];
  const fixturesById = new Map<string, FixtureRow>();
  for (const row of fixtures) {
    fixturesById.set(row.id, row);
  }

  const picks: Fixture[] = [];
  for (const row of predictions) {
    const fixtureRow = fixturesById.get(row.fixture_id);
    if (!fixtureRow) {
      continue;
    }
    picks.push(
      mapFixture(fixtureRow, { homeScore: row.home_pred, awayScore: row.away_pred }, row.points)
    );
  }
  return picks;
}

type PgError = { code?: string; message?: string };

function friendlyPredictionError(error: PgError, fallback: string): string {
  if (error.code === '42501' && /kicked off/i.test(error.message ?? '')) {
    return 'This match has already kicked off.';
  }
  if (error.code === '42501' && /current gameweek/i.test(error.message ?? '')) {
    return 'Picks are only open for the current gameweek.';
  }
  if (error.code === '23505') {
    return 'You have already predicted this match.';
  }
  return fallback;
}

const SAVE_FAILED = 'Could not save your pick. Please try again.';
const DELETE_FAILED = 'Could not delete your pick. Please try again.';

export async function savePrediction(fixtureId: string, score: Score): Promise<void> {
  if (USE_MOCK) {
    return;
  }

  const { error } = await supabase.rpc('save_prediction', {
    p_fixture: fixtureId,
    p_home_pred: score.homeScore,
    p_away_pred: score.awayScore,
  });

  if (error) {
    throw new Error(friendlyPredictionError(error, SAVE_FAILED));
  }
}

export async function deletePrediction(userId: string, fixtureId: string): Promise<void> {
  if (USE_MOCK) {
    return;
  }

  const { data, error } = await supabase
    .from('predictions')
    .delete()
    .eq('user_id', userId)
    .eq('fixture_id', fixtureId)
    .select('id');

  if (error) {
    throw new Error(friendlyPredictionError(error, DELETE_FAILED));
  }
  if (!Array.isArray(data) || data.length === 0) {
    throw new Error('This match has already kicked off.');
  }
}
