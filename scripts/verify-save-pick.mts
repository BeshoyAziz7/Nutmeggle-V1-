import { createClient } from '@supabase/supabase-js';

const loadEnvFile = (process as { loadEnvFile?: (path?: string) => void }).loadEnvFile;
if (loadEnvFile) {
  for (const file of ['.env', '.env.local']) {
    try {
      loadEnvFile(file);
    } catch {}
  }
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
  const email = `save.${stamp}@example.com`;
  const password = `Test-${stamp}-${Math.random().toString(36).slice(2)}`;

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { username: `save_${stamp}` },
  });
  if (createError) {
    throw new Error(`Could not create a test user: ${createError.message}`);
  }
  const userId = created.user?.id;
  if (!userId) {
    throw new Error('createUser returned no user id.');
  }

  const failures: string[] = [];
  const nowIso = new Date().toISOString();

  try {
    const userClient = createClient(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error: signInError } = await userClient.auth.signInWithPassword({ email, password });
    if (signInError) {
      throw new Error(`Could not sign in the test user: ${signInError.message}`);
    }

    const { data: currentGw, error: currentGwError } = await admin.rpc('current_gameweek');
    if (currentGwError) {
      throw new Error(
        `current_gameweek() failed: ${currentGwError.message}. ` +
          'Apply the gameweek migrations first.'
      );
    }
    if (typeof currentGw !== 'number') {
      throw new Error('current_gameweek() returned no gameweek.');
    }

    const save = (homePred: number, awayPred: number, fixtureId: string) =>
      userClient.rpc('save_prediction', {
        p_fixture: fixtureId,
        p_home_pred: homePred,
        p_away_pred: awayPred,
      });

    const { data: pickable, error: pickableError } = await admin
      .from('fixtures')
      .select('id')
      .eq('status', 'scheduled')
      .eq('gameweek', currentGw)
      .gt('kickoff_at', nowIso)
      .order('kickoff_at')
      .limit(1);
    if (pickableError) {
      throw new Error(`Could not read fixtures: ${pickableError.message}`);
    }

    const pickableFixture = pickable?.[0];
    if (!pickableFixture) {
      console.log(
        `SKIP  concurrent saves        -> no scheduled fixture in current gameweek ${currentGw}`
      );
    } else {
      const [first, second] = await Promise.all([
        save(1, 0, pickableFixture.id),
        save(2, 1, pickableFixture.id),
      ]);
      const errors = [first.error, second.error].filter((error) => error !== null);

      if (errors.some((error) => /could not find the function/i.test(error.message))) {
        throw new Error(
          'save_prediction() is missing. Apply ' +
            'supabase/migrations/20261130000002_atomic_save_prediction.sql.'
        );
      }

      const noErrors = errors.length === 0;
      if (!noErrors) failures.push('concurrent saves returned an error');
      console.log(
        `${noErrors ? 'PASS' : 'FAIL'}  concurrent saves        -> ` +
          (noErrors ? 'both calls succeeded' : errors.map((error) => error.message).join('; '))
      );

      const { data: rows, error: readError } = await admin
        .from('predictions')
        .select('home_pred, away_pred')
        .eq('user_id', userId)
        .eq('fixture_id', pickableFixture.id);
      if (readError) {
        throw new Error(`Could not read the saved pick: ${readError.message}`);
      }
      const saved = rows?.[0];
      const oneRow = (rows ?? []).length === 1;
      const validScore =
        saved !== undefined &&
        ((saved.home_pred === 1 && saved.away_pred === 0) ||
          (saved.home_pred === 2 && saved.away_pred === 1));
      const pass = oneRow && validScore;
      if (!pass) failures.push('final pick was not one of the concurrent saves');
      console.log(
        `${pass ? 'PASS' : 'FAIL'}  one row wins           -> ` +
          `${(rows ?? []).length} row(s), score ${saved ? `${saved.home_pred}-${saved.away_pred}` : 'missing'}`
      );
    }

    const { data: otherWeek, error: otherWeekError } = await admin
      .from('fixtures')
      .select('id, gameweek')
      .eq('status', 'scheduled')
      .neq('gameweek', currentGw)
      .gt('kickoff_at', nowIso)
      .order('kickoff_at')
      .limit(1);
    if (otherWeekError) {
      throw new Error(`Could not read fixtures: ${otherWeekError.message}`);
    }

    const otherWeekFixture = otherWeek?.[0];
    if (!otherWeekFixture) {
      console.log('SKIP  wrong gameweek        -> no future fixture outside the current gameweek');
    } else {
      const { error } = await save(1, 0, otherWeekFixture.id);
      const pass = !!error && /current gameweek/i.test(error.message);
      if (!pass) failures.push('wrong gameweek was not rejected');
      console.log(
        `${pass ? 'PASS' : 'FAIL'}  wrong gameweek        -> ` +
          (error?.message ?? 'accepted the pick')
      );
    }

    const { data: past, error: pastError } = await admin
      .from('fixtures')
      .select('id')
      .lte('kickoff_at', nowIso)
      .order('kickoff_at', { ascending: false })
      .limit(1);
    if (pastError) {
      throw new Error(`Could not read fixtures: ${pastError.message}`);
    }

    const pastFixture = past?.[0];
    if (!pastFixture) {
      console.log('SKIP  already kicked off   -> no past fixture');
    } else {
      const { error } = await save(1, 0, pastFixture.id);
      const pass = !!error && /kicked off/i.test(error.message);
      if (!pass) failures.push('past kickoff was not rejected');
      console.log(
        `${pass ? 'PASS' : 'FAIL'}  already kicked off   -> ` +
          (error?.message ?? 'accepted the pick')
      );
    }

    if (failures.length > 0) {
      throw new Error(`${failures.join(', ')} failed.`);
    }

    console.log('\n\u2714 Atomic pick saves work, and the kickoff/week gate is enforced.');
  } finally {
    await admin.auth.admin.deleteUser(userId);
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\n\u2716 ${message}\n`);
  process.exitCode = 1;
});
