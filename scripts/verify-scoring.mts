import { createClient } from '@supabase/supabase-js';

const loadEnvFile = (process as { loadEnvFile?: (path?: string) => void }).loadEnvFile;
if (loadEnvFile) {
  try {
    loadEnvFile('.env');
  } catch {}
}

type Case = {
  label: string;
  homePred: number;
  awayPred: number;
  expected: 0 | 1 | 2;
};

type ResultShape = {
  label: string;
  home: number;
  away: number;
};

function buildCases(home: number, away: number): Case[] {
  const correct =
    home === away
      ? { homePred: home + 1, awayPred: away + 1 }
      : home > away
        ? { homePred: home + 1, awayPred: away }
        : { homePred: home, awayPred: away + 1 };

  return [
    { label: 'exact score', homePred: home, awayPred: away, expected: 2 },
    { label: 'correct result', ...correct, expected: 1 },
    {
      label: 'wrong result',
      homePred: home > away ? 0 : 1,
      awayPred: home > away ? 1 : 0,
      expected: 0,
    },
  ];
}

const RESULT_SHAPES: ResultShape[] = [
  { label: 'home win', home: 2, away: 1 },
  { label: 'away win', home: 0, away: 2 },
  { label: 'draw', home: 1, away: 1 },
];

async function main(): Promise<void> {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      'SUPABASE_URL and/or SUPABASE_SERVICE_ROLE_KEY are missing. Add them to ' +
        '.env (see .env.example).'
    );
  }

  const admin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const stamp = Date.now().toString(36);
  const email = `vs.${stamp}@example.com`;
  const username = `vs_${stamp}`;
  const password = `Test-${stamp}-${Math.random().toString(36).slice(2)}`;

  const failures: string[] = [];
  const check = (label: string, pass: boolean, detail = ''): void => {
    if (!pass) {
      failures.push(label);
    }
    console.log(`${pass ? 'PASS' : 'FAIL'}  ${label}${detail ? `  -> ${detail}` : ''}`);
  };

  const fixtureIds: string[] = [];
  let userId: string | null = null;
  let runError: unknown = null;

  try {
    const { data: created, error: createError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { username },
    });
    if (createError || !created.user) {
      throw new Error(`Could not create test user: ${createError?.message ?? 'no user returned'}`);
    }
    const owner = created.user.id;
    userId = owner;

    const cases = RESULT_SHAPES.flatMap((shape) =>
      buildCases(shape.home, shape.away).map((testCase) => ({ shape, testCase }))
    );

    const externalId = (index: number) => `verify-scoring-${stamp}-${index}`;
    const fixtureRows = cases.map(({ shape }, index) => ({
      external_id: externalId(index),
      gameweek: 1,
      home_team: `Verify Home ${index}`,
      away_team: `Verify Away ${index}`,
      kickoff_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
      status: 'finished',
      home_score: shape.home,
      away_score: shape.away,
    }));

    const { data: insertedFixtures, error: fixtureError } = await admin
      .from('fixtures')
      .insert(fixtureRows)
      .select('id, external_id');
    if (fixtureError) {
      throw new Error(`Could not create temporary fixtures: ${fixtureError.message}`);
    }

    const idByExternal = new Map(
      ((insertedFixtures ?? []) as { id: string; external_id: string }[]).map((row) => [
        row.external_id,
        row.id,
      ])
    );
    if (idByExternal.size !== fixtureRows.length) {
      throw new Error(`Created ${idByExternal.size} of ${fixtureRows.length} temporary fixtures.`);
    }

    const caseRows = cases.map(({ shape, testCase }, index) => {
      const fixtureId = idByExternal.get(externalId(index));
      if (!fixtureId) {
        throw new Error(`Missing temporary fixture ${externalId(index)}.`);
      }
      return { fixtureId, shape, testCase };
    });
    const mainFixtureIds = caseRows.map((row) => row.fixtureId);
    fixtureIds.push(...mainFixtureIds);

    const { error: pickError } = await admin.from('predictions').insert(
      caseRows.map(({ fixtureId, testCase }) => ({
        user_id: owner,
        fixture_id: fixtureId,
        home_pred: testCase.homePred,
        away_pred: testCase.awayPred,
      }))
    );
    if (pickError) {
      throw new Error(`Could not seed test predictions: ${pickError.message}`);
    }

    const { data: unscored, error: unscoredError } = await admin
      .from('predictions')
      .select('id, points')
      .eq('user_id', owner)
      .in('fixture_id', mainFixtureIds);
    if (unscoredError) {
      throw new Error(`Could not read new picks: ${unscoredError.message}`);
    }
    check(
      'seeded one pick per case',
      (unscored ?? []).length === caseRows.length,
      `${(unscored ?? []).length} of ${caseRows.length}`
    );
    const alreadyScored = ((unscored ?? []) as { points: number | null }[]).filter(
      (row) => row.points !== null
    );
    check(
      'new picks start unscored (points = null)',
      alreadyScored.length === 0,
      `${alreadyScored.length} already set`
    );

    const { data: scoredCount, error: scoreError } = await admin.rpc('score_fixtures_for', {
      p_fixture_ids: mainFixtureIds,
    });
    if (scoreError) {
      throw new Error(
        `score_fixtures_for() failed: ${scoreError.message}\n` +
          '  Have you run supabase/migrations/20261201000000_score_fixtures_for.sql?'
      );
    }
    console.log(`\nscore_fixtures_for() scored ${scoredCount ?? 0} prediction(s).\n`);

    const { data: scoredPicks, error: scoredError } = await admin
      .from('predictions')
      .select('fixture_id, points')
      .eq('user_id', owner)
      .in('fixture_id', mainFixtureIds);
    if (scoredError) {
      throw new Error(`Could not read back points: ${scoredError.message}`);
    }
    const pointsByFixture = new Map(
      ((scoredPicks ?? []) as { fixture_id: string; points: number | null }[]).map((row) => [
        row.fixture_id,
        row.points,
      ])
    );

    for (const { fixtureId, shape, testCase } of caseRows) {
      const actual = pointsByFixture.get(fixtureId) ?? null;
      check(
        `${shape.label}: ${testCase.label}`,
        actual === testCase.expected,
        `final ${shape.home}-${shape.away}, pick ${testCase.homePred}-${testCase.awayPred}, ` +
          `expected ${testCase.expected}, got ${actual}`
      );
    }

    const { data: tempFixture, error: tempFixtureError } = await admin
      .from('fixtures')
      .insert({
        external_id: `verify-scoring-correction-${stamp}`,
        gameweek: 1,
        home_team: 'Verify Correction Home',
        away_team: 'Verify Correction Away',
        kickoff_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
        status: 'scheduled',
      })
      .select('id')
      .single();
    if (tempFixtureError || !tempFixture) {
      throw new Error(
        `Could not create correction fixture: ${tempFixtureError?.message ?? 'no row returned'}`
      );
    }
    const correctionFixtureId = (tempFixture as { id: string }).id;
    fixtureIds.push(correctionFixtureId);

    const { data: tempPick, error: tempPickError } = await admin
      .from('predictions')
      .insert({
        user_id: owner,
        fixture_id: correctionFixtureId,
        home_pred: 2,
        away_pred: 1,
      })
      .select('id')
      .single();
    if (tempPickError || !tempPick) {
      throw new Error(
        `Could not create correction pick: ${tempPickError?.message ?? 'no row returned'}`
      );
    }
    const correctionPickId = (tempPick as { id: string }).id;

    const { error: staleError } = await admin
      .from('predictions')
      .update({ points: 1 })
      .eq('id', correctionPickId);
    if (staleError) {
      throw new Error(`Could not seed stale points: ${staleError.message}`);
    }

    const readCorrectionPoints = async (): Promise<number | null> => {
      const { data, error } = await admin
        .from('predictions')
        .select('points')
        .eq('id', correctionPickId)
        .single();
      if (error || !data) {
        throw new Error(`Could not read correction pick: ${error?.message ?? 'no row returned'}`);
      }
      return (data as { points: number | null }).points;
    };

    const { error: clearError } = await admin.rpc('score_fixtures_for', {
      p_fixture_ids: [correctionFixtureId],
    });
    if (clearError) {
      throw new Error(`score_fixtures_for() failed: ${clearError.message}`);
    }
    const clearedPoints = await readCorrectionPoints();
    check(
      'non-scorable result cleared',
      clearedPoints === null,
      `expected null, got ${clearedPoints}`
    );

    const updateResult = async (
      changes: { status?: string; home_score?: number; away_score?: number },
      expected: number | null,
      label: string
    ): Promise<void> => {
      const { error } = await admin.from('fixtures').update(changes).eq('id', correctionFixtureId);
      if (error) {
        throw new Error(`Could not update correction fixture: ${error.message}`);
      }
      const actual = await readCorrectionPoints();
      check(label, actual === expected, `expected ${expected}, got ${actual}`);
    };

    await updateResult({ status: 'finished', home_score: 2, away_score: 1 }, 2, 'exact score set');
    await updateResult(
      { status: 'finished', home_score: 3, away_score: 2 },
      1,
      'corrected score rescored'
    );
    await updateResult(
      { status: 'finished', home_score: 1, away_score: 1 },
      0,
      'wrong result rescored'
    );
    await updateResult({ status: 'postponed' }, null, 'withdrawn result cleared');
    await updateResult(
      { status: 'finished', home_score: 2, away_score: 1 },
      2,
      'restored result rescored'
    );
  } catch (error) {
    runError = error;
  }

  const cleanupErrors: string[] = [];

  if (fixtureIds.length > 0) {
    const { data: deletedFixtures, error } = await admin
      .from('fixtures')
      .delete()
      .in('id', fixtureIds)
      .select('id');
    if (error) {
      cleanupErrors.push(`Could not delete temporary fixtures: ${error.message}`);
    } else if ((deletedFixtures ?? []).length !== fixtureIds.length) {
      cleanupErrors.push(
        `Deleted ${(deletedFixtures ?? []).length} of ${fixtureIds.length} temporary fixtures.`
      );
    }
  }

  if (userId) {
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) {
      cleanupErrors.push(`Could not delete test user: ${error.message}`);
    }
  }

  if (runError !== null) {
    const message = runError instanceof Error ? runError.message : String(runError);
    const cleanupMessage = cleanupErrors.join('\n');
    throw new Error(
      cleanupMessage ? `${message}\nCleanup also failed:\n${cleanupMessage}` : message
    );
  }
  if (cleanupErrors.length > 0) {
    throw new Error(`Cleanup left rows behind:\n  - ${cleanupErrors.join('\n  - ')}`);
  }
  if (failures.length > 0) {
    throw new Error(`${failures.length} check(s) failed: ${failures.join(', ')}`);
  }

  console.log('\n\u2714 Scoring works, and the run left nothing behind.');
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\n\u2716 ${message}\n`);
  process.exitCode = 1;
});
