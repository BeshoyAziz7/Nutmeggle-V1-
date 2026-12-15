import { withPrediction } from '@/components/matches/match-utils';
import type { Fixture } from '@/components/matches/types';

export type PickChangeSource = 'matches' | 'picks';

export type PickChange =
  | { type: 'saved'; source: PickChangeSource; fixture: Fixture }
  | { type: 'deleted'; source: PickChangeSource; fixtureId: string };

type Listener = (change: PickChange) => void;

const listeners = new Set<Listener>();
let revision = 0;

export function publishPickChange(change: PickChange): void {
  revision += 1;
  for (const listener of listeners) {
    listener(change);
  }
}

export function subscribeToPickChanges(source: PickChangeSource, listener: Listener): () => void {
  const wrapped: Listener = (change) => {
    if (change.source !== source) {
      listener(change);
    }
  };
  listeners.add(wrapped);
  return () => {
    listeners.delete(wrapped);
  };
}

export function applyPickChange(rows: Fixture[], change: PickChange): Fixture[] {
  if (change.type === 'deleted') {
    return rows.map((row) => (row.id === change.fixtureId ? withPrediction(row, null) : row));
  }

  const { prediction } = change.fixture;
  if (!prediction) {
    return rows;
  }
  if (!rows.some((row) => row.id === change.fixture.id)) {
    return [change.fixture, ...rows];
  }
  return rows.map((row) => (row.id === change.fixture.id ? withPrediction(row, prediction) : row));
}

export function pickSyncRevision(): number {
  return revision;
}
