import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const loadEnvFile = (process as { loadEnvFile?: (path?: string) => void }).loadEnvFile;
if (loadEnvFile) {
  for (const file of ['.env', '.env.local']) {
    try {
      loadEnvFile(file);
    } catch {}
  }
}

type SplitRow = {
  home_picks: number;
  draw_picks: number;
  away_picks: number;
  total_picks: number;
};

const ALLOWED_COLUMNS = ['away_picks', 'draw_picks', 'home_picks', 'total_picks'];

function bucketOf(home: number, away: number): 'home' | 'draw' | 'away' {
  if (home > away) {
    return 'home';
  }
  return home < away ? 'away' : 'draw';
}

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

  const stamp = Date.now().toString(36);
  const password = `Test-${stamp}-${Math.random().toString(36).slice(2)}`;
  const externalId = `verify-split-${stamp}`;

  const userIds: string[] = [];
  let fixtureId: string | null = null;
  let openFixtureId: string | null = null;
  let runError: unknown = null;

  try {
    const { data: latestWeek, error: weekError } = await admin
      .from('fixtures')
      .select('gameweek')
      .order('gameweek', { ascending: false })
      .limit(1);
    if (weekError) {
      throw new Error(`Could not read the gameweek range: ${weekError.message}`);
    }
    const gameweek = (latestWeek?.[0] as { gameweek: number } | undefined)?.gameweek ?? 1;
    const kickoff = new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString();

    const { data: fixture, error: fixtureError } = await admin
      .from('fixtures')
      .insert({
        external_id: externalId,
        gameweek,
        home_team: 'Verify Home FC',
        away_team: 'Verify Away FC',
        home_short: 'Verify Home',
        away_short: 'Verify Away',
        kickoff_at: kickoff,
        status: 'postponed',
      })
      .select('id')
      .single();

    if (fixtureError) {
      throw new Error(`Could not create the throwaway fixture: ${fixtureError.message}`);
    }
    fixtureId = (fixture as { id: string }).id;

    async function makeUser(tag: string): Promise<{ id: string; email: string }> {
      const email = `split.${tag}.${stamp}@example.com`;
      const { data, error } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
        user_metadata: { username: `split_${tag}_${stamp}` },
      });
      if (error) {
        throw new Error(`Could not create test user ${tag}: ${error.message}`);
      }
      const id = data.user?.id;
      if (!id) {
        throw new Error(`createUser(${tag}) returned no user id.`);
      }
      userIds.push(id);
      return { id, email };
    }

    const userClient: SupabaseClient = createClient(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });

    const a = await makeUser('a');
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

    const { data: emptyRows, error: emptyError } = await userClient.rpc('fixture_pick_split', {
      p_fixture: fixtureId,
    });
    if (emptyError) {
      throw new Error(
        `fixture_pick_split failed: ${emptyError.message}\n` +
          '  Have you run supabase/migrations/20261212000000_fixture_pick_split.sql?'
      );
    }

    const empty = ((emptyRows ?? []) as SplitRow[])[0];
    check(
      'an unpicked fixture returns one row of zeros',
      Boolean(empty) &&
        empty.home_picks === 0 &&
        empty.draw_picks === 0 &&
        empty.away_picks === 0 &&
        empty.total_picks === 0,
      empty ? `${empty.home_picks}/${empty.draw_picks}/${empty.away_picks}` : 'no row'
    );

    const emptyKeys = empty ? Object.keys(empty).sort() : [];
    check(
      'rows carry counts only',
      emptyKeys.length === ALLOWED_COLUMNS.length &&
        emptyKeys.every((key, index) => key === ALLOWED_COLUMNS[index]),
      emptyKeys.join(', ')
    );

    const { error: firstPickError } = await admin
      .from('predictions')
      .insert({ user_id: a.id, fixture_id: fixtureId, home_pred: 2, away_pred: 0 });
    if (firstPickError) {
      throw new Error(`Could not seed the first prediction: ${firstPickError.message}`);
    }

    const { data: floorRows, error: floorError } = await userClient.rpc('fixture_pick_split', {
      p_fixture: fixtureId,
    });
    if (floorError) {
      throw new Error(`fixture_pick_split failed below the floor: ${floorError.message}`);
    }

    const floor = ((floorRows ?? []) as SplitRow[])[0];
    check(
      'below five picks the counts are withheld',
      Boolean(floor) &&
        floor.total_picks === 1 &&
        floor.home_picks === 0 &&
        floor.draw_picks === 0 &&
        floor.away_picks === 0,
      floor
        ? `total ${floor.total_picks}, ${floor.home_picks}/${floor.draw_picks}/${floor.away_picks}`
        : 'no row'
    );

    const b = await makeUser('b');
    const c = await makeUser('c');
    const d = await makeUser('d');
    const e = await makeUser('e');

    const { error: seedError } = await admin.from('predictions').insert([
      { user_id: b.id, fixture_id: fixtureId, home_pred: 1, away_pred: 0 },
      { user_id: c.id, fixture_id: fixtureId, home_pred: 3, away_pred: 1 },
      { user_id: d.id, fixture_id: fixtureId, home_pred: 1, away_pred: 1 },
      { user_id: e.id, fixture_id: fixtureId, home_pred: 0, away_pred: 2 },
    ]);
    if (seedError) {
      throw new Error(`Could not seed predictions: ${seedError.message}`);
    }

    const expected = { home: 3, draw: 1, away: 1, total: 5 };

    const { data: pickedRows, error: pickedError } = await userClient.rpc('fixture_pick_split', {
      p_fixture: fixtureId,
    });
    if (pickedError) {
      throw new Error(`fixture_pick_split failed after seeding: ${pickedError.message}`);
    }

    const picked = ((pickedRows ?? []) as SplitRow[])[0];
    check(
      'the split counts home wins, draws and away wins',
      Boolean(picked) &&
        picked.home_picks === expected.home &&
        picked.draw_picks === expected.draw &&
        picked.away_picks === expected.away &&
        picked.total_picks === expected.total,
      picked
        ? `${picked.home_picks} home / ${picked.draw_picks} draw / ${picked.away_picks} away / ${picked.total_picks} total`
        : 'no row'
    );

    const { data: seededRows, error: seededError } = await admin
      .from('predictions')
      .select('home_pred, away_pred')
      .eq('fixture_id', fixtureId);
    if (seededError) {
      throw new Error(`Could not read back the picks: ${seededError.message}`);
    }

    const recount = { home: 0, draw: 0, away: 0, total: 0 };
    for (const row of (seededRows ?? []) as { home_pred: number; away_pred: number }[]) {
      recount[bucketOf(row.home_pred, row.away_pred)] += 1;
      recount.total += 1;
    }

    check(
      'each pick lands in the bucket its result implies',
      Boolean(picked) &&
        recount.home === picked.home_picks &&
        recount.draw === picked.draw_picks &&
        recount.away === picked.away_picks &&
        recount.total === picked.total_picks,
      `recount ${recount.home}/${recount.draw}/${recount.away}`
    );

    const { data: openFixture, error: openFixtureError } = await admin
      .from('fixtures')
      .insert({
        external_id: `verify-split-open-${stamp}`,
        gameweek: 1,
        home_team: 'Verify Open Home',
        away_team: 'Verify Open Away',
        kickoff_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        status: 'scheduled',
      })
      .select('id')
      .single();

    if (openFixtureError) {
      throw new Error(`Could not create the open fixture: ${openFixtureError.message}`);
    }
    openFixtureId = (openFixture as { id: string }).id;

    const { error: openSeedError } = await admin.from('predictions').insert([
      { user_id: a.id, fixture_id: openFixtureId, home_pred: 2, away_pred: 0 },
      { user_id: b.id, fixture_id: openFixtureId, home_pred: 1, away_pred: 0 },
      { user_id: c.id, fixture_id: openFixtureId, home_pred: 3, away_pred: 1 },
      { user_id: d.id, fixture_id: openFixtureId, home_pred: 1, away_pred: 1 },
      { user_id: e.id, fixture_id: openFixtureId, home_pred: 0, away_pred: 2 },
    ]);
    if (openSeedError) {
      throw new Error(`Could not seed the open fixture: ${openSeedError.message}`);
    }

    const { data: openRows, error: openError } = await userClient.rpc('fixture_pick_split', {
      p_fixture: openFixtureId,
    });
    if (openError) {
      throw new Error(`fixture_pick_split failed on the open fixture: ${openError.message}`);
    }

    const open = ((openRows ?? []) as SplitRow[])[0];
    check(
      'an open fixture hides the split and the total',
      Boolean(open) &&
        open.home_picks === 0 &&
        open.draw_picks === 0 &&
        open.away_picks === 0 &&
        open.total_picks === 0,
      open
        ? `${open.home_picks}/${open.draw_picks}/${open.away_picks} (total ${open.total_picks})`
        : 'no row'
    );

    const anonClient = createClient(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error: anonError } = await anonClient.rpc('fixture_pick_split', {
      p_fixture: fixtureId,
    });
    check('anonymous callers are refused', Boolean(anonError), anonError?.message ?? 'no error');

    if (failures.length > 0) {
      throw new Error(`${failures.join(', ')} failed.`);
    }
  } catch (error) {
    runError = error;
  }

  const cleanupErrors: string[] = [];

  if (fixtureId) {
    const { error } = await admin.from('fixtures').delete().eq('id', fixtureId);
    if (error) {
      cleanupErrors.push(`Could not delete the throwaway fixture: ${error.message}`);
    }
  }

  if (openFixtureId) {
    const { error } = await admin.from('fixtures').delete().eq('id', openFixtureId);
    if (error) {
      cleanupErrors.push(`Could not delete the open throwaway fixture: ${error.message}`);
    }
  }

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

  console.log(
    '\n\u2714 Community split works: counts only, buckets follow the predicted result, small groups keep their secret.'
  );
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\n\u2716 ${message}\n`);
  process.exitCode = 1;
});
