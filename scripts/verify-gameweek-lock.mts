import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import {
  GAMEWEEK_OUTLIER_MS,
  SETTLE_GRACE_MS,
  canEditPrediction,
  currentGameweek,
  deriveCardState,
} from '../src/components/matches/match-utils.ts';
import type { Fixture, MatchStatus } from '../src/components/matches/types.ts';
import type { Database } from '../src/types/database.ts';

const loadEnvFile = (process as { loadEnvFile?: (path?: string) => void }).loadEnvFile;
if (loadEnvFile) {
  try {
    loadEnvFile('.env');
  } catch {}
}

const NOW = Date.now();
const HOUR = 60 * 60 * 1000;
const GRACE_HOURS = SETTLE_GRACE_MS / HOUR;

let passed = 0;
let failed = 0;

function check(label: string, actual: unknown, expected: unknown): void {
  const ok = JSON.stringify(actual) === JSON.stringify(expected);
  if (ok) {
    passed += 1;
    console.log(`  PASS  ${label}`);
  } else {
    failed += 1;
    console.log(
      `  FAIL  ${label}\n        expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`
    );
  }
}

type Prediction = Fixture['prediction'];

function fixture(
  gameweek: number,
  status: MatchStatus,
  kickoffOffsetHours: number,
  prediction: Prediction = null
): Fixture {
  return {
    id: `gw${gameweek}-${status}-${kickoffOffsetHours}-${prediction ? 'p' : 'n'}`,
    gameweek,
    homeTeam: 'Home FC',
    awayTeam: 'Away FC',
    kickoffAt: new Date(NOW + kickoffOffsetHours * HOUR).toISOString(),
    status,
    prediction,
    actualScore: null,
    points: null,
  };
}

function finishedWeek(gameweek: number, count = 10): Fixture[] {
  return Array.from({ length: count }, (_, index) => fixture(gameweek, 'finished', -100 - index));
}

function scheduledWeek(gameweek: number, count = 10): Fixture[] {
  return Array.from({ length: count }, (_, index) => fixture(gameweek, 'scheduled', 24 + index));
}

function scenario(title: string): void {
  console.log(`\n${title}`);
}

const week3LastMatch = fixture(3, 'scheduled', 30);
const midWeek3: Fixture[] = [
  ...finishedWeek(1),
  ...finishedWeek(2),
  ...finishedWeek(3, 9),
  week3LastMatch,
  ...scheduledWeek(4),
];

scenario('A. Week 3 in progress -> week 4 must stay locked');
check('current gameweek is 3', currentGameweek(midWeek3), 3);
check(
  'week 4 fixture is gameweek-locked',
  deriveCardState(scheduledWeek(4)[0], NOW, 3),
  'gameweek-locked'
);
check('week 4 fixture is not editable', canEditPrediction('gameweek-locked'), false);
check('week 3 remaining fixture is pickable', deriveCardState(week3LastMatch, NOW, 3), 'scheduled');
check('week 3 finished fixture stays finished', deriveCardState(midWeek3[0], NOW, 3), 'finished');

scenario('B. Week 3 last match is live');
const liveLast: Fixture[] = [
  ...finishedWeek(1),
  ...finishedWeek(2),
  ...finishedWeek(3, 9),
  fixture(3, 'live', -0.5),
];
check('current gameweek is still 3', currentGameweek(liveLast), 3);
check(
  'week 4 stays locked while week 3 is live',
  deriveCardState(scheduledWeek(4)[0], NOW, 3),
  'gameweek-locked'
);

scenario('C. Week 3 last match finishes -> week 4 unlocks');
const week3Done: Fixture[] = [
  ...finishedWeek(1),
  ...finishedWeek(2),
  ...finishedWeek(3),
  ...scheduledWeek(4),
];
check('current gameweek rolls to 4', currentGameweek(week3Done), 4);
check('week 4 fixture is now pickable', deriveCardState(scheduledWeek(4)[0], NOW, 4), 'scheduled');
check(
  'week 4 fixture with a pick is editable',
  canEditPrediction(
    deriveCardState(fixture(4, 'scheduled', 30, { homeScore: 2, awayScore: 1 }), NOW, 4)
  ),
  true
);
check(
  'week 3 finished fixture is unchanged',
  deriveCardState(finishedWeek(3)[0], NOW, 4),
  'finished'
);

scenario('D/E. A postponed or cancelled last match still lets the week end');
const postponedLast: Fixture[] = [
  ...finishedWeek(1),
  ...finishedWeek(2),
  ...finishedWeek(3, 9),
  fixture(3, 'postponed', 30),
  ...scheduledWeek(4),
];
const cancelledLast: Fixture[] = [
  ...finishedWeek(1),
  ...finishedWeek(2),
  ...finishedWeek(3, 9),
  fixture(3, 'cancelled', 30),
  ...scheduledWeek(4),
];
check('postponed last match -> current gameweek 4', currentGameweek(postponedLast), 4);
check('cancelled last match -> current gameweek 4', currentGameweek(cancelledLast), 4);

