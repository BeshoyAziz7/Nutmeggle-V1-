import type { Fixture } from '@/components/matches/types';
import {
  buildReveal,
  newestScoredWeek,
  type ResultsRevealSummary,
} from '@/lib/results-reveal-select';
import { resultsRevealStorage } from '@/lib/results-reveal-storage';

export type { ResultsRevealSummary };

const STORAGE_PREFIX = 'results-revealed:v1:';
const MAX_IDS = 800;

const claimedThisRun = new Map<string, Set<string>>();

function storageKey(userId: string): string {
  return `${STORAGE_PREFIX}${userId}`;
}

function readShown(userId: string): Set<string> {
  try {
    const raw = resultsRevealStorage?.getItem(storageKey(userId));
    if (!raw) {
      return new Set();
    }
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return new Set();
    }
    return new Set(parsed.filter((id): id is string => typeof id === 'string'));
  } catch {
    return new Set();
  }
}

function remember(userId: string, shown: Set<string>, ids: string[]): void {
  const session = claimedThisRun.get(userId) ?? new Set<string>();
  for (const id of ids) {
    session.add(id);
  }
  claimedThisRun.set(userId, session);

  try {
    const merged = [...shown, ...ids].slice(-MAX_IDS);
    resultsRevealStorage?.setItem(storageKey(userId), JSON.stringify(merged));
  } catch {}
}

export function claimResultsReveal(
  fixtures: Fixture[],
  userId: string | null | undefined
): ResultsRevealSummary | null {
  if (!userId) {
    return null;
  }

  const gameweek = newestScoredWeek(fixtures);
  if (gameweek === null) {
    return null;
  }

  const shown = readShown(userId);
  const session = claimedThisRun.get(userId);
  if (session) {
    for (const id of session) {
      shown.add(id);
    }
  }

  const reveal = buildReveal(fixtures, gameweek, shown);
  if (!reveal) {
    return null;
  }

  remember(userId, shown, reveal.ids);

  return {
    gameweek: reveal.gameweek,
    points: reveal.points,
    exact: reveal.exact,
    hits: reveal.hits,
    scored: reveal.scored,
  };
}
