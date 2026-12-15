import { createClient, type SupabaseClient } from '@supabase/supabase-js';

import type { Database } from '../src/types/database.ts';

const loadEnvFile = (process as { loadEnvFile?: (path?: string) => void }).loadEnvFile;
if (loadEnvFile) {
  try {
    loadEnvFile('.env');
  } catch {}
}

const MAX_SCORE = 9;

const DEMO_DOMAIN = 'example.com';

type DemoPick = {
  week: number;
  slot: number;
  wanted: 0 | 1 | 2;
};

type DemoUser = {
  username: string;
  picks: DemoPick[];
};

const DEMO_USERS: DemoUser[] = [
  {
    username: 'pitch_pirate',
    picks: [
      { week: 0, slot: 0, wanted: 2 },
      { week: 0, slot: 1, wanted: 2 },
      { week: 0, slot: 2, wanted: 2 },
      { week: 1, slot: 0, wanted: 1 },
      { week: 1, slot: 1, wanted: 1 },
      { week: 2, slot: 0, wanted: 1 },
    ],
  },
  {
    username: 'xg_ninja',
    picks: [
      { week: 0, slot: 0, wanted: 1 },
      { week: 0, slot: 1, wanted: 1 },
      { week: 0, slot: 2, wanted: 1 },
      { week: 0, slot: 3, wanted: 2 },
      { week: 1, slot: 0, wanted: 1 },
      { week: 1, slot: 1, wanted: 1 },
      { week: 2, slot: 0, wanted: 1 },
      { week: 2, slot: 1, wanted: 1 },
    ],
  },
  {
    username: 'offside_ollie',
    picks: [
      { week: 0, slot: 0, wanted: 2 },
      { week: 0, slot: 1, wanted: 2 },
      { week: 1, slot: 0, wanted: 1 },
      { week: 1, slot: 1, wanted: 1 },
    ],
  },
  {
    username: 'midfield_maestro',
    picks: [
      { week: 0, slot: 0, wanted: 1 },
      { week: 0, slot: 1, wanted: 1 },
      { week: 0, slot: 2, wanted: 1 },
      { week: 0, slot: 3, wanted: 1 },
    ],
  },
  {
    username: 'tiki_taka_tom',
    picks: [
      { week: 0, slot: 0, wanted: 2 },
      { week: 0, slot: 1, wanted: 2 },
      { week: 0, slot: 2, wanted: 2 },
      { week: 0, slot: 3, wanted: 2 },
      { week: 1, slot: 0, wanted: 1 },
      { week: 1, slot: 1, wanted: 1 },
      { week: 2, slot: 0, wanted: 1 },
      { week: 2, slot: 1, wanted: 1 },
    ],
  },
  {
    username: 'park_the_bus',
    picks: [
      { week: 0, slot: 0, wanted: 2 },
      { week: 0, slot: 1, wanted: 2 },
      { week: 0, slot: 2, wanted: 1 },
      { week: 0, slot: 3, wanted: 1 },
      { week: 1, slot: 0, wanted: 1 },
      { week: 1, slot: 1, wanted: 1 },
      { week: 2, slot: 0, wanted: 1 },
    ],
  },
  {
    username: 'counter_attack_kai',
    picks: [
      { week: 0, slot: 0, wanted: 2 },
      { week: 0, slot: 1, wanted: 1 },
      { week: 0, slot: 2, wanted: 1 },
      { week: 1, slot: 0, wanted: 1 },
      { week: 1, slot: 1, wanted: 1 },
      { week: 2, slot: 0, wanted: 1 },
    ],
  },
  {
    username: 'var_villain',
    picks: [
      { week: 0, slot: 0, wanted: 1 },
      { week: 0, slot: 1, wanted: 1 },
      { week: 0, slot: 2, wanted: 1 },
      { week: 1, slot: 0, wanted: 1 },
      { week: 2, slot: 0, wanted: 1 },
    ],
  },
  {
    username: 'route_one_rita',
    picks: [{ week: 0, slot: 0, wanted: 2 }],
  },
  {
    username: 'own_goal_oscar',
    picks: [
      { week: 0, slot: 0, wanted: 0 },
      { week: 0, slot: 1, wanted: 0 },
      { week: 2, slot: 0, wanted: 0 },
    ],
  },
];

