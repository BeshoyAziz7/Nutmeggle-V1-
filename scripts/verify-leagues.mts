import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const loadEnvFile = (process as { loadEnvFile?: (path?: string) => void }).loadEnvFile;
if (loadEnvFile) {
  for (const file of ['.env', '.env.local']) {
    try {
      loadEnvFile(file);
    } catch {}
  }
}

type LeagueRow = { id: string; name: string; join_code: string };
type MyLeagueRow = {
  id: string;
  name: string;
  join_code: string;
  is_owner: boolean;
  member_count: number;
};
type BoardRow = {
  username: string;
  total_points: number;
  exact_scores: number;
  rank: number;
  is_me: boolean | null;
};
type RosterRow = {
  user_id: string;
  username: string;
  is_owner: boolean;
  is_me: boolean;
};

const SAFE_CODE = /^[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$/;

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

  const failures: string[] = [];
  const check = (label: string, pass: boolean, detail = ''): void => {
    if (!pass) {
      failures.push(label);
    }
    console.log(`${pass ? 'PASS' : 'FAIL'}  ${label}${detail ? `  -> ${detail}` : ''}`);
  };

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

  const busyWeek = [...byGameweek.entries()].find(([, ids]) => ids.length >= 6);
  const otherWeek = [...byGameweek.entries()].find(
    ([week, ids]) => week !== busyWeek?.[0] && ids.length >= 1
  );
  if (!busyWeek || !otherWeek) {
    throw new Error(
      'Need one finished gameweek with 6+ fixtures and another with 1+. ' +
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
    const email = `lg.${tag}.${stamp}@example.com`;
    const username = `lg_${tag}_${stamp}`;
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

  async function signIn(user: { email: string }): Promise<SupabaseClient> {
    const client = createClient(url!, publishableKey!, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error } = await client.auth.signInWithPassword({ email: user.email, password });
    if (error) {
      throw new Error(`Could not sign in ${user.email}: ${error.message}`);
    }
    return client;
  }

  let leagueId: string | null = null;
  let runError: unknown = null;

  try {
    const owner = await makeUser('owner');
    const member = await makeUser('member');
    const outsider = await makeUser('outsider');

    const ownerClient = await signIn(owner);
    const memberClient = await signIn(member);
    const outsiderClient = await signIn(outsider);

    const { data: created, error: createError } = await ownerClient.rpc('create_league', {
      p_name: 'Verify FC',
    });
    if (createError) {
      throw new Error(
        `create_league failed: ${createError.message}\n` +
          '  Have you run supabase/migrations/20261118000000_leagues.sql and\n' +
          '  supabase/migrations/20261130000005_league_join_hardening.sql?'
      );
    }
    const league = ((created ?? []) as LeagueRow[])[0];
    if (!league) {
      throw new Error('create_league returned no row.');
    }
    leagueId = league.id;
    const code = league.join_code;

    check('create_league returns a 6-character safe code', SAFE_CODE.test(code), code);
    check('create_league keeps the name', league.name === 'Verify FC', league.name);

    const { data: ownerLeagues } = await ownerClient.rpc('my_leagues');
    const ownerList = (ownerLeagues ?? []) as MyLeagueRow[];
    check(
      'the creator is a member from the start',
      ownerList.length === 1 && ownerList[0].is_owner && ownerList[0].member_count === 1,
      `${ownerList.length} league(s)`
    );

    const { data: joined, error: joinError } = await memberClient.rpc('join_league', {
      p_code: code,
    });
    check('a valid code joins the league', !joinError, joinError?.message ?? 'ok');
    check(
      'joining reports already_member = false the first time',
      ((joined ?? []) as { already_member: boolean }[])[0]?.already_member === false
    );

    const { data: rejoined } = await memberClient.rpc('join_league', { p_code: code });
    check(
      'joining twice is idempotent',
      ((rejoined ?? []) as { already_member: boolean }[])[0]?.already_member === true
    );

    const { data: memberLeagues } = await memberClient.rpc('my_leagues');
    check('the joiner now sees the league', ((memberLeagues ?? []) as MyLeagueRow[]).length === 1);

    const { data: unknownRows, error: unknownError } = await memberClient.rpc('join_league', {
      p_code: '000000',
    });
    check(
      'an unknown code fails without saying whether it exists',
      !unknownError && (unknownRows ?? []).length === 0,
      unknownError?.message ?? `${(unknownRows ?? []).length} row(s)`
    );

    const { data: malformedRows, error: malformedError } = await memberClient.rpc('join_league', {
      p_code: 'bad',
    });
    check(
      'a malformed code fails exactly like an unknown one',
      !malformedError && (malformedRows ?? []).length === 0,
      malformedError?.message ?? `${(malformedRows ?? []).length} row(s)`
    );

    for (let attempt = 0; attempt < 10; attempt += 1) {
      await outsiderClient.rpc('join_league', { p_code: '000000' });
    }
    const { error: limitError } = await outsiderClient.rpc('join_league', { p_code: '000000' });
    check(
      'join attempts are rate-limited per user',
      Boolean(limitError) && /too many/i.test(limitError?.message ?? ''),
      limitError?.message ?? 'no error'
    );

    const { data: leaked } = await outsiderClient.from('leagues').select('id').eq('id', league.id);
    check('a non-member sees nothing in the leagues table', (leaked ?? []).length === 0);

    const { error: outsiderBoardError } = await outsiderClient.rpc('league_leaderboard', {
      p_league: league.id,
      p_gameweek: null,
    });
    check('a non-member cannot read the board', Boolean(outsiderBoardError));

    const { error: outsiderRosterError } = await outsiderClient.rpc('league_roster', {
      p_league: league.id,
    });
    check('a non-member cannot read the roster', Boolean(outsiderRosterError));

    const seed = [
      ...busyIds.slice(0, 3).map((fixture_id, i) => ({
        user_id: owner.id,
        fixture_id,
        home_pred: 1,
        away_pred: 0,
        points: [2, 2, 0][i],
      })),
      ...busyIds.slice(3, 5).map((fixture_id, i) => ({
        user_id: member.id,
        fixture_id,
        home_pred: 1,
        away_pred: 0,
        points: [2, 1][i],
      })),
      { user_id: member.id, fixture_id: otherFixture, home_pred: 2, away_pred: 2, points: 0 },
      { user_id: outsider.id, fixture_id: busyIds[0], home_pred: 3, away_pred: 3, points: 2 },
    ];
    const { error: seedError } = await admin.from('predictions').insert(seed);
    if (seedError) {
      throw new Error(`Could not seed predictions: ${seedError.message}`);
    }

    const { data: board, error: boardError } = await ownerClient.rpc('league_leaderboard', {
      p_league: league.id,
      p_gameweek: null,
    });
    if (boardError) {
      throw new Error(`league_leaderboard failed: ${boardError.message}`);
    }
    const boardRows = (board ?? []) as BoardRow[];
    const names = boardRows.map((row) => row.username);
    const ownerRow = boardRows.find((row) => row.username === owner.username);
    const memberRow = boardRows.find((row) => row.username === member.username);

    check('the board lists both members', boardRows.length === 2, `${boardRows.length} row(s)`);
    check('the board excludes the non-member', !names.includes(outsider.username));
    check(
      'the board totals the owner correctly',
      ownerRow?.total_points === 4 && ownerRow?.exact_scores === 2,
      ownerRow ? `${ownerRow.total_points} pts / ${ownerRow.exact_scores} exact` : 'missing'
    );
    check(
      'the board totals the member across gameweeks',
      memberRow?.total_points === 3 && memberRow?.exact_scores === 1,
      memberRow ? `${memberRow.total_points} pts / ${memberRow.exact_scores} exact` : 'missing'
    );
    check(
      'the board ranks the owner first',
      ownerRow?.rank === 1 && memberRow?.rank === 2,
      `owner ${ownerRow?.rank}, member ${memberRow?.rank}`
    );
    check(
      'is_me is true only for the caller',
      ownerRow?.is_me === true && memberRow?.is_me === false
    );

    const { data: weeklyBoard } = await ownerClient.rpc('league_leaderboard', {
      p_league: league.id,
      p_gameweek: busyGameweek,
    });
    const weeklyRows = (weeklyBoard ?? []) as BoardRow[];
    const weeklyMember = weeklyRows.find((row) => row.username === member.username);
    check(
      `gameweek ${busyGameweek} scopes the board`,
      weeklyRows.length === 2 && weeklyMember?.total_points === 3,
      `${weeklyRows.length} row(s)`
    );

    const { data: otherBoard } = await ownerClient.rpc('league_leaderboard', {
      p_league: league.id,
      p_gameweek: otherGameweek,
    });
    const otherRows = (otherBoard ?? []) as BoardRow[];
    check(
      `gameweek ${otherGameweek} shows only that gameweek's picks`,
      otherRows.length === 1 && otherRows[0].username === member.username,
      `${otherRows.length} row(s)`
    );

    const { data: roster } = await ownerClient.rpc('league_roster', { p_league: league.id });
    const rosterRows = (roster ?? []) as RosterRow[];
    check(
      'the roster lists the owner first, then the member',
      rosterRows.length === 2 && rosterRows[0].is_owner && rosterRows[0].is_me,
      rosterRows.map((row) => row.username).join(', ')
    );

    const { error: memberKickError } = await memberClient.rpc('remove_league_member', {
      p_league: league.id,
      p_member: owner.id,
    });
    check('a non-owner cannot remove a member', Boolean(memberKickError));

    const { error: selfKickError } = await ownerClient.rpc('remove_league_member', {
      p_league: league.id,
      p_member: owner.id,
    });
    check('the owner cannot remove themselves', Boolean(selfKickError));

    const { error: kickError } = await ownerClient.rpc('remove_league_member', {
      p_league: league.id,
      p_member: member.id,
    });
    check('the owner can remove a member', !kickError, kickError?.message ?? 'ok');

    const { data: afterKick } = await memberClient.rpc('my_leagues');
    check(
      'the removed member no longer sees the league',
      ((afterKick ?? []) as MyLeagueRow[]).length === 0
    );

    await memberClient.rpc('join_league', { p_code: code });
    const { error: leaveError } = await ownerClient.rpc('leave_league', { p_league: league.id });
    check('the owner can leave', !leaveError, leaveError?.message ?? 'ok');

    const { data: afterLeave } = await memberClient.rpc('my_leagues');
    const promoted = ((afterLeave ?? []) as MyLeagueRow[]).find((row) => row.id === league.id);
    check('ownership passes to the remaining member', promoted?.is_owner === true);

    const { data: staleDeleted, error: staleOwnerDeleteError } = await ownerClient
      .from('leagues')
      .delete()
      .eq('id', league.id)
      .select('id');
    check(
      'the former owner can no longer delete the league',
      !staleOwnerDeleteError && (staleDeleted ?? []).length === 0,
      staleOwnerDeleteError?.message ?? '0 rows deleted'
    );

    const { data: deleted, error: deleteError } = await memberClient
      .from('leagues')
      .delete()
      .eq('id', league.id)
      .select('id');
    check(
      'the new owner can delete the league',
      !deleteError && (deleted ?? []).length === 1,
      deleteError?.message ?? `${(deleted ?? []).length} row(s) deleted`
    );
    if (!deleteError && (deleted ?? []).length === 1) {
      leagueId = null;
    }

    const anonClient = createClient(url, publishableKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { error: anonCreateError } = await anonClient.rpc('create_league', { p_name: 'Nope' });
    check('anonymous callers cannot create a league', Boolean(anonCreateError));
    const { error: anonBoardError } = await anonClient.rpc('league_leaderboard', {
      p_league: '00000000-0000-0000-0000-000000000000',
      p_gameweek: null,
    });
    check('anonymous callers cannot read a board', Boolean(anonBoardError));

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
  if (leagueId) {
    const { error } = await admin.from('leagues').delete().eq('id', leagueId);
    if (error) {
      cleanupErrors.push(`Could not delete test league ${leagueId}: ${error.message}`);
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

  console.log('\n\u2714 Leagues work: private by RLS, joined by code, members-only board.');
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\n\u2716 ${message}\n`);
  process.exitCode = 1;
});
