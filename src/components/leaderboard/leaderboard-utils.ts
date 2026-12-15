import type { LeaderboardEntry } from '@/lib/leaderboard';

export type LeaderboardScope = 'all-time' | 'gameweek';

const MEDAL_COLORS = ['#D9A62E', '#9AA3AE', '#B4763A'] as const;

export function medalColor(rank: number): string | null {
  return rank >= 1 && rank <= MEDAL_COLORS.length ? MEDAL_COLORS[rank - 1] : null;
}

export function withAlpha(hex: string, alpha: number): string {
  const clamped = Math.round(Math.min(1, Math.max(0, alpha)) * 255);
  return `${hex}${clamped.toString(16).padStart(2, '0')}`;
}

export function pointsLabel(points: number): string {
  return `${points} ${points === 1 ? 'point' : 'points'}`;
}

export function exactLabel(exactScores: number): string {
  return `${exactScores} exact ${exactScores === 1 ? 'score' : 'scores'}`;
}

export function movementLabel(movement: number | null): string | null {
  if (movement === null || movement === 0) {
    return null;
  }
  const places = Math.abs(movement);
  return `${movement > 0 ? 'up' : 'down'} ${places} ${
    places === 1 ? 'place' : 'places'
  } since last gameweek`;
}

export function describeEntry(entry: LeaderboardEntry): string {
  const movement = movementLabel(entry.movement);
  return `Rank ${entry.rank}, ${entry.username}, ${pointsLabel(entry.points)}, ${exactLabel(
    entry.exactScores
  )}${movement ? `, ${movement}` : ''}${entry.isMe ? ', you' : ''}`;
}

export function findMe(entries: LeaderboardEntry[]): LeaderboardEntry | null {
  return entries.find((entry) => entry.isMe) ?? null;
}

export const POINTS_COUNT_MS = 700;
export const POINTS_COUNT_STEPS = 12;
