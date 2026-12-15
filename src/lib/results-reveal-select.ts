import type { Fixture } from '@/components/matches/types';
import { isScoredPick, pickStatus } from '@/components/picks/picks-utils';

export type ResultsRevealSummary = {
  gameweek: number;
  points: number;
  exact: number;
  hits: number;
  scored: number;
};

export type RevealClaim = ResultsRevealSummary & {
  ids: string[];
};

export function newestScoredWeek(fixtures: Fixture[]): number | null {
  let newest: number | null = null;

  for (const fixture of fixtures) {
    if (fixture.prediction === null || !isScoredPick(fixture)) {
      continue;
    }
    if (newest === null || fixture.gameweek > newest) {
      newest = fixture.gameweek;
    }
  }

  return newest;
}

export function buildReveal(
  fixtures: Fixture[],
  gameweek: number,
  shown: ReadonlySet<string>
): RevealClaim | null {
  const fresh = fixtures.filter(
    (fixture) =>
      fixture.gameweek === gameweek &&
      fixture.prediction !== null &&
      isScoredPick(fixture) &&
      !shown.has(fixture.id)
  );

  if (fresh.length === 0) {
    return null;
  }

  let points = 0;
  let exact = 0;
  let hits = 0;

  for (const fixture of fresh) {
    const status = pickStatus(fixture);
    points += fixture.points ?? 0;
    if (status === 'correctScore') {
      exact += 1;
      hits += 1;
    } else if (status === 'correctWinner') {
      hits += 1;
    }
  }

  return {
    gameweek,
    points,
    exact,
    hits,
    scored: fresh.length,
    ids: fresh.map((fixture) => fixture.id),
  };
}
