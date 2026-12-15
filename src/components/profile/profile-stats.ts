import type { Fixture } from '@/components/matches/types';
import { isScoredPick, pickStatus, type PickStatus } from '@/components/picks/picks-utils';

export const FORM_LENGTH = 5;

export type ProfileStats = {
  points: number;
  picks: number;
  scored: number;
  hits: number;
  pending: number;
  correctScore: number;
  correctWinner: number;
  wrong: number;
  cancelled: number;
  accuracy: number;
  bestGameweek: { gameweek: number; points: number } | null;
  currentStreak: number;
  bestStreak: number;
  form: PickStatus[];
  weekly: { gameweek: number; points: number }[];
};

function kickoffMs(fixture: Fixture): number {
  const value = new Date(fixture.kickoffAt).getTime();
  return Number.isFinite(value) ? value : Number.POSITIVE_INFINITY;
}

function byPlayedOrder(a: Fixture, b: Fixture): number {
  if (a.gameweek !== b.gameweek) {
    return a.gameweek - b.gameweek;
  }
  const aKickoff = kickoffMs(a);
  const bKickoff = kickoffMs(b);
  if (aKickoff !== bKickoff) {
    return aKickoff < bKickoff ? -1 : 1;
  }
  return a.id.localeCompare(b.id);
}

export function computeProfileStats(picks: Fixture[]): ProfileStats {
  let points = 0;
  const counts = { correctScore: 0, correctWinner: 0, wrong: 0, pending: 0, cancelled: 0 };

  for (const pick of picks) {
    counts[pickStatus(pick)] += 1;
    points += pick.points ?? 0;
  }

  const scoredPicks = picks.filter(isScoredPick).sort(byPlayedOrder);
  const scored = scoredPicks.length;
  const hits = counts.correctScore + counts.correctWinner;

  const pointsByWeek = new Map<number, number>();
  for (const pick of scoredPicks) {
    pointsByWeek.set(pick.gameweek, (pointsByWeek.get(pick.gameweek) ?? 0) + (pick.points ?? 0));
  }
  const weekly = [...pointsByWeek.entries()]
    .map(([gameweek, weekPoints]) => ({ gameweek, points: weekPoints }))
    .sort((a, b) => a.gameweek - b.gameweek);

  const bestGameweek =
    weekly.length === 0
      ? null
      : weekly.reduce((best, week) => (week.points > best.points ? week : best));

  let bestStreak = 0;
  let running = 0;
  for (const pick of scoredPicks) {
    if ((pick.points ?? 0) > 0) {
      running += 1;
      bestStreak = Math.max(bestStreak, running);
    } else {
      running = 0;
    }
  }

  let currentStreak = 0;
  for (let index = scoredPicks.length - 1; index >= 0; index -= 1) {
    if ((scoredPicks[index].points ?? 0) > 0) {
      currentStreak += 1;
    } else {
      break;
    }
  }

  const form = scoredPicks.slice(-FORM_LENGTH).reverse().map(pickStatus);

  return {
    points,
    picks: picks.length,
    scored,
    hits,
    pending: counts.pending,
    correctScore: counts.correctScore,
    correctWinner: counts.correctWinner,
    wrong: counts.wrong,
    cancelled: counts.cancelled,
    accuracy: scored === 0 ? 0 : hits / scored,
    bestGameweek,
    currentStreak,
    bestStreak,
    form,
    weekly,
  };
}

export function averagePoints(weekly: ProfileStats['weekly']): number | null {
  if (weekly.length === 0) {
    return null;
  }
  return weekly.reduce((total, week) => total + week.points, 0) / weekly.length;
}

export function formatMemberSince(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return 'Unknown';
  }
  return date.toLocaleDateString(undefined, { month: 'short', year: 'numeric' });
}
