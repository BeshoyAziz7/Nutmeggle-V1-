import { createClient } from '@supabase/supabase-js';

const loadEnvFile = (process as { loadEnvFile?: (path?: string) => void }).loadEnvFile;
if (loadEnvFile) {
  try {
    loadEnvFile('.env');
  } catch {}
}

const TEST_EMAIL =
  /^(e2e|full|reset|link|nf|lb|lg|del|save|profile|vs)\.[a-z0-9]+(\.[a-z0-9]+)?@(example\.com|mailinator\.com)$/;

const KNOWN_FLAGS = new Set(['--apply', '--dry-run']);
const PER_PAGE = 200;

const APPLY = process.argv.slice(2).includes('--apply');

async function main(): Promise<void> {
  const unknownArgs = process.argv.slice(2).filter((arg) => !KNOWN_FLAGS.has(arg));
  if (unknownArgs.length > 0) {
    throw new Error(
      `Unknown argument(s): ${unknownArgs.join(', ')}. ` +
        'Use --apply to delete (dry run is the default) or --dry-run explicitly.'
    );
  }

  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceKey) {
    throw new Error('Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY in .env.');
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const targets: { id: string; email: string }[] = [];
  let scanned = 0;

  for (let page = 1; ; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: PER_PAGE });
    if (error) {
      throw new Error(`Could not list users: ${error.message}`);
    }

    const users = data.users;
    scanned += users.length;

    for (const user of users) {
      const email = user.email ?? '';
      if (TEST_EMAIL.test(email)) {
        targets.push({ id: user.id, email });
      }
    }

    if (users.length < PER_PAGE) {
      break;
    }
  }

  console.log(`Scanned ${scanned} account(s); ${targets.length} look like throwaways.`);

  if (targets.length === 0) {
    console.log('\n\u2714 Nothing to clean up.');
    return;
  }

  if (!APPLY) {
    console.log('\nDry run: nothing was deleted. Accounts that would be removed:');
    for (const target of targets) {
      console.log(`  would delete  ${target.email}`);
    }
    console.log(
      `\n${targets.length} account(s) match. Re-run with --apply to delete them:\n` +
        '  npm run cleanup-test-users -- --apply'
    );
    return;
  }

  let deleted = 0;
  for (const target of targets) {
    const { error } = await admin.auth.admin.deleteUser(target.id);
    if (error) {
      console.log(`FAIL     ${target.email}  -> ${error.message}`);
    } else {
      deleted += 1;
      console.log(`deleted  ${target.email}`);
    }
  }

  console.log(`\n\u2714 Removed ${deleted} of ${targets.length} throwaway account(s).`);
  if (deleted !== targets.length) {
    process.exitCode = 1;
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\n\u2716 ${message}\n`);
  process.exitCode = 1;
});
