import { createClient } from '@supabase/supabase-js';

const loadEnvFile = (process as { loadEnvFile?: (path?: string) => void }).loadEnvFile;
if (loadEnvFile) {
  try {
    loadEnvFile('.env');
  } catch {}
}

const args = process.argv.slice(2);
const dryRun = args.includes('--dry-run');
const allowShrink = args.includes('--allow-shrink');

function readFlag(name: string): string | undefined {
  const index = args.indexOf(name);
  return index === -1 ? undefined : args[index + 1];
}

const competition = readFlag('--competition') ?? process.env.COMPETITION ?? 'PL';
const season = readFlag('--season');

const API_BASE = 'https://api.football-data.org/v4';

type FixtureStatus = 'scheduled' | 'live' | 'finished' | 'postponed' | 'cancelled';

const STATUS_MAP: Record<string, FixtureStatus> = {
  SCHEDULED: 'scheduled',
  TIMED: 'scheduled',
  IN_PLAY: 'live',
  PAUSED: 'live',
  FINISHED: 'finished',
  AWARDED: 'finished',
  POSTPONED: 'postponed',
  SUSPENDED: 'postponed',
  CANCELLED: 'cancelled',
};

type ApiTeam = {
  name: string | null;
  shortName: string | null;
  crest: string | null;
};

type ApiMatch = {
  id: number;
  utcDate: string;
  status: string;
  matchday: number | null;
  homeTeam: ApiTeam | null;
  awayTeam: ApiTeam | null;
  score: { fullTime: { home: number | null; away: number | null } } | null;
};

type MatchesResponse = {
  matches?: ApiMatch[];
  filters?: { season?: string | number | null };
  competition?: { code?: string | null } | null;
  message?: string;
};

type FetchedMatches = {
  matches: ApiMatch[];
  competition: string;
  season: string;
};

type FixtureRow = {
  external_id: string;
  gameweek: number;
  home_team: string;
  away_team: string;
  home_short: string | null;
  away_short: string | null;
  home_crest: string | null;
  away_crest: string | null;
  kickoff_at: string;
  home_score: number | null;
  away_score: number | null;
  status: FixtureStatus;
};

