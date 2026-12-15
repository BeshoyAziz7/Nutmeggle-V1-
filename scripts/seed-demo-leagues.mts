import { createClient } from '@supabase/supabase-js';

const loadEnvFile = (process as { loadEnvFile?: (path?: string) => void }).loadEnvFile;
if (loadEnvFile) {
  for (const file of ['.env', '.env.local']) {
    try {
      loadEnvFile(file);
    } catch {}
  }
}

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

const DEMO_USERNAMES = [
  'pitch_pirate',
  'xg_ninja',
  'offside_ollie',
  'midfield_maestro',
  'tiki_taka_tom',
  'park_the_bus',
  'counter_attack_kai',
  'var_villain',
  'route_one_rita',
  'own_goal_oscar',
];

const REAL_USERNAME = 'beshoyaziz7';

type Plan = {
  name: string;
  owner: string;
  members: string[];
};

const PLANS: Plan[] = [
  {
    name: 'Sunday Six-A-Side',
    owner: 'tiki_taka_tom',
    members: [
      'tiki_taka_tom',
      'pitch_pirate',
      'park_the_bus',
      'xg_ninja',
      'counter_attack_kai',
      REAL_USERNAME,
    ],
  },
  {
    name: 'The Office Pool',
    owner: 'var_villain',
    members: [
      'var_villain',
      'offside_ollie',
      'midfield_maestro',
      'route_one_rita',
      'own_goal_oscar',
    ],
  },
];

function randomCode(): string {
  let code = '';
  for (let index = 0; index < 6; index += 1) {
    code += ALPHABET[Math.floor(Math.random() * ALPHABET.length)];
  }
  return code;
}

async function main(): Promise<void> {
  const remove = process.argv.includes('--remove');

  const url = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    throw new Error('Missing SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY (.env).');
  }

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const wanted = [...DEMO_USERNAMES, REAL_USERNAME];
  const { data: profileRows, error: profilesError } = await admin
    .from('profiles')
    .select('id, username')
    .in('username', wanted);
  if (profilesError) {
    throw new Error(`Could not read profiles: ${profilesError.message}`);
  }

  const idByUsername = new Map<string, string>(
    ((profileRows ?? []) as { id: string; username: string }[]).map((row) => [row.username, row.id])
  );

  const demoIds = DEMO_USERNAMES.map((username) => idByUsername.get(username)).filter(
    (id): id is string => Boolean(id)
  );

  if (demoIds.length === 0) {
    throw new Error('No demo users found. Run `npm run seed-demo-users` first.');
  }

  if (remove) {
    const { error } = await admin.from('leagues').delete().in('owner_id', demoIds);
    if (error) {
      throw new Error(`Could not delete demo leagues: ${error.message}`);
    }
    console.log(`Removed every league owned by the ${demoIds.length} demo account(s).`);
    return;
  }

  for (const plan of PLANS) {
    const ownerId = idByUsername.get(plan.owner);
    if (!ownerId) {
      console.log(`SKIP  ${plan.name}: owner ${plan.owner} does not exist.`);
      continue;
    }

    const { data: existing } = await admin
      .from('leagues')
      .select('id, join_code')
      .eq('owner_id', ownerId)
      .eq('name', plan.name)
      .maybeSingle();

    let leagueId = (existing as { id: string } | null)?.id ?? null;
    let code = (existing as { join_code: string } | null)?.join_code ?? null;

    if (!leagueId) {
      for (let attempt = 0; attempt < 10 && !leagueId; attempt += 1) {
        const candidate = randomCode();
        const { data: inserted, error } = await admin
          .from('leagues')
          .insert({ name: plan.name, join_code: candidate, owner_id: ownerId })
          .select('id, join_code')
          .single();
        if (error) {
          if (error.code === '23505') {
            continue;
          }
          throw new Error(`Could not create "${plan.name}": ${error.message}`);
        }
        leagueId = (inserted as { id: string }).id;
        code = (inserted as { join_code: string }).join_code;
      }
      if (!leagueId) {
        throw new Error(`Could not find a free join code for "${plan.name}".`);
      }
    }

    const memberIds = plan.members
      .map((username) => idByUsername.get(username))
      .filter((id): id is string => Boolean(id));

    const { error: memberError } = await admin.from('league_members').upsert(
      memberIds.map((userId) => ({ league_id: leagueId, user_id: userId })),
      { onConflict: 'league_id,user_id', ignoreDuplicates: true }
    );
    if (memberError) {
      throw new Error(`Could not add members to "${plan.name}": ${memberError.message}`);
    }

    console.log(`${plan.name}  code ${code}  owner ${plan.owner}  ${memberIds.length} member(s)`);
  }

  console.log('\nReload the app and open the Leagues tab.');
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\n\u2716 ${message}\n`);
  process.exitCode = 1;
});