const WEEKS_NEEDED = 3;

type Score = { home: number; away: number };

type FinishedFixture = {
  id: string;
  gameweek: number;
  home_team: string;
  away_team: string;
  home_score: number;
  away_score: number;
};

type LeaderboardRow = {
  username: string;
  total_points: number;
  exact_scores: number;
  rank: number;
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

function emailFor(username: string): string {
  return `demo.${username}@${DEMO_DOMAIN}`;
}

async function listUsersByEmail(admin: SupabaseClient<Database>): Promise<Map<string, string>> {
  const byEmail = new Map<string, string>();

  for (let page = 1; ; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) {
      throw new Error(`Could not list users: ${error.message}`);
    }

    for (const user of data.users) {
      if (user.email) {
        byEmail.set(user.email.toLowerCase(), user.id);
      }
    }
    if (data.users.length < 200) {
      break;
    }
  }

  return byEmail;
}

async function loadFinishedFixtures(admin: SupabaseClient<Database>): Promise<FinishedFixture[][]> {
  const { data, error } = await admin
    .from('fixtures')
    .select('id, gameweek, home_team, away_team, home_score, away_score')
    .eq('status', 'finished')
    .not('home_score', 'is', null)
    .not('away_score', 'is', null)
    .order('gameweek', { ascending: false })
    .order('kickoff_at', { ascending: true });
  if (error) {
    throw new Error(`Could not read fixtures: ${error.message}`);
  }

  const byGameweek = new Map<number, FinishedFixture[]>();
  for (const row of data ?? []) {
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

  const weeks = [...byGameweek.keys()]
    .sort((a, b) => b - a)
    .map((gameweek) => byGameweek.get(gameweek)!);

  if (weeks.length < WEEKS_NEEDED) {
    throw new Error(
      `Need ${WEEKS_NEEDED} finished gameweeks with results, found ${weeks.length}. ` +
        'Run npm run import-fixtures first.'
    );
  }

  return weeks;
}

async function remove(admin: SupabaseClient<Database>): Promise<void> {
  const byEmail = await listUsersByEmail(admin);
  let removed = 0;

  for (const demo of DEMO_USERS) {
    const email = emailFor(demo.username);
    const id = byEmail.get(email);
    if (!id) {
      console.log(`absent   ${demo.username} (${email})`);
      continue;
    }

    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) {
      console.log(`FAIL     ${demo.username}  -> ${error.message}`);
    } else {
      removed += 1;
      console.log(`deleted  ${demo.username} (${email})`);
    }
  }

  console.log(`\n\u2714 Removed ${removed} demo account(s) and their picks.`);
}

