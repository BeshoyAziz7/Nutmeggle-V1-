import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '../src/types/database.ts';

const loadEnvFile = (process as { loadEnvFile?: (path?: string) => void }).loadEnvFile;
if (loadEnvFile) {
  try {
    loadEnvFile('.env');
  } catch {}
}

const MAX_SCORE = 9;

const GAMEWEEKS = 3;

type Score = { home: number; away: number };

type FinishedFixture = {
  id: string;
  gameweek: number;
  home_team: string;
  away_team: string;
  home_score: number;
  away_score: number;
};

function pointsFor(pick: Score, actual: Score): 0 | 1 | 2 {
  if (pick.home === actual.home && pick.away === actual.away) {
    return 2;
  }
  if (Math.sign(pick.home - pick.away) === Math.sign(actual.home - actual.away)) {
    return 1;
  }
  return 0;
}

function scorelinesFor(actual: Score, wanted: 0 | 1 | 2): Score[] {
  const candidates: Score[] = [];
  for (let home = 0; home <= MAX_SCORE; home += 1) {
    for (let away = 0; away <= MAX_SCORE; away += 1) {
      if (pointsFor({ home, away }, actual) === wanted) {
        candidates.push({ home, away });
      }
    }
  }

  const distance = (score: Score) =>
    Math.abs(score.home - actual.home) + Math.abs(score.away - actual.away);

  return candidates.sort(
    (x, y) => distance(x) - distance(y) || x.home + x.away - (y.home + y.away)
  );
}

async function findUserIdByEmail(admin: SupabaseClient<Database>, email: string): Promise<string> {
  const wanted = email.trim().toLowerCase();

  for (let page = 1; ; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) {
      throw new Error(`Could not list users: ${error.message}`);
    }

    const match = data.users.find((user) => (user.email ?? '').toLowerCase() === wanted);
    if (match) {
      return match.id;
    }
    if (data.users.length < 200) {
      break;
    }
  }

  throw new Error(`No account found for ${email}.`);
}

async function main(): Promise<void> {
  const email = process.argv[2] ?? process.env.DEMO_USER_EMAIL;
  if (!email) {
    throw new Error('Pass the account email, e.g. npm run seed-demo-picks -- you@example.com');
  }

  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error('Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY in .env.');
  }

  const admin = createClient<Database>(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const userId = await findUserIdByEmail(admin, email);

  const { data: fixtureData, error: fixtureError } = await admin
    .from('fixtures')
    .select('id, gameweek, home_team, away_team, home_score, away_score')
    .eq('status', 'finished')
    .not('home_score', 'is', null)
    .not('away_score', 'is', null)
    .order('gameweek', { ascending: false })
    .order('kickoff_at', { ascending: true });
  if (fixtureError) {
    throw new Error(`Could not read fixtures: ${fixtureError.message}`);
  }

  const byGameweek = new Map<number, FinishedFixture[]>();
  for (const row of fixtureData ?? []) {
    if (row.home_score === null || row.away_score === null) {
      continue;
    }
    const fixture: FinishedFixture = {
      id: row.id,
      gameweek: row.gameweek,
      home_team: row.home_team,
      away_team: row.away_team,
      home_score: row.home_score,
      away_score: row.away_score,
    };
    const list = byGameweek.get(fixture.gameweek) ?? [];
    list.push(fixture);
    byGameweek.set(fixture.gameweek, list);
  }

  const recent = [...byGameweek.keys()].sort((a, b) => b - a).slice(0, GAMEWEEKS);
  if (recent.length < GAMEWEEKS) {
    throw new Error(
      `Need ${GAMEWEEKS} finished gameweeks with results, found ${recent.length}. ` +
        'Run npm run import-fixtures first.'
    );
  }

  const plan = [
    { wanted: 2 as const, label: 'exact score' },
    { wanted: 1 as const, label: 'correct result' },
    { wanted: 0 as const, label: 'wrong result' },
  ].map((entry, index) => ({ ...entry, fixture: byGameweek.get(recent[index])![0] }));

  const fixtureIds = plan.map((entry) => entry.fixture.id);
  const { data: existing, error: existingError } = await admin
    .from('predictions')
    .select('fixture_id')
    .eq('user_id', userId)
    .in('fixture_id', fixtureIds);
  if (existingError) {
    throw new Error(`Could not read existing picks: ${existingError.message}`);
  }
  const alreadyPicked = new Set((existing ?? []).map((row) => row.fixture_id as string));

  const rows = plan
    .filter((entry) => !alreadyPicked.has(entry.fixture.id))
    .map((entry) => {
      const actual = {
        home: entry.fixture.home_score,
        away: entry.fixture.away_score,
      };
      const pick = scorelinesFor(actual, entry.wanted)[0];
      return {
        user_id: userId,
        fixture_id: entry.fixture.id,
        home_pred: pick.home,
        away_pred: pick.away,
      };
    });

  if (rows.length > 0) {
    const { error: insertError } = await admin.from('predictions').insert(rows);
    if (insertError) {
      throw new Error(`Could not insert demo picks: ${insertError.message}`);
    }
  }

  const { error: scoreError } = await admin.rpc('score_fixtures');
  if (scoreError) {
    throw new Error(`Could not run score_fixtures(): ${scoreError.message}`);
  }

  const { data: picks, error: readError } = await admin
    .from('predictions')
    .select(
      'home_pred, away_pred, points, fixture_id, fixtures(gameweek, home_team, away_team, home_score, away_score, status)'
    )
    .eq('user_id', userId)
    .in('fixture_id', fixtureIds);
  if (readError) {
    throw new Error(`Could not read the picks back: ${readError.message}`);
  }

  const byFixture = new Map((picks ?? []).map((row) => [row.fixture_id, row]));

  console.log(`\nDemo picks for ${email}:`);
  for (const entry of plan) {
    const row = byFixture.get(entry.fixture.id);
    const fx = row?.fixtures;
    const actual = fx ? `${fx.home_score}-${fx.away_score}` : '?';
    const outcome = row
      ? `${row.points} pts  ${row.points === entry.wanted ? 'OK' : 'UNEXPECTED'}`
      : 'no pick';

    console.log(
      `  GW${entry.fixture.gameweek}  ${entry.fixture.home_team} v ${entry.fixture.away_team}\n` +
        `        actual ${actual}, pick ${row ? `${row.home_pred}-${row.away_pred}` : '?'}` +
        `  ->  ${outcome}  (wanted ${entry.label})`
    );
  }

  if (alreadyPicked.size > 0) {
    console.log(`\n  (${alreadyPicked.size} fixture(s) already had a pick and were left alone.)`);
  }

  const { data: board, error: boardError } = await admin.rpc('leaderboard', {});
  console.log(
    `\nAll-time board: ${boardError ? `error: ${boardError.message}` : JSON.stringify(board)}`
  );
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\n\u2716 ${message}\n`);
  process.exitCode = 1;
});
