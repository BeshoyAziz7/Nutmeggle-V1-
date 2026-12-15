import type { Fixture } from '@/components/matches/types';

export type PickStatus = 'pending' | 'correctScore' | 'correctWinner' | 'wrong' | 'cancelled';

export const PICK_STATUS_LABEL: Record<PickStatus, string> = {
  pending: 'Pending',
  correctScore: 'Correct score',
  correctWinner: 'Correct winner',
  wrong: 'Wrong',
  cancelled: 'Cancelled',
};

export type PickCounts = Record<PickStatus, number>;

export function pickStatus(fixture: Fixture): PickStatus {
  if (fixture.status === 'cancelled') {
    return 'cancelled';
  }
  if (fixture.status !== 'finished' || fixture.points === null) {
    return 'pending';
  }
  if (fixture.points === 2) {
    return 'correctScore';
  }
  if (fixture.points === 1) {
    return 'correctWinner';
  }
  return 'wrong';
}

export function isScoredPick(fixture: Fixture): boolean {
  return fixture.status === 'finished' && fixture.points !== null;
}

export function countPicks(fixtures: Fixture[]): PickCounts {
  const counts: PickCounts = {
    pending: 0,
    correctScore: 0,
    correctWinner: 0,
    wrong: 0,
    cancelled: 0,
  };
  for (const fixture of fixtures) {
    counts[pickStatus(fixture)] += 1;
  }
  return counts;
}

export function totalPoints(fixtures: Fixture[]): number {
  return fixtures.reduce((sum, fixture) => sum + (fixture.points ?? 0), 0);
}

export type GameweekGroup = {
  gameweek: number;
  picks: Fixture[];
  points: number;
  counts: PickCounts;
};

export function groupPicksByGameweek(fixtures: Fixture[]): GameweekGroup[] {
  const byGameweek = new Map<number, Fixture[]>();
  for (const fixture of fixtures) {
    const bucket = byGameweek.get(fixture.gameweek);
    if (bucket) {
      bucket.push(fixture);
    } else {
      byGameweek.set(fixture.gameweek, [fixture]);
    }
  }

  return [...byGameweek.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([gameweek, picks]) => ({
      gameweek,
      picks: picks.sort(
        (a, b) => new Date(a.kickoffAt).getTime() - new Date(b.kickoffAt).getTime()
      ),
      points: totalPoints(picks),
      counts: countPicks(picks),
    }));
}

function plural(count: number, singular: string, pluralForm: string): string {
  return `${count} ${count === 1 ? singular : pluralForm}`;
}

export function describeCounts(counts: PickCounts): string {
  const parts: string[] = [];
  if (counts.correctScore > 0) {
    parts.push(plural(counts.correctScore, 'correct score', 'correct scores'));
  }
  if (counts.correctWinner > 0) {
    parts.push(plural(counts.correctWinner, 'correct winner', 'correct winners'));
  }
  if (counts.wrong > 0) {
    parts.push(plural(counts.wrong, 'wrong', 'wrong'));
  }
  if (counts.cancelled > 0) {
    parts.push(plural(counts.cancelled, 'cancelled', 'cancelled'));
  }
  if (counts.pending > 0) {
    parts.push(plural(counts.pending, 'pending', 'pending'));
  }
  return parts.join(' \u00b7 ');
}

export type PicksSummary = {
  points: number;
  total: number;
  counts: PickCounts;
};

export function summarizePicks(fixtures: Fixture[]): PicksSummary {
  return {
    points: totalPoints(fixtures),
    total: fixtures.length,
    counts: countPicks(fixtures),
  };
}

export type PicksSection = {
  gameweek: number;
  data: Fixture[];
  points: number;
  scored: number;
  summary: string;
};

export function toSections(fixtures: Fixture[]): PicksSection[] {
  return groupPicksByGameweek(fixtures).map((group) => ({
    gameweek: group.gameweek,
    data: group.picks,
    points: group.points,
    scored: group.counts.correctScore + group.counts.correctWinner + group.counts.wrong,
    summary: describeCounts(group.counts),
  }));
}