async function seed(admin: SupabaseClient<Database>): Promise<void> {
  const weeks = await loadFinishedFixtures(admin);
  const byEmail = await listUsersByEmail(admin);

  let created = 0;
  let inserted = 0;

  for (const demo of DEMO_USERS) {
    const email = emailFor(demo.username);
    let userId = byEmail.get(email);

    if (!userId) {
      const { data, error } = await admin.auth.admin.createUser({
        email,
        password: `Demo-${Math.random().toString(36).slice(2)}-${Date.now().toString(36)}`,
        email_confirm: true,
        user_metadata: { username: demo.username },
      });
      if (error) {
        throw new Error(`Could not create ${demo.username}: ${error.message}`);
      }
      if (!data.user?.id) {
        throw new Error(`createUser(${demo.username}) returned no id.`);
      }
      userId = data.user.id;
      created += 1;
    }

    const rows = demo.picks.map((pick) => {
      const fixture = weeks[pick.week]?.[pick.slot];
      if (!fixture) {
        throw new Error(
          `Plan asks ${demo.username} for week ${pick.week} slot ${pick.slot}, which does not exist.`
        );
      }
      const actual = { home: fixture.home_score, away: fixture.away_score };
      const score = scorelinesFor(actual, pick.wanted)[0];
      return {
        user_id: userId,
        fixture_id: fixture.id,
        home_pred: score.home,
        away_pred: score.away,
      };
    });

    const { data: existing, error: existingError } = await admin
      .from('predictions')
      .select('fixture_id')
      .eq('user_id', userId)
      .in(
        'fixture_id',
        rows.map((row) => row.fixture_id)
      );
    if (existingError) {
      throw new Error(`Could not read ${demo.username}'s picks: ${existingError.message}`);
    }
    const have = new Set((existing ?? []).map((row) => row.fixture_id as string));
    const missing = rows.filter((row) => !have.has(row.fixture_id));

    if (missing.length > 0) {
      const { error: insertError } = await admin.from('predictions').insert(missing);
      if (insertError) {
        throw new Error(`Could not insert ${demo.username}'s picks: ${insertError.message}`);
      }
      inserted += missing.length;
    }
  }

  const { error: scoreError } = await admin.rpc('score_fixtures');
  if (scoreError) {
    throw new Error(`Could not run score_fixtures(): ${scoreError.message}`);
  }

  const { data: allPicks, error: readError } = await admin
    .from('predictions')
    .select('user_id, points');
  if (readError) {
    throw new Error(`Could not read the picks back: ${readError.message}`);
  }

  const totals = new Map<string, { points: number; exact: number }>();
  for (const row of (allPicks ?? []) as { user_id: string; points: number | null }[]) {
    const entry = totals.get(row.user_id) ?? { points: 0, exact: 0 };
    entry.points += row.points ?? 0;
    if (row.points === 2) {
      entry.exact += 1;
    }
    totals.set(row.user_id, entry);
  }

  console.log(`${created} account(s) created, ${inserted} pick(s) inserted.\n\nPlanned vs scored:`);

  const { data: profiles, error: profileError } = await admin
    .from('profiles')
    .select('id, username')
    .in(
      'username',
      DEMO_USERS.map((demo) => demo.username)
    );
  if (profileError) {
    throw new Error(`Could not read the demo profiles: ${profileError.message}`);
  }
  const byUsername = new Map(
    (profiles ?? []).map((profile) => [profile.username as string, profile.id as string])
  );

  let mismatch = false;
  for (const demo of DEMO_USERS) {
    const wantPoints = demo.picks.reduce((sum, pick) => sum + pick.wanted, 0);
    const wantExact = demo.picks.filter((pick) => pick.wanted === 2).length;
    const got = totals.get(byUsername.get(demo.username) ?? '') ?? { points: 0, exact: 0 };

    const ok = got.points === wantPoints && got.exact === wantExact;
    if (!ok) {
      mismatch = true;
    }
    console.log(
      `  ${ok ? 'OK  ' : 'BAD '} ${demo.username.padEnd(18)} ` +
        `${got.points} pts / ${got.exact} exact  (planned ${wantPoints} / ${wantExact})`
    );
  }

  const { data: board, error: boardError } = await admin.rpc('leaderboard', {});
  if (boardError) {
    throw new Error(`Could not read the leaderboard: ${boardError.message}`);
  }

  console.log('\nAll-time leaderboard:');
  for (const row of (board ?? []) as LeaderboardRow[]) {
    console.log(
      `  #${String(row.rank).padEnd(3)} ${row.username.padEnd(18)} ` +
        `${String(row.total_points).padStart(2)} pts   ${row.exact_scores} exact`
    );
  }

  if (mismatch) {
    throw new Error('At least one demo player did not land on its planned total.');
  }
}

async function main(): Promise<void> {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error('Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY in .env.');
  }

  const admin = createClient<Database>(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (process.argv.includes('--remove')) {
    await remove(admin);
    return;
  }

  await seed(admin);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\n\u2716 ${message}\n`);
  process.exitCode = 1;
});
