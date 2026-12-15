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

  const users: { id: string; email: string; username: string }[] = [];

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
    const user = { id: data.user.id, email, username };
    users.push(user);
    return user;
  };

  try {
    const userA = await createUser('profile.a', `pa_${stamp}`);
    const userB = await createUser('profile.b', `pb_${stamp}`);

    const userClient = createClient(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error: signInError } = await userClient.auth.signInWithPassword({
      email: userA.email,
      password,
    });
    if (signInError) {
      throw new Error(`Could not sign in the test user: ${signInError.message}`);
    }

    const failures: string[] = [];
    const report = (ok: boolean, label: string, detail: string) => {
      if (!ok) failures.push(label);
      console.log(`${ok ? 'PASS' : 'FAIL'}  ${label.padEnd(22)} -> ${detail}`);
    };

    const renamed = `pa_${stamp}x`.slice(0, 20);
    const { data: renameData, error: renameError } = await userClient
      .from('profiles')
      .update({ username: renamed })
      .eq('id', userA.id)
      .select('username')
      .maybeSingle();
    const renameOk = !renameError && renameData?.username === renamed;
    report(
      renameOk,
      'rename own profile',
      renameError?.message ?? `username is now ${renameData?.username ?? 'missing'}`
    );

    const { data: before, error: beforeError } = await admin
      .from('profiles')
      .select('created_at')
      .eq('id', userA.id)
      .single();
    if (beforeError) {
      throw new Error(`Could not read the test profile: ${beforeError.message}`);
    }

    const forged = '2000-01-01T00:00:00.000Z';
    const { error: createdAtError } = await userClient
      .from('profiles')
      .update({ created_at: forged })
      .eq('id', userA.id)
      .select('id');
    const createdAtBlocked = !!createdAtError && createdAtError.code === '42501';
    report(
      createdAtBlocked,
      'created_at read-only',
      createdAtError ? `rejected (${createdAtError.code ?? 'no code'})` : 'update was accepted'
    );

    const { data: after } = await admin
      .from('profiles')
      .select('created_at')
      .eq('id', userA.id)
      .single();
    const unchanged = after?.created_at === before.created_at;
    report(
      unchanged,
      'created_at unchanged',
      unchanged ? 'timestamp intact' : `changed to ${after?.created_at ?? 'missing'}`
    );

    const { data: hijackData, error: hijackError } = await userClient
      .from('profiles')
      .update({ username: `pb_${stamp}x`.slice(0, 20) })
      .eq('id', userB.id)
      .select('username')
      .maybeSingle();
    const { data: bRow, error: bError } = await admin
      .from('profiles')
      .select('username')
      .eq('id', userB.id)
      .single();
    if (bError) {
      throw new Error(`Could not read the second profile: ${bError.message}`);
    }
    const hijackBlocked = !hijackError && hijackData === null && bRow.username === userB.username;
    report(
      hijackBlocked,
      'other profile locked',
      hijackError?.message ??
        (bRow.username === userB.username ? 'row untouched' : `row renamed to ${bRow.username}`)
    );

    if (failures.length > 0) {
      throw new Error(
        `${failures.join(', ')} failed. Apply ` +
          'supabase/migrations/20261130000003_profiles_update_grant.sql.'
      );
    }

    console.log(
      '\n\u2714 Profile updates are limited to username, and RLS still scopes them to the owner.'
    );
  } finally {
    for (const user of users) {
      await admin.auth.admin.deleteUser(user.id);
    }
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\n\u2716 ${message}\n`);
  process.exitCode = 1;
});
