import { createClient } from '@supabase/supabase-js';
import Expo, { type ExpoPushMessage } from 'expo-server-sdk';

const loadEnvFile = (process as { loadEnvFile?: (path?: string) => void }).loadEnvFile;
if (loadEnvFile) {
  try {
    loadEnvFile('.env');
  } catch {}
}

const dryRun = process.argv.slice(2).includes('--dry-run');

type Kind = 'picks' | 'results' | 'passed';
type Route = 'matches' | 'picks' | 'leaderboard';

type Fixture = {
  id: string;
  gameweek: number;
  kickoff_at: string;
  status: string;
  competition: string | null;
  season: string | null;
};

type Token = { user_id: string; expo_push_token: string };

type Candidate = {
  userId: string;
  kind: Kind;
  dedupeKey: string;
  title: string;
  body: string;
  route: Route;
  ttl?: number;
};

const CHANNEL_ID = 'gameweek-v2';

const REMINDER_WINDOW_MS = 2 * 60 * 60 * 1000;

const RESULTS_WINDOW_MS = 24 * 60 * 60 * 1000;

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

function logKey(row: { user_id: string; kind: string; dedupe_key: string }): string {
  return `${row.user_id}|${row.kind}|${row.dedupe_key}`;
}

function logKeyOf(candidate: Candidate): string {
  return logKey({
    user_id: candidate.userId,
    kind: candidate.kind,
    dedupe_key: candidate.dedupeKey,
  });
}

function migrationHint(): string {
  return 'Has supabase/migrations/20261211000000_notifications.sql been applied?';
}

function scopeOf(week: Fixture[]): string | null {
  const fixture = week.find((item) => item.competition && item.season);
  return fixture ? `${fixture.competition}-${fixture.season}` : null;
}

type MessageBody = Pick<Candidate, 'title' | 'body' | 'route' | 'ttl'>;

function messageFor(token: string, body: MessageBody): ExpoPushMessage {
  return {
    to: token,
    title: body.title,
    body: body.body,
    sound: 'default',
    priority: 'high',
    channelId: CHANNEL_ID,
    data: { route: body.route },
    ...(body.ttl ? { ttl: body.ttl } : {}),
  };
}

function deviceLabel(token: string): string {
  return `\u2026${token.slice(-12)}`;
}

async function sendTest(tokens: string[]): Promise<void> {
  if (tokens.length === 0) {
    console.log('No registered device. Turn notifications on in the app, then try again.');
    process.exitCode = 1;
    return;
  }

  const valid = tokens.filter((token) => Expo.isExpoPushToken(token));
  const skipped = tokens.length - valid.length;

  if (valid.length === 0) {
    console.log(
      'Every registered token is malformed. Open the app and turn notifications off and on again.'
    );
    process.exitCode = 1;
    return;
  }

  console.log(
    `Sending one test push to ${valid.length} device(s)` +
      (skipped > 0 ? `, ${skipped} malformed token(s) skipped` : '') +
      '.'
  );

  const body: MessageBody = {
    title: 'Nutmeggle test',
    body: 'Push works. You can ignore this message.',
    route: 'matches',
  };

  const expo = new Expo();
  const tickets = await expo.sendPushNotificationsAsync(
    valid.map((token) => messageFor(token, body))
  );

  const accepted: { id: string; token: string }[] = [];

  tickets.forEach((ticket, index) => {
    const token = valid[index];
    if (!token) {
      return;
    }

    if (ticket.status !== 'ok') {
      console.log(
        `\u2716 rejected for ${deviceLabel(token)}: ${
          ticket.details?.error ?? 'unknown'
        } \u2014 ${ticket.message}`
      );
      process.exitCode = 1;
      return;
    }

    if (!ticket.id) {
      console.log(`\u2716 accepted without a ticket id for ${deviceLabel(token)}`);
      process.exitCode = 1;
      return;
    }

    accepted.push({ id: ticket.id, token });
    console.log(`\u2714 accepted for ${deviceLabel(token)} (ticket ${ticket.id})`);
  });

  if (accepted.length === 0) {
    return;
  }

  await new Promise((resolve) => setTimeout(resolve, 3_000));
  const receipts = await expo.getPushNotificationReceiptsAsync(accepted.map((item) => item.id));

  for (const item of accepted) {
    const receipt = receipts[item.id];

    if (!receipt) {
      console.log(
        `\u2026 no receipt yet for ${deviceLabel(item.token)}. Run the test again if the phone showed nothing.`
      );
      continue;
    }

    if (receipt.status === 'ok') {
      console.log(`\u2714 delivered to ${deviceLabel(item.token)}`);
    } else {
      console.log(
        `\u2716 delivery failed for ${deviceLabel(item.token)}: ${
          receipt.details?.error ?? 'unknown'
        } \u2014 ${receipt.message}`
      );
      process.exitCode = 1;
    }
  }
}

