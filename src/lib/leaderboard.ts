import { GAMEWEEK_MAX, GAMEWEEK_MIN, currentGameweek } from '@/components/matches/match-utils';
import { asStatus } from '@/lib/matches';
import { refreshServerTime, serverNow } from '@/lib/server-time';
import { supabase } from '@/lib/supabase';

export type LeaderboardEntry = {
  username: string;
  points: number;
  exactScores: number;
  rank: number;
  movement: number | null;
  isMe: boolean;
};

const LOAD_FAILED = 'Could not load the leaderboard. Please try again.';
const NOT_SET_UP =
  'The leaderboard is not set up yet. Run supabase/migrations/20261117000000_leaderboard.sql.';

async function fetchBoard(gameweek: number | null): Promise<LeaderboardEntry[]> {
  const args = gameweek === null ? {} : { p_gameweek: gameweek };
  const { data, error } = await supabase.rpc('leaderboard', args);

  if (error) {
    throw new Error(friendlyLeaderboardError(error));
  }

  return (data ?? []).map((row) => ({
    username: row.username,
    points: row.total_points,
    exactScores: row.exact_scores,
    rank: row.rank,
    movement: null,
    isMe: row.is_me === true,
  }));
}

export async function fetchLeaderboard(gameweek: number | null): Promise<LeaderboardEntry[]> {
  if (gameweek === null) {
    return fetchBoard(null);
  }

  const [current, previous] = await Promise.all([
    fetchBoard(gameweek),
    fetchBoard(gameweek - 1).catch(() => []),
  ]);
  const previousRanks = new Map(previous.map((entry) => [entry.username, entry.rank]));

  return current.map((entry) => {
    const previousRank = previousRanks.get(entry.username);
    return {
      ...entry,
      movement: previousRank === undefined ? null : previousRank - entry.rank,
    };
  });
}

export type GameweekBounds = {
  min: number;
  current: number;
  max: number;
};

export async function fetchGameweekBounds(): Promise<GameweekBounds> {
  await refreshServerTime();

  const { data, error } = await supabase.from('fixtures').select('gameweek, status, kickoff_at');

  if (error) {
    throw new Error(LOAD_FAILED);
  }

  const rows = (data ?? []).map((row) => ({
    gameweek: row.gameweek,
    status: asStatus(row.status),
    kickoffAt: row.kickoff_at,
  }));

  if (rows.length === 0) {
    return { min: GAMEWEEK_MIN, current: GAMEWEEK_MIN, max: GAMEWEEK_MAX };
  }

  let min = rows[0].gameweek;
  let max = rows[0].gameweek;
  for (const row of rows) {
    min = Math.min(min, row.gameweek);
    max = Math.max(max, row.gameweek);
  }

  return { min, current: currentGameweek(rows, serverNow()), max };
}

type PgError = { code?: string; message?: string };

function friendlyLeaderboardError(error: PgError): string {
  const code = error.code ?? '';
  const message = error.message ?? '';

  if (code === 'PGRST202' || code === '42883' || /could not find the function/i.test(message)) {
    return NOT_SET_UP;
  }

  return LOAD_FAILED;
}
