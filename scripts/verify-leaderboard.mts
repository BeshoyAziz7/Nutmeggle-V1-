import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const loadEnvFile = (process as { loadEnvFile?: (path?: string) => void }).loadEnvFile;
if (loadEnvFile) {
  for (const file of ['.env', '.env.local']) {
    try {
      loadEnvFile(file);
    } catch {}
  }
}

type LeaderboardRow = {
  username: string;
  total_points: number;
  exact_scores: number;
  rank: number;
  is_me: boolean | null;
};

const ALLOWED_COLUMNS = ['exact_scores', 'is_me', 'rank', 'total_points', 'username'].sort();

async function main(): Promise<void> {
  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const publishableKey = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !serviceKey || !publishableKey) {
    throw new Error(
      'Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY (.env) or ' +
        'EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY (.env.local).'
    );
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: fixtureRows, error: fixturesError } = await admin
    .from('fixtures')
    .select('id, gameweek, status')
    .eq('status', 'finished')
    .order('gameweek');
  if (fixturesError) {
    throw new Error(`Could not read fixtures: ${fixturesError.message}`);
  }

  const byGameweek = new Map<number, string[]>();
  for (const row of (fixtureRows ?? []) as { id: string; gameweek: number }[]) {
    const list = byGameweek.get(row.gameweek) ?? [];
    list.push(row.id);
    byGameweek.set(row.gameweek, list);
  }

  const busyWeek = [...byGameweek.entries()].find(([, ids]) => ids.length >= 9);
  const otherWeek = [...byGameweek.entries()].find(
    ([week, ids]) => week !== busyWeek?.[0] && ids.length >= 1
  );
  if (!busyWeek || !otherWeek) {
    throw new Error(
      'Need one finished gameweek with 9+ fixtures and another with 1+. ' +
        'Import results first (npm run import-fixtures).'
    );
  }
  const [busyGameweek, busyIds] = busyWeek;
  const otherGameweek = otherWeek[0];
  const otherFixture = otherWeek[1][0];

  const stamp = Date.now().toString(36);
  const password = `Test-${stamp}-${Math.random().toString(36).slice(2)}`;

  const userIds: string[] = [];

  async function makeUser(tag: string): Promise<{ id: string; email: string; username: string }> {
    const email = `lb.${tag}.${stamp}@example.com`;
    const username = `lb_${tag}_${stamp}`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { username },
    });
    if (error) {
      throw new Error(`Could not create test user ${tag}: ${error.message}`);
    }
    const id = data.user?.id;
    if (!id) {
      throw new Error(`createUser(${tag}) returned no user id.`);
    }
    userIds.push(id);
    return { id, email, username };
  }

  let runError: unknown = null;

  try {
    const a = await makeUser('a');
    const b = await makeUser('b');
    const c = await makeUser('c');
    const d = await makeUser('d');

    const seed = [
      ...busyIds.slice(0, 3).map((fixture_id, i) => ({
        user_id: a.id,
        fixture_id,
        home_pred: 1,
        away_pred: 0,
        points: [2, 2, 0][i],
      })),
      ...busyIds.slice(3, 6).map((fixture_id, i) => ({
        user_id: b.id,
        fixture_id,
        home_pred: 1,
        away_pred: 0,
        points: [2, 1, 1][i],
      })),
      ...busyIds.slice(6, 9).map((fixture_id, i) => ({
        user_id: d.id,
        fixture_id,
        home_pred: 1,
        away_pred: 0,
        points: [2, 1, 1][i],
      })),
      {
        user_id: c.id,
        fixture_id: otherFixture,
        home_pred: 2,
        away_pred: 2,
        points: 2,
      },
    ];

    const { error: seedError } = await admin.from('predictions').insert(seed);
    if (seedError) {
      throw new Error(`Could not seed predictions: ${seedError.message}`);
    }

    const userClient: SupabaseClient = createClient(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error: signInError } = await userClient.auth.signInWithPassword({
      email: a.email,
      password,
    });
    if (signInError) {
      throw new Error(`Could not sign in the test user: ${signInError.message}`);
    }

    const failures: string[] = [];
    const check = (label: string, pass: boolean, detail = ''): void => {
      if (!pass) {
        failures.push(label);
      }
      console.log(`${pass ? 'PASS' : 'FAIL'}  ${label}${detail ? `  -> ${detail}` : ''}`);
    };

    const { data: allTime, error: allTimeError } = await userClient.rpc('leaderboard', {
      p_gameweek: null,
    });
    if (allTimeError) {
      throw new Error(
        `leaderboard(null) failed: ${allTimeError.message}\n` +
          '  Have you run supabase/migrations/20261117000000_leaderboard.sql?'
      );
    }

    const rows = (allTime ?? []) as LeaderboardRow[];
    const rowFor = (username: string) => rows.find((row) => row.username === username);
    const rowA = rowFor(a.username);
    const rowB = rowFor(b.username);
    const rowC = rowFor(c.username);
    const rowD = rowFor(d.username);

    check('all four users appear on the all-time board', Boolean(rowA && rowB && rowC && rowD));
    check('caller sees other users', (rows.length ?? 0) >= 4, `${rows.length} row(s)`);

    if (rowA && rowB && rowC && rowD) {
      check(
        'A totals 4 points / 2 exact',
        rowA.total_points === 4 && rowA.exact_scores === 2,
        `${rowA.total_points} pts, ${rowA.exact_scores} exact`
      );
      check(
        'B totals 4 points / 1 exact',
        rowB.total_points === 4 && rowB.exact_scores === 1,
        `${rowB.total_points} pts, ${rowB.exact_scores} exact`
      );
      check(
        'more exact scores ranks higher',
        rowA.rank < rowB.rank,
        `A rank ${rowA.rank}, B rank ${rowB.rank}`
      );
      check(
        'equal points and exact share a rank',
        rowB.rank === rowD.rank,
        `B rank ${rowB.rank}, D rank ${rowD.rank}`
      );
      check(
        'is_me is true only for the caller',
        rowA.is_me === true && rowB.is_me === false,
        `A is_me ${rowA.is_me}, B is_me ${rowB.is_me}`
      );
      check(
        'C appears with its own gameweek points',
        rowC.total_points === 2,
        `${rowC.total_points} pts`
      );
    }

    const first = rows[0];
    const keys = first ? Object.keys(first).sort() : [];
    check(
      'rows carry aggregates only',
      keys.length > 0 && keys.every((key, i) => key === ALLOWED_COLUMNS[i]),
      keys.join(', ')
    );

    const { data: weekly, error: weeklyError } = await userClient.rpc('leaderboard', {
      p_gameweek: busyGameweek,
    });
    if (weeklyError) {
      throw new Error(`leaderboard(${busyGameweek}) failed: ${weeklyError.message}`);
    }
    const weeklyRows = (weekly ?? []) as LeaderboardRow[];
    const weeklyNames = weeklyRows.map((row) => row.username);
    check(
      `gameweek ${busyGameweek} board excludes the other gameweek's picks`,
      !weeklyNames.includes(c.username) && weeklyNames.includes(a.username),
      `${weeklyRows.length} row(s)`
    );

    const anonClient = createClient(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error: anonError } = await anonClient.rpc('leaderboard', { p_gameweek: null });
    check('anonymous callers are refused', Boolean(anonError), anonError?.message ?? 'no error');

    if (failures.length > 0) {
      throw new Error(`${failures.join(', ')} failed.`);
    }
  } catch (error) {
    runError = error;
  }

  const cleanupErrors: string[] = [];
  for (const id of userIds) {
    const { error } = await admin.auth.admin.deleteUser(id);
    if (error) {
      cleanupErrors.push(`Could not delete test user ${id}: ${error.message}`);
    }
  }

  if (runError !== null) {
    const message = runError instanceof Error ? runError.message : String(runError);
    throw new Error(
      cleanupErrors.length > 0
        ? `${message}\nCleanup also failed:\n${cleanupErrors.join('\n')}`
        : message
    );
  }
  if (cleanupErrors.length > 0) {
    throw new Error(`Cleanup left rows behind:\n  - ${cleanupErrors.join('\n  - ')}`);
  }

  console.log('\n\u2714 Leaderboard works: aggregates only, exact scores break ties.');
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\n\u2716 ${message}\n`);
  process.exitCode = 1;
});
