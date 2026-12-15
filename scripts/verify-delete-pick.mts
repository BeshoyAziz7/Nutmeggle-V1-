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
  const email = `del.${stamp}@example.com`;
  const password = `Test-${stamp}-${Math.random().toString(36).slice(2)}`;

  let userId: string | null = null;
  let runError: unknown = null;

  try {
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { username: `del_${stamp}` },
    });
    if (createError) {
      throw new Error(`Could not create a test user: ${createError.message}`);
    }
    const owner = created.user?.id;
    if (!owner) {
      throw new Error('createUser returned no user id.');
    }
    userId = owner;
    const userClient = createClient(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error: signInError } = await userClient.auth.signInWithPassword({ email, password });
    if (signInError) {
      throw new Error(`Could not sign in the test user: ${signInError.message}`);
    }

    const failures: string[] = [];

    const { data: dbCurrent } = await admin.rpc('current_gameweek');
    const upcoming = admin
      .from('fixtures')
      .select('id')
      .eq('status', 'scheduled')
      .gt('kickoff_at', new Date().toISOString())
      .order('kickoff_at')
      .limit(1);
    const { data: future } =
      typeof dbCurrent === 'number' ? await upcoming.eq('gameweek', dbCurrent) : await upcoming;
    const futureFixture = future?.[0];
    if (!futureFixture) {
      throw new Error('No upcoming fixture found to test against.');
    }

    const { error: insertFutureError } = await userClient
      .from('predictions')
      .insert({ user_id: owner, fixture_id: futureFixture.id, home_pred: 1, away_pred: 0 });
    if (insertFutureError) {
      throw new Error(`Could not insert a pick before kickoff: ${insertFutureError.message}`);
    }

    const { data: deletedFuture, error: deleteFutureError } = await userClient
      .from('predictions')
      .delete()
      .eq('user_id', owner)
      .eq('fixture_id', futureFixture.id)
      .select('id');
    if (deleteFutureError) {
      throw new Error(`Delete before kickoff failed: ${deleteFutureError.message}`);
    }
    const deletedBefore = (deletedFuture ?? []).length;
    const passBefore = deletedBefore === 1;
    if (!passBefore) failures.push('delete before kickoff');
    console.log(
      `${passBefore ? 'PASS' : 'FAIL'}  delete before kickoff  -> removed ${deletedBefore} row(s) (expected 1)`
    );

    const { data: past } = await admin
      .from('fixtures')
      .select('id')
      .eq('status', 'finished')
      .limit(1);
    const pastFixture = past?.[0];
    if (pastFixture) {
      await admin
        .from('predictions')
        .insert({ user_id: owner, fixture_id: pastFixture.id, home_pred: 1, away_pred: 0 });

      const { data: deletedPast, error: deletePastError } = await userClient
        .from('predictions')
        .delete()
        .eq('user_id', owner)
        .eq('fixture_id', pastFixture.id)
        .select('id');
      if (deletePastError) {
        throw new Error(`Delete after kickoff errored: ${deletePastError.message}`);
      }
      const deletedAfter = (deletedPast ?? []).length;
      const passAfter = deletedAfter === 0;
      if (!passAfter) failures.push('delete after kickoff');
      console.log(
        `${passAfter ? 'PASS' : 'FAIL'}  delete after kickoff   -> removed ${deletedAfter} row(s) (expected 0)`
      );
    } else {
      console.log('SKIP  delete after kickoff   -> no finished fixture to test with');
    }

    if (failures.length > 0) {
      throw new Error(
        `${failures.join(', ')} failed.\n` +
          '  Have you run supabase/migrations/20261116000003_delete_predictions.sql?'
      );
    }
  } catch (error) {
    runError = error;
  }

  const cleanupErrors: string[] = [];
  if (userId) {
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) {
      cleanupErrors.push(`Could not delete test user: ${error.message}`);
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

  console.log('\n\u2714 Deleting picks works, and locked picks stay final.');
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\n\u2716 ${message}\n`);
  process.exitCode = 1;
});