scenario('F. A week 3 match that has kicked off but is not reported finished');
const staleCurrent = fixture(3, 'scheduled', -1);
const staleWeek3: Fixture[] = [
  ...finishedWeek(1),
  ...finishedWeek(2),
  ...finishedWeek(3, 9),
  staleCurrent,
  ...scheduledWeek(4),
];
check('current gameweek is still 3', currentGameweek(staleWeek3), 3);
check(
  'that match is locked per-match, not by gameweek',
  deriveCardState(staleCurrent, NOW, 3),
  'locked'
);
check('week 4 is still locked', deriveCardState(scheduledWeek(4)[0], NOW, 3), 'gameweek-locked');

scenario(`G. A stale match older than the ${GRACE_HOURS}h grace no longer holds the gate`);
const stalePast = fixture(2, 'scheduled', -GRACE_HOURS - 1);
const staleWeek2: Fixture[] = [
  ...finishedWeek(1),
  ...finishedWeek(2, 9),
  stalePast,
  ...scheduledWeek(3),
  ...scheduledWeek(4),
];
check('current gameweek rolls past the stale week', currentGameweek(staleWeek2), 3);
check(
  'the past-week stale match is per-match locked, never "gameweek-locked"',
  deriveCardState(stalePast, NOW, 3),
  'locked'
);
check(
  'week 3 is now pickable',
  deriveCardState(scheduledWeek(3)[0], NOW, currentGameweek(staleWeek2)),
  'scheduled'
);
check(
  'week 4 is still gameweek-locked',
  deriveCardState(scheduledWeek(4)[0], NOW, currentGameweek(staleWeek2)),
  'gameweek-locked'
);

scenario('H/I. Degenerate cases');
check('no fixtures -> gameweek 1', currentGameweek([]), 1);
check(
  'season fully played -> latest gameweek',
  currentGameweek([...finishedWeek(1), ...finishedWeek(2), ...finishedWeek(3)]),
  3
);

scenario('J. A pick that already exists in a future week is read-only');
const futurePick = fixture(4, 'scheduled', 30, { homeScore: 1, awayScore: 0 });
check(
  'future-week pick renders as gameweek-locked',
  deriveCardState(futurePick, NOW, 3),
  'gameweek-locked'
);
check(
  'future-week pick cannot be edited or deleted',
  canEditPrediction(deriveCardState(futurePick, NOW, 3)),
  false
);

scenario('L. Boundary flip: the very last week-3 match changes state');
const base: Fixture[] = [...finishedWeek(1), ...finishedWeek(2), ...finishedWeek(3, 9)];
const gw4 = scheduledWeek(4)[0];
check(
  'before: week 4 locked',
  deriveCardState(gw4, NOW, currentGameweek([...base, fixture(3, 'scheduled', 30), gw4])),
  'gameweek-locked'
);
check(
  'after: week 4 pickable',
  deriveCardState(gw4, NOW, currentGameweek([...base, fixture(3, 'finished', -1), gw4])),
  'scheduled'
);

scenario('K. Grace-period boundary');
check(
  `kickoff exactly ${GRACE_HOURS}h ago settles the fixture`,
  currentGameweek([...base, fixture(3, 'scheduled', -GRACE_HOURS), gw4]),
  4
);
check(
  'kickoff just inside the grace window still holds the gate',
  currentGameweek([...base, fixture(3, 'scheduled', -GRACE_HOURS + 1), gw4]),
  3
);

scenario('M. A long-rescheduled fixture cannot re-lock an old gameweek');
const playedWeek3 = finishedWeek(3, 9);
const week4 = scheduledWeek(4);
const earlierWeeks = [...finishedWeek(1), ...finishedWeek(2)];
const firstWeek3Kickoff = Math.min(...playedWeek3.map((item) => Date.parse(item.kickoffAt)));
const atWeek3Offset = (afterFirstMs: number): Fixture => ({
  ...fixture(3, 'scheduled', 0),
  id: `gw3-rescheduled-${afterFirstMs}`,
  kickoffAt: new Date(firstWeek3Kickoff + afterFirstMs).toISOString(),
});

const atBoundary = atWeek3Offset(GAMEWEEK_OUTLIER_MS);
const pastBoundary = atWeek3Offset(GAMEWEEK_OUTLIER_MS + HOUR);

check(
  `kickoff exactly ${GAMEWEEK_OUTLIER_MS / (24 * HOUR)} days after the week's first still holds week 3`,
  currentGameweek([...earlierWeeks, ...playedWeek3, atBoundary, ...week4]),
  3
);
const gateWithOutlier = [...earlierWeeks, ...playedWeek3, pastBoundary, ...week4];
const weekWithOutlier = currentGameweek(gateWithOutlier);
check('a fixture a week past its gameweek rolls the gate to week 4', weekWithOutlier, 4);
check('week 4 is pickable again', deriveCardState(week4[0], NOW, weekWithOutlier), 'scheduled');
check(
  'the rescheduled week-3 match is closed with its old week',
  deriveCardState(pastBoundary, NOW, weekWithOutlier),
  'gameweek-locked'
);
check(
  'the rescheduled week-3 match cannot be edited',
  canEditPrediction(deriveCardState(pastBoundary, NOW, weekWithOutlier)),
  false
);

