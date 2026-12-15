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

  const stamp = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}`;
  const password = `Test-${stamp}-${Math.random().toString(36).slice(2)}`;
  const users: { id: string; email: string }[] = [];

  const createUser = async (prefix: string, username: string) => {
    const email = `${prefix}.${stamp}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { username },
    });
    if (error) {
      throw new Error(`Could not create the ${prefix} test user: ${error.message}`);
    }
    if (!data.user?.id) {
      throw new Error(`createUser returned no id for ${prefix}.`);
    }
    users.push({ id: data.user.id, email });
    return { id: data.user.id, email };
  };

  const signIn = async (email: string) => {
    const client = createClient(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) {
      throw new Error(`Could not sign in ${email}: ${error.message}`);
    }
    return client;
  };

  try {
    const owner = await createUser('delete.owner', `do_${stamp}`);
    const member = await createUser('delete.member', `dm_${stamp}`);

    const ownerClient = await signIn(owner.email);
    const memberClient = await signIn(member.email);

    const { data: shared, error: sharedError } = await ownerClient.rpc('create_league', {
      p_name: `Shared ${stamp}`,
    });
    if (sharedError || !shared?.[0]) {
      throw new Error(`Could not create the shared league: ${sharedError?.message}`);
    }
    const sharedLeague = shared[0];

    const { error: joinError } = await memberClient.rpc('join_league', {
      p_code: sharedLeague.join_code,
    });
    if (joinError) {
      throw new Error(`Could not join the shared league: ${joinError.message}`);
    }

    const { data: solo, error: soloError } = await ownerClient.rpc('create_league', {
      p_name: `Solo ${stamp}`,
    });
    if (soloError || !solo?.[0]) {
      throw new Error(`Could not create the solo league: ${soloError?.message}`);
    }
    const soloLeague = solo[0];

    const { error: deleteError } = await ownerClient.rpc('delete_own_account');
    if (deleteError) {
      throw new Error(`delete_own_account failed: ${deleteError.message}`);
    }

    const failures: string[] = [];
    const report = (ok: boolean, label: string, detail: string) => {
      if (!ok) failures.push(label);
      console.log(`${ok ? 'PASS' : 'FAIL'}  ${label.padEnd(24)} -> ${detail}`);
    };

    const { error: authLookupError } = await admin.auth.admin.getUserById(owner.id);
    report(!!authLookupError, 'auth user deleted', authLookupError ? 'not found' : 'still exists');

    const { data: profile, error: profileError } = await admin
      .from('profiles')
      .select('id')
      .eq('id', owner.id)
      .maybeSingle();
    report(
      !profileError && profile === null,
      'profile cascaded',
      profile ? 'still exists' : 'gone'
    );

    const { data: sharedAfter, error: sharedAfterError } = await admin
      .from('leagues')
      .select('owner_id')
      .eq('id', sharedLeague.id)
      .maybeSingle();
    const handedOn = !sharedAfterError && sharedAfter?.owner_id === member.id;
    report(
      handedOn,
      'owned league handed on',
      sharedAfterError?.message ?? `owner is ${sharedAfter?.owner_id ?? 'missing'}`
    );

    const { data: soloAfter, error: soloAfterError } = await admin
      .from('leagues')
      .select('id')
      .eq('id', soloLeague.id)
      .maybeSingle();
    report(
      !soloAfterError && soloAfter === null,
      'solo league deleted',
      soloAfter ? 'still exists' : 'gone'
    );

    const { data: memberLeagues, error: memberError } = await memberClient.rpc('my_leagues');
    const seesLeague =
      !memberError &&
      Array.isArray(memberLeagues) &&
      memberLeagues.some((row: { id?: string }) => row.id === sharedLeague.id);
    report(seesLeague, 'member still reads it', memberError?.message ?? 'league is visible');

    if (failures.length > 0) {
      throw new Error(
        `${failures.join(', ')} failed. Apply ` +
          'supabase/migrations/20261213000000_delete_account.sql.'
      );
    }

    console.log(
      '\n\u2714 Account deletion removes the account and its data, and keeps a shared league alive.'
    );
  } finally {
    for (const user of users) {
      await admin.auth.admin.deleteUser(user.id).catch(() => undefined);
    }
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\n\u2716 ${message}\n`);
  process.exitCode = 1;
});