async function main(): Promise<void> {
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error(
      'SUPABASE_URL and/or SUPABASE_SERVICE_ROLE_KEY are missing. Add them ' +
        'to .env (see .env.example).'
    );
  }

  const supabase = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const now = new Date();
  const nowMs = now.getTime();

  const { data: tokenRows, error: tokenError } = await supabase
    .from('push_tokens')
    .select('user_id, expo_push_token');

  if (tokenError) {
    throw new Error(`Could not read push tokens: ${tokenError.message}\n  ${migrationHint()}`);
  }

  const tokensByUser = new Map<string, string[]>();
  for (const token of (tokenRows ?? []) as Token[]) {
    const list = tokensByUser.get(token.user_id) ?? [];
    list.push(token.expo_push_token);
    tokensByUser.set(token.user_id, list);
  }

  if (process.argv.slice(2).includes('--test')) {
    const tokens = [...tokensByUser.values()].flat();
    if (dryRun) {
      console.log(`--test --dry-run: one message to each of ${tokens.length} device(s).`);
      return;
    }
    await sendTest(tokens);
    return;
  }

  const [
    { data: fixtureRows, error: fixtureError },
    { data: currentGameweek, error: gameweekError },
  ] = await Promise.all([
    supabase.from('fixtures').select('id, gameweek, kickoff_at, status, competition, season'),
    supabase.rpc('current_gameweek'),
  ]);

  if (fixtureError) {
    throw new Error(`Could not read fixtures: ${fixtureError.message}`);
  }
  if (gameweekError) {
    throw new Error(`Could not read the current gameweek: ${gameweekError.message}`);
  }

  const fixtures = (fixtureRows ?? []) as Fixture[];
  const gameweek = Number(currentGameweek ?? 0);
  const currentScope =
    scopeOf(fixtures.filter((fixture) => fixture.gameweek === gameweek)) ?? 'unknown';

  const candidates: Candidate[] = [];

  if (gameweek > 0) {
    const pickable = fixtures.filter(
      (fixture) =>
        fixture.gameweek === gameweek &&
        fixture.status === 'scheduled' &&
        Date.parse(fixture.kickoff_at) > nowMs
    );

    if (pickable.length > 0) {
      const { data: pickRows, error: pickError } = await supabase
        .from('predictions')
        .select('fixture_id, user_id')
        .in(
          'fixture_id',
          pickable.map((fixture) => fixture.id)
        );

      if (pickError) {
        throw new Error(`Could not read picks: ${pickError.message}`);
      }

      const pickedByUser = new Map<string, Set<string>>();
      for (const pick of (pickRows ?? []) as {
        fixture_id: string;
        user_id: string;
      }[]) {
        const picked = pickedByUser.get(pick.user_id) ?? new Set<string>();
        picked.add(pick.fixture_id);
        pickedByUser.set(pick.user_id, picked);
      }

      for (const userId of tokensByUser.keys()) {
        const picked = pickedByUser.get(userId);
        const missing = pickable.filter((fixture) => !picked?.has(fixture.id));
        if (missing.length === 0) {
          continue;
        }

        const nextKickoff = Math.min(...missing.map((fixture) => Date.parse(fixture.kickoff_at)));
        const untilKickoff = nextKickoff - nowMs;

        if (
          !Number.isFinite(untilKickoff) ||
          untilKickoff <= 0 ||
          untilKickoff > REMINDER_WINDOW_MS
        ) {
          continue;
        }

        candidates.push({
          userId,
          kind: 'picks',
          dedupeKey: `${currentScope}-picks-gw-${gameweek}`,
          title: 'Picks close soon',
          body:
            missing.length === 1
              ? `You have 1 pick left for gameweek ${gameweek}.`
              : `You have ${missing.length} picks left for gameweek ${gameweek}.`,
          route: 'matches',
          ttl: Math.max(60, Math.floor(untilKickoff / 1000)),
        });
      }
    }
  }

  const weeks = new Map<number, Fixture[]>();
  for (const fixture of fixtures) {
    const week = weeks.get(fixture.gameweek) ?? [];
    week.push(fixture);
    weeks.set(fixture.gameweek, week);
  }

  let resultsWeek: number | null = null;
  for (const [weekNumber, week] of weeks) {
    const settled = week.every((fixture) =>
      ['finished', 'postponed', 'cancelled'].includes(fixture.status)
    );
    if (!settled) {
      continue;
    }

    const finished = week.filter((fixture) => fixture.status === 'finished');
    if (finished.length === 0) {
      continue;
    }

    const lastKickoff = Math.max(...finished.map((fixture) => Date.parse(fixture.kickoff_at)));
    if (
      Number.isFinite(lastKickoff) &&
      lastKickoff <= nowMs &&
      nowMs - lastKickoff <= RESULTS_WINDOW_MS &&
      (resultsWeek === null || weekNumber > resultsWeek)
    ) {
      resultsWeek = weekNumber;
    }
  }

  if (resultsWeek !== null) {
    const resultsScope = scopeOf(weeks.get(resultsWeek) ?? []) ?? currentScope;
    const finished = (weeks.get(resultsWeek) ?? []).filter(
      (fixture) => fixture.status === 'finished'
    );

    const { data: resultPicks, error: resultError } = await supabase
      .from('predictions')
      .select('fixture_id, user_id, points')
      .in(
        'fixture_id',
        finished.map((fixture) => fixture.id)
      );

    if (resultError) {
      throw new Error(`Could not read result picks: ${resultError.message}`);
    }

    const totals = new Map<string, number>();
    const incomplete = new Set<string>();
    for (const pick of (resultPicks ?? []) as {
      fixture_id: string;
      user_id: string;
      points: number | null;
    }[]) {
      if (pick.points === null) {
        incomplete.add(pick.user_id);
        continue;
      }
      totals.set(pick.user_id, (totals.get(pick.user_id) ?? 0) + pick.points);
    }

    for (const [userId, points] of totals) {
      if (incomplete.has(userId) || !tokensByUser.has(userId)) {
        continue;
      }

      candidates.push({
        userId,
        kind: 'results',
        dedupeKey: `${resultsScope}-results-gw-${resultsWeek}`,
        title: 'Results are in',
        body: `You scored ${points} ${
          points === 1 ? 'point' : 'points'
        } in gameweek ${resultsWeek}.`,
        route: 'picks',
      });
    }
  }

  let currentRanks: Map<string, number> | null = null;

  if (gameweek > 0) {
    try {
      const { data: board, error: boardError } = await supabase.rpc('leaderboard');
      if (boardError) {
        throw new Error(boardError.message);
      }

      const { data: profiles, error: profileError } = await supabase
        .from('profiles')
        .select('id, username');
      if (profileError) {
        throw new Error(profileError.message);
      }

      const { data: snapshots, error: snapshotError } = await supabase
        .from('rank_snapshots')
        .select('user_id, rank')
        .eq('scope', currentScope);
      if (snapshotError) {
        throw new Error(snapshotError.message);
      }

      const idByUsername = new Map<string, string>();
      for (const profile of (profiles ?? []) as {
        id: string;
        username: string;
      }[]) {
        idByUsername.set(profile.username, profile.id);
      }

      const previous = new Map<string, number>();
      for (const snapshot of (snapshots ?? []) as {
        user_id: string;
        rank: number;
      }[]) {
        previous.set(snapshot.user_id, snapshot.rank);
      }

      currentRanks = new Map<string, number>();
      for (const row of (board ?? []) as { username: string; rank: number }[]) {
        const userId = idByUsername.get(row.username);
        if (userId) {
          currentRanks.set(userId, row.rank);
        }
      }

      if (previous.size > 0) {
        for (const [userId, rank] of currentRanks) {
          const before = previous.get(userId);
          if (before !== undefined && rank > before && tokensByUser.has(userId)) {
            candidates.push({
              userId,
              kind: 'passed',
              dedupeKey: `${currentScope}-passed-gw-${gameweek}`,
              title: 'Someone passed you',
              body: `You are now #${rank} on the all-time leaderboard.`,
              route: 'leaderboard',
            });
          }
        }
      }
    } catch (error) {
      console.warn(`\u26A0 Rank notifications skipped: ${messageOf(error)}`);
    }
  }

  let fresh = candidates;
  if (candidates.length > 0) {
    const dedupeKeys = [...new Set(candidates.map((item) => item.dedupeKey))];
    const { data: sentRows, error: logError } = await supabase
      .from('notification_log')
      .select('user_id, kind, dedupe_key')
      .in('dedupe_key', dedupeKeys);

    if (logError) {
      throw new Error(
        `Could not read the notification log: ${logError.message}\n  ${migrationHint()}`
      );
    }

    const alreadySent = new Set((sentRows ?? []).map(logKey));
    fresh = candidates.filter((item) => !alreadySent.has(logKeyOf(item)));
  }

  if (dryRun) {
    console.log(`--dry-run: ${fresh.length} notification(s) would be sent.`);
    for (const item of fresh) {
      console.log(`  [${item.kind}] ${item.userId}: ${item.title} — ${item.body}`);
    }
    return;
  }

  const expo = new Expo();
  const deliveries: { message: ExpoPushMessage; candidateIndex: number }[] = [];
  const invalidTokens: string[] = [];

  for (let index = 0; index < fresh.length; index += 1) {
    const candidate = fresh[index];
    for (const token of tokensByUser.get(candidate.userId) ?? []) {
      if (!Expo.isExpoPushToken(token)) {
        invalidTokens.push(token);
        continue;
      }

      deliveries.push({
        candidateIndex: index,
        message: messageFor(token, candidate),
      });
    }
  }

  const sent = new Set<number>();
  let offset = 0;

  for (const chunk of expo.chunkPushNotifications(deliveries.map((delivery) => delivery.message))) {
    const chunkDeliveries = deliveries.slice(offset, offset + chunk.length);
    offset += chunk.length;

    let tickets;
    try {
      tickets = await expo.sendPushNotificationsAsync(chunk);
    } catch (error) {
      console.warn(
        `\u26A0 Could not reach Expo for ${chunk.length} message(s): ${messageOf(error)}`
      );
      continue;
    }

    tickets.forEach((ticket, index) => {
      const delivery = chunkDeliveries[index];
      if (!delivery) {
        return;
      }

      if (ticket.status === 'ok') {
        sent.add(delivery.candidateIndex);
        return;
      }

      console.warn(
        `\u26A0 Push rejected (${ticket.details?.error ?? 'unknown'}): ${ticket.message}`
      );

      const token = delivery.message.to;
      if (ticket.details?.error === 'DeviceNotRegistered' && typeof token === 'string') {
        invalidTokens.push(token);
      }
    });
  }

  const accepted = fresh.filter((_item, index) => sent.has(index));

  if (accepted.length > 0) {
    const { error: logError } = await supabase.from('notification_log').upsert(
      accepted.map((item) => ({
        user_id: item.userId,
        kind: item.kind,
        dedupe_key: item.dedupeKey,
      })),
      {
        onConflict: 'user_id,kind,dedupe_key',
        ignoreDuplicates: true,
      }
    );

    if (logError) {
      throw new Error(
        `Sent ${accepted.length} notification(s), but could not record them: ` +
          `${logError.message}\n  ${migrationHint()}`
      );
    }
  }

  console.log(
    `\u2714 Expo accepted ${accepted.length} of ${fresh.length} notification(s) ` +
      `for ${deliveries.length} device message(s).`
  );

  if (currentRanks && currentRanks.size > 0) {
    const snapshotRows = [...currentRanks].map(([user_id, rank]) => ({
      user_id,
      rank,
      scope: currentScope,
      captured_at: now.toISOString(),
    }));

    const { error: snapshotError } = await supabase
      .from('rank_snapshots')
      .upsert(snapshotRows, { onConflict: 'user_id,scope' });

    if (snapshotError) {
      console.warn(`\u26A0 Could not save rank snapshots: ${snapshotError.message}`);
    }
  }

  if (invalidTokens.length > 0) {
    const unique = [...new Set(invalidTokens)];
    const { error: deleteError } = await supabase
      .from('push_tokens')
      .delete()
      .in('expo_push_token', unique);

    if (deleteError) {
      console.warn(`\u26A0 Could not remove dead push tokens: ${deleteError.message}`);
    } else {
      console.log(`\u2714 Removed ${unique.length} dead push token(s).`);
    }
  }
}

main().catch((error: unknown) => {
  console.error(`\n\u2716 ${messageOf(error)}\n`);
  process.exitCode = 1;
});