function clean(value: string | null | undefined): string | null {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

async function fetchMatches(apiKey: string): Promise<FetchedMatches> {
  const url = new URL(`${API_BASE}/competitions/${competition}/matches`);
  if (season) {
    url.searchParams.set('season', season);
  }

  const response = await fetch(url, { headers: { 'X-Auth-Token': apiKey } });
  const body = (await response.json().catch(() => null)) as MatchesResponse | null;

  if (!response.ok) {
    throw new Error(
      `football-data.org returned ${response.status}: ` + `${body?.message ?? response.statusText}`
    );
  }
  if (!body || !Array.isArray(body.matches)) {
    throw new Error('Unexpected response from football-data.org: no `matches` array.');
  }
  if (body.matches.length === 0) {
    throw new Error(
      `football-data.org returned no matches for ${competition}` +
        `${season ? ` season ${season}` : ''}. Refusing to import an empty season.`
    );
  }

  const resolvedCompetition = clean(body.competition?.code) ?? competition;
  const reportedSeason = body.filters?.season;
  const resolvedSeason =
    reportedSeason == null || String(reportedSeason).trim() === ''
      ? clean(season)
      : String(reportedSeason).trim();

  if (!resolvedSeason) {
    throw new Error(
      'football-data.org did not report which season these matches belong to. ' +
        'Refusing to import without a season scope; pass --season <year>.'
    );
  }

  return {
    matches: body.matches,
    competition: resolvedCompetition,
    season: resolvedSeason,
  };
}

function mapMatch(match: ApiMatch): FixtureRow | null {
  const status = STATUS_MAP[match.status];
  const home = clean(match.homeTeam?.name);
  const away = clean(match.awayTeam?.name);

  if (!status || match.matchday == null || !home || !away) {
    return null;
  }

  const played = status === 'live' || status === 'finished';

  return {
    external_id: String(match.id),
    gameweek: match.matchday,
    home_team: home,
    away_team: away,
    home_short: clean(match.homeTeam?.shortName),
    away_short: clean(match.awayTeam?.shortName),
    home_crest: clean(match.homeTeam?.crest),
    away_crest: clean(match.awayTeam?.crest),
    kickoff_at: match.utcDate,
    home_score: played ? (match.score?.fullTime.home ?? null) : null,
    away_score: played ? (match.score?.fullTime.away ?? null) : null,
    status,
  };
}

async function main(): Promise<void> {
  const apiKey = process.env.FOOTBALL_DATA_API_KEY;
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!apiKey) {
    throw new Error('FOOTBALL_DATA_API_KEY is missing. Add it to .env (see .env.example).');
  }
  if (!dryRun && (!supabaseUrl || !serviceRoleKey)) {
    throw new Error(
      'SUPABASE_URL and/or SUPABASE_SERVICE_ROLE_KEY are missing. Add them to ' +
        '.env (see .env.example), or pass --dry-run to only fetch.'
    );
  }

  const fetched = await fetchMatches(apiKey);
  const { matches } = fetched;

  const seenExternalIds = matches.map((match) => String(match.id));

  const rows: FixtureRow[] = [];
  let skipped = 0;
  for (const match of matches) {
    const row = mapMatch(match);
    if (row) {
      rows.push(row);
    } else {
      skipped += 1;
    }
  }

  const byStatus: Record<string, number> = {};
  let missingCrests = 0;
  for (const row of rows) {
    byStatus[row.status] = (byStatus[row.status] ?? 0) + 1;
    if (!row.home_crest || !row.away_crest) {
      missingCrests += 1;
    }
  }

  const label = `${fetched.competition} season ${fetched.season}`;
  console.log(`Fetched ${matches.length} matches for ${label}.`);
  console.log(`Mapped ${rows.length} rows, skipped ${skipped}.`);
  console.log('By status:', byStatus);
  console.log(`Rows missing a crest: ${missingCrests}.`);

  if (rows.length === 0) {
    throw new Error(
      `Mapped 0 of ${matches.length} matches for ${label}. Refusing to touch ` +
        'public.fixtures; check the provider response and the mapping.'
    );
  }

  if (dryRun) {
    console.log('\n--dry-run: nothing written. First 3 mapped rows:');
    console.log(JSON.stringify(rows.slice(0, 3), null, 2));
    return;
  }

  const supabase = createClient(supabaseUrl!, serviceRoleKey!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  if (!allowShrink) {
    const { count: stored, error: countError } = await supabase
      .from('fixtures')
      .select('id', { count: 'exact', head: true })
      .eq('competition', fetched.competition)
      .eq('season', fetched.season);

    if (countError) {
      throw new Error(`Could not count the stored fixtures: ${countError.message}`);
    }

    if (stored && stored >= 40 && seenExternalIds.length * 4 < stored * 3) {
      throw new Error(
        `The provider returned ${seenExternalIds.length} matches but ${stored} are ` +
          `stored for ${label}. Refusing to delete the rest (and their picks). ` +
          'Check the provider response, or pass --allow-shrink to force it.'
      );
    }
  }

  const { data: result, error } = await supabase.rpc('import_fixtures', {
    p_competition: fetched.competition,
    p_season: fetched.season,
    p_fixtures: rows,
    p_seen_external_ids: seenExternalIds,
  });

  if (error) {
    throw new Error(
      `Import failed and was rolled back: ${error.message}\n` +
        '  Has supabase/migrations/20261202000000_import_fixtures.sql been applied?'
    );
  }

  const report = (result ?? {}) as { written?: number; removed?: number };
  const written = Number(report.written ?? 0);
  const removed = Number(report.removed ?? 0);

  console.log(`\n\u2714 Upserted ${written} fixtures into public.fixtures.`);
  if (removed > 0) {
    console.log(`\u2714 Removed ${removed} stale fixture(s) (and their picks) for ${label}.`);
  } else {
    console.log('\u2714 No stale fixtures to remove.');
  }

  const { data: scored, error: scoreError } = await supabase.rpc('score_fixtures');
  if (scoreError) {
    console.warn(
      `\u26A0 Fixtures imported, but scoring failed: ${scoreError.message}\n` +
        '  Run supabase/migrations/20261116000002_scoring.sql, then ' +
        '`npm run score-predictions`.'
    );
  } else {
    console.log(`\u2714 Scored ${scored ?? 0} prediction(s) on finished fixtures.`);
  }
}

main().catch((error: unknown) => {
  const message = error instanceof Error ? error.message : String(error);
  console.error(`\n\u2716 ${message}\n`);
  process.exitCode = 1;
});
