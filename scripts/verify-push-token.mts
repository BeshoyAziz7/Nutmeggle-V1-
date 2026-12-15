import { createClient, type SupabaseClient } from '@supabase/supabase-js';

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

  const supabaseUrl: string = url;
  const adminKey: string = serviceKey;
  const clientKey: string = publishableKey;

  const admin = createClient(supabaseUrl, adminKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const stamp = Date.now().toString(36);
  const password = `Test-${stamp}-${Math.random().toString(36).slice(2)}`;
  const token = `ExponentPushToken[verify-${stamp}]`;

  const userIds: string[] = [];

  async function makeUser(tag: string): Promise<{ id: string; client: SupabaseClient }> {
    const email = `push.${tag}.${stamp}@example.com`;
    const { data, error } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { username: `push_${tag}_${stamp}` },
    });
    if (error) {
      throw new Error(`Could not create test user ${tag}: ${error.message}`);
    }
    const id = data.user?.id;
    if (!id) {
      throw new Error(`createUser(${tag}) returned no user id.`);
    }
    userIds.push(id);

    const client = createClient(supabaseUrl, clientKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error: signInError } = await client.auth.signInWithPassword({
      email,
      password,
    });
    if (signInError) {
      throw new Error(`Could not sign in test user ${tag}: ${signInError.message}`);
    }
    return { id, client };
  }

  async function rows(): Promise<{ user_id: string; platform: string }[]> {
    const { data, error } = await admin
      .from('push_tokens')
      .select('user_id, platform')
      .eq('expo_push_token', token);
    if (error) {
      throw new Error(
        `Could not read push_tokens: ${error.message}\n` +
          '  Have you run supabase/migrations/20261211000000_notifications.sql?'
      );
    }
    return (data ?? []) as { user_id: string; platform: string }[];
  }

  let runError: unknown = null;

  try {
    const failures: string[] = [];
    const check = (label: string, pass: boolean, detail = ''): void => {
      if (!pass) {
        failures.push(label);
      }
      console.log(`${pass ? 'PASS' : 'FAIL'}  ${label}${detail ? `  -> ${detail}` : ''}`);
    };

    const a = await makeUser('a');
    const b = await makeUser('b');

    const anon = createClient(supabaseUrl, clientKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error: anonError } = await anon.rpc('register_push_token', {
      p_token: token,
      p_platform: 'android',
    });
    check('anonymous callers are refused', Boolean(anonError), anonError?.message ?? 'no error');
    check('the refused call stored nothing', (await rows()).length === 0);

    const { error: registerError } = await a.client.rpc('register_push_token', {
      p_token: token,
      p_platform: 'android',
    });
    if (registerError) {
      throw new Error(`register_push_token failed: ${registerError.message}`);
    }

    let stored = await rows();
    check(
      'a signed-in user can register a token',
      stored.length === 1 && stored[0].user_id === a.id && stored[0].platform === 'android',
      `${stored.length} row(s)`
    );

    const { error: againError } = await a.client.rpc('register_push_token', {
      p_token: token,
      p_platform: 'android',
    });
    stored = await rows();
    check(
      'a second call keeps one row',
      !againError && stored.length === 1,
      againError?.message ?? ''
    );

    const { error: shortError } = await a.client.rpc('register_push_token', {
      p_token: 'abc',
      p_platform: 'android',
    });
    check('a short token is refused', Boolean(shortError), shortError?.message ?? 'no error');

    const { error: platformError } = await a.client.rpc('register_push_token', {
      p_token: `${token}-2`,
      p_platform: 'windows',
    });
    check(
      'an unknown platform is refused',
      Boolean(platformError),
      platformError?.message ?? 'no error'
    );

    const { error: bUnregisterError } = await b.client.rpc('unregister_push_token', {
      p_token: token,
    });
    check(
      "another account's unregister call cannot remove the row",
      !bUnregisterError && (await rows()).length === 1,
      bUnregisterError?.message ?? ''
    );

    const { error: takeoverError } = await b.client.rpc('register_push_token', {
      p_token: token,
      p_platform: 'android',
    });
    stored = await rows();
    check(
      'the same phone moves the token to the new user',
      !takeoverError && stored.length === 1 && stored[0].user_id === b.id,
      takeoverError?.message ?? `${stored.length} row(s)`
    );

    const { error: aUnregisterError } = await a.client.rpc('unregister_push_token', {
      p_token: token,
    });
    check(
      'the earlier owner cannot remove it',
      !aUnregisterError && (await rows()).length === 1,
      aUnregisterError?.message ?? ''
    );

    const { error: ownerUnregisterError } = await b.client.rpc('unregister_push_token', {
      p_token: token,
    });
    check(
      'the owner can remove the token',
      !ownerUnregisterError && (await rows()).length === 0,
      ownerUnregisterError?.message ?? ''
    );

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

  console.log('\n\u2714 Push token registration works: one phone, one owner.');
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\n\u2716 ${message}\n`);
  process.exitCode = 1;
});