const activeWeek3 = [...finishedWeek(3, 6), ...scheduledWeek(3, 3)];
const activeFirstKickoff = Math.min(...activeWeek3.map((item) => Date.parse(item.kickoffAt)));
const activeOutlier: Fixture = {
  ...fixture(3, 'scheduled', 0),
  id: 'gw3-rescheduled-while-active',
  kickoffAt: new Date(activeFirstKickoff + GAMEWEEK_OUTLIER_MS + HOUR).toISOString(),
};
const gateWhileActive = currentGameweek([...earlierWeeks, ...activeWeek3, activeOutlier, ...week4]);
check('week 3 with normal fixtures plus an outlier stays current', gateWhileActive, 3);
check(
  'week 4 stays locked while week 3 is still being played',
  deriveCardState(week4[0], NOW, gateWhileActive),
  'gameweek-locked'
);

scenario('N. A moved week-1 match does not block the live week 2');
const movedWeek1: Fixture = {
  ...fixture(1, 'scheduled', 1),
  id: 'gw1-moved-into-week2',
};
const week2Live = fixture(2, 'live', -0.5);
const week2Next = fixture(2, 'scheduled', 30);
const movedIntoWeek2 = [...finishedWeek(1, 9), movedWeek1, week2Live, week2Next];
check('current gameweek follows the latest open week', currentGameweek(movedIntoWeek2), 2);
check('week 2 stays pickable', deriveCardState(week2Next, NOW, 2), 'scheduled');
check(
  'the moved week-1 match is closed with its old week',
  deriveCardState(movedWeek1, NOW, 2),
  'gameweek-locked'
);
check(
  'the moved week-1 match cannot be edited',
  canEditPrediction(deriveCardState(movedWeek1, NOW, 2)),
  false
);

async function checkLiveData(admin: SupabaseClient<Database>): Promise<void> {
  scenario('LIVE. The real fixtures table');

  const { data, error } = await admin.from('fixtures').select('id, gameweek, kickoff_at, status');
  if (error) {
    throw new Error(`Could not read fixtures: ${error.message}`);
  }

  const rows = (data ?? []).map<Fixture>((row) => ({
    id: row.id,
    gameweek: row.gameweek,
    homeTeam: 'Home FC',
    awayTeam: 'Away FC',
    kickoffAt: row.kickoff_at,
    status: row.status as MatchStatus,
    prediction: null,
    actualScore: null,
    points: null,
  }));

  const current = currentGameweek(rows);
  const weeks = [...new Set(rows.map((row) => row.gameweek))].sort((a, b) => a - b);
  const latest = weeks[weeks.length - 1];

  console.log(`  (current gameweek ${current}, latest ${latest}, ${rows.length} fixtures)`);

  const { data: dbCurrent, error: dbCurrentError } = await admin.rpc('current_gameweek');
  if (dbCurrentError && /could not find the function/i.test(dbCurrentError.message)) {
    console.log('    (database current_gameweek() missing - apply the gameweek migrations)');
  } else {
    check(
      'database current gameweek matches the app rule',
      dbCurrentError ? dbCurrentError.message : dbCurrent,
      current
    );
  }

  check('exactly one current gameweek is open', Number.isInteger(current), true);
  check(
    'no fixture in the current gameweek is gameweek-locked',
    rows
      .filter((row) => row.gameweek === current)
      .every((row) => deriveCardState(row, NOW, current) !== 'gameweek-locked'),
    true
  );
  check(
    'every fixture after the current gameweek is gameweek-locked (unless already live/finished)',
    rows
      .filter((row) => row.gameweek > current)
      .every((row) => {
        const state = deriveCardState(row, NOW, current);
        return state === 'gameweek-locked' || state === 'live' || state === 'finished';
      }),
    true
  );
  check(
    'every fixture before the current gameweek is closed to editing',
    rows
      .filter((row) => row.gameweek < current)
      .every((row) => !canEditPrediction(deriveCardState(row, NOW, current))),
    true
  );

  for (const week of weeks.slice(
    Math.max(0, weeks.indexOf(current) - 1),
    weeks.indexOf(current) + 3
  )) {
    const inWeek = rows.filter((row) => row.gameweek === week);
    const counts = new Map<string, number>();
    for (const row of inWeek) {
      const state = deriveCardState(row, NOW, current);
      counts.set(state, (counts.get(state) ?? 0) + 1);
    }
    const label = week === current ? 'current' : week < current ? 'past' : 'locked';
    console.log(
      `    GW${String(week).padStart(2)} (${label}): ` +
        [...counts.entries()].map(([state, n]) => `${n} ${state}`).join(', ')
    );
  }
}

async function main(): Promise<void> {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (url && serviceKey) {
    const admin = createClient<Database>(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    await checkLiveData(admin);
  } else {
    console.log('\nLIVE. skipped (no SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY in .env)');
  }

  console.log(`\n${failed === 0 ? '\u2714' : '\u2716'} ${passed} passed, ${failed} failed`);
  if (failed > 0) {
    process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\n\u2716 ${message}\n`);
  process.exitCode = 1;
});
