import { createClient } from '@supabase/supabase-js';

const loadEnvFile = (process as { loadEnvFile?: (path?: string) => void }).loadEnvFile;
if (loadEnvFile) {
  try {
    loadEnvFile('.env');
  } catch {}
}

async function main(): Promise<void> {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      'SUPABASE_URL and/or SUPABASE_SERVICE_ROLE_KEY are missing. Add them to ' +
        '.env (see .env.example).'
    );
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data, error } = await supabase.rpc('score_fixtures');

  if (error) {
    throw new Error(
      `score_fixtures() failed: ${error.message}\n` +
        '  Have you run supabase/migrations/20261116000002_scoring.sql?'
    );
  }

  console.log(`\n\u2714 Scored ${data ?? 0} prediction(s) on finished fixtures.`);
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\n\u2716 ${message}\n`);
  process.exitCode = 1;
});
