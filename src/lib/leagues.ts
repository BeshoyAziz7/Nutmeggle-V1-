import { Platform, Share } from 'react-native';

import type { LeaderboardEntry } from '@/lib/leaderboard';
import { supabase } from '@/lib/supabase';

export type League = {
  id: string;
  name: string;
  joinCode: string;
  isOwner: boolean;
  memberCount: number;
  createdAt: string;
};

export type JoinedLeague = {
  id: string;
  name: string;
  joinCode: string;
  alreadyMember: boolean;
};

export type LeagueRosterEntry = {
  userId: string;
  username: string;
  isOwner: boolean;
  joinedAt: string;
  isMe: boolean;
};

const LOAD_FAILED = 'Could not load your leagues. Please try again.';
const CREATE_FAILED = 'Could not create the league. Please try again.';
const JOIN_FAILED = 'That code did not work. Check it and try again.';
const LEAVE_FAILED = 'Could not leave the league. Please try again.';
const RENAME_FAILED = 'Could not rename the league. Please try again.';
const DELETE_FAILED = 'Could not delete the league. Please try again.';
const BOARD_FAILED = 'Could not load the league table. Please try again.';
const NOT_SET_UP =
  'Leagues are not set up yet. Run supabase/migrations/20261118000000_leagues.sql.';

export async function fetchMyLeagues(): Promise<League[]> {
  const { data, error } = await supabase.rpc('my_leagues');

  if (error) {
    throw new Error(friendlyLeagueError(error, LOAD_FAILED));
  }

  return (data ?? []).map((row) => ({
    id: row.id,
    name: row.name,
    joinCode: row.join_code,
    isOwner: row.is_owner,
    memberCount: row.member_count,
    createdAt: row.created_at,
  }));
}

export async function createLeague(name: string): Promise<JoinedLeague> {
  const { data, error } = await supabase.rpc('create_league', { p_name: name });

  if (error) {
    throw new Error(friendlyLeagueError(error, CREATE_FAILED));
  }

  const row = (data ?? [])[0];
  if (!row) {
    throw new Error(CREATE_FAILED);
  }

  return { id: row.id, name: row.name, joinCode: row.join_code, alreadyMember: false };
}

export async function joinLeague(code: string): Promise<JoinedLeague> {
  const { data, error } = await supabase.rpc('join_league', { p_code: code });

  if (error) {
    throw new Error(friendlyLeagueError(error, JOIN_FAILED));
  }

  const row = (data ?? [])[0];
  if (!row) {
    throw new Error(JOIN_FAILED);
  }

  return {
    id: row.id,
    name: row.name,
    joinCode: row.join_code,
    alreadyMember: row.already_member === true,
  };
}

export async function leaveLeague(leagueId: string): Promise<void> {
  const { error } = await supabase.rpc('leave_league', { p_league: leagueId });

  if (error) {
    throw new Error(friendlyLeagueError(error, LEAVE_FAILED));
  }
}

export async function removeLeagueMember(leagueId: string, userId: string): Promise<void> {
  const { error } = await supabase.rpc('remove_league_member', {
    p_league: leagueId,
    p_member: userId,
  });

  if (error) {
    throw new Error(friendlyLeagueError(error, LEAVE_FAILED));
  }
}

export async function renameLeague(leagueId: string, name: string): Promise<void> {
  const { data, error } = await supabase
    .from('leagues')
    .update({ name })
    .eq('id', leagueId)
    .select('id');

  if (error) {
    throw new Error(friendlyLeagueError(error, RENAME_FAILED));
  }

  if ((data ?? []).length === 0) {
    throw new Error('Only the league creator can rename it.');
  }
}

export async function deleteLeague(leagueId: string): Promise<void> {
  const { data, error } = await supabase.from('leagues').delete().eq('id', leagueId).select('id');

  if (error) {
    throw new Error(friendlyLeagueError(error, DELETE_FAILED));
  }

  if ((data ?? []).length === 0) {
    throw new Error('Only the league creator can delete it.');
  }
}

export async function fetchLeagueRoster(leagueId: string): Promise<LeagueRosterEntry[]> {
  const { data, error } = await supabase.rpc('league_roster', { p_league: leagueId });

  if (error) {
    throw new Error(friendlyLeagueError(error, LOAD_FAILED));
  }

  return (data ?? []).map((row) => ({
    userId: row.user_id,
    username: row.username,
    isOwner: row.is_owner,
    joinedAt: row.joined_at,
    isMe: row.is_me === true,
  }));
}

export async function fetchLeagueLeaderboard(
  leagueId: string,
  gameweek: number | null
): Promise<LeaderboardEntry[]> {
  const args =
    gameweek === null ? { p_league: leagueId } : { p_league: leagueId, p_gameweek: gameweek };
  const { data, error } = await supabase.rpc('league_leaderboard', args);

  if (error) {
    throw new Error(friendlyLeagueError(error, BOARD_FAILED));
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

export async function shareLeagueInvite(name: string, code: string): Promise<void> {
  const message = `Join my league "${name}" on the prediction app. Code: ${code}`;

  if (Platform.OS === 'web') {
    const nav = globalThis.navigator as
      (Navigator & { share?: (data: { text: string }) => Promise<void> }) | undefined;

    if (nav?.share) {
      await nav.share({ text: message });
      return;
    }
    if (nav?.clipboard) {
      await nav.clipboard.writeText(message);
    }
    return;
  }

  await Share.share({ message });
}

type PgError = { code?: string; message?: string };

function friendlyLeagueError(error: PgError, fallback: string): string {
  const code = error.code ?? '';
  const message = error.message ?? '';

  if (code === 'PGRST202' || code === '42883' || /could not find the function/i.test(message)) {
    return NOT_SET_UP;
  }

  if ((code === '22023' || code === 'P0001' || code === 'P0002') && message) {
    return message;
  }

  return fallback;
}
