import type { CardState, Fixture, MatchStatus, Score, Winner } from '@/components/matches/types';

export const MIN_SCORE = 0;
export const MAX_SCORE = 9;

export const GAMEWEEK_MIN = 1;
export const GAMEWEEK_MAX = 38;

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function clampScore(value: number): number {
  return Math.min(MAX_SCORE, Math.max(MIN_SCORE, Math.round(value)));
}

export function winnerFromScore(score: Score | null | undefined): Winner | null {
  if (!score) {
    return null;
  }
  if (score.homeScore > score.awayScore) {
    return 'home';
  }
  if (score.awayScore > score.homeScore) {
    return 'away';
  }
  return 'draw';
}

export function isScoreConsistent(winner: Winner, score: Score): boolean {
  switch (winner) {
    case 'home':
      return score.homeScore > score.awayScore;
    case 'away':
      return score.awayScore > score.homeScore;
    case 'draw':
      return score.homeScore === score.awayScore;
  }
}

export function defaultScoreFor(winner: Winner): Score {
  switch (winner) {
    case 'home':
      return { homeScore: 1, awayScore: 0 };
    case 'away':
      return { homeScore: 0, awayScore: 1 };
    case 'draw':
      return { homeScore: 1, awayScore: 1 };
  }
}

export function consistencyMessage(winner: Winner): string {
  switch (winner) {
    case 'home':
      return 'Home win needs a higher home score';
    case 'away':
      return 'Away win needs a higher away score';
    case 'draw':
      return 'Draw needs equal scores';
  }
}

export function deriveCardState(fixture: Fixture, now: number, currentGameweek: number): CardState {
  switch (fixture.status) {
    case 'postponed':
      return 'postponed';
    case 'cancelled':
      return 'cancelled';
    case 'live':
      return 'live';
    case 'finished':
      return 'finished';
    case 'scheduled':
      break;
  }

  if (new Date(fixture.kickoffAt).getTime() <= now) {
    return 'locked';
  }

  if (fixture.gameweek !== currentGameweek) {
    return 'gameweek-locked';
  }

  return fixture.prediction ? 'picked' : 'scheduled';
}

export function canEditPrediction(state: CardState): boolean {
  return state === 'scheduled' || state === 'picked';
}

export function computePoints(
  status: MatchStatus,
  prediction: Score | null,
  actualScore: Score | null
): 0 | 1 | 2 | null {
  if (status !== 'finished' || !prediction || !actualScore) {
    return null;
  }
  if (
    prediction.homeScore === actualScore.homeScore &&
    prediction.awayScore === actualScore.awayScore
  ) {
    return 2;
  }
  return winnerFromScore(prediction) === winnerFromScore(actualScore) ? 1 : 0;
}

export function withPrediction(fixture: Fixture, prediction: Score | null): Fixture {
  return {
    ...fixture,
    prediction,
    points: computePoints(fixture.status, prediction, fixture.actualScore),
  };
}

export type GameweekFixture = Pick<Fixture, 'gameweek' | 'status'> &
  Partial<Pick<Fixture, 'kickoffAt'>>;

const SETTLED_STATUSES: MatchStatus[] = ['finished', 'postponed', 'cancelled'];

export const SETTLE_GRACE_MS = 24 * 60 * 60 * 1000;

export const GAMEWEEK_OUTLIER_MS = 7 * 24 * 60 * 60 * 1000;

function firstKickoffsByGameweek(fixtures: GameweekFixture[]): Map<number, number> {
  const firsts = new Map<number, number>();
  for (const fixture of fixtures) {
    if (!fixture.kickoffAt) {
      continue;
    }
    const kickoff = new Date(fixture.kickoffAt).getTime();
    if (!Number.isFinite(kickoff)) {
      continue;
    }
    const first = firsts.get(fixture.gameweek);
    if (first === undefined || kickoff < first) {
      firsts.set(fixture.gameweek, kickoff);
    }
  }
  return firsts;
}

function isRescheduledOutlier(fixture: GameweekFixture, firsts: Map<number, number>): boolean {
  if (!fixture.kickoffAt) {
    return false;
  }
  const kickoff = new Date(fixture.kickoffAt).getTime();
  const first = firsts.get(fixture.gameweek);
  if (!Number.isFinite(kickoff) || first === undefined) {
    return false;
  }
  return kickoff - first > GAMEWEEK_OUTLIER_MS;
}

function isSettled(fixture: GameweekFixture, now: number): boolean {
  if (SETTLED_STATUSES.includes(fixture.status)) {
    return true;
  }
  if (!fixture.kickoffAt) {
    return false;
  }
  return new Date(fixture.kickoffAt).getTime() + SETTLE_GRACE_MS <= now;
}

export function currentGameweek(fixtures: GameweekFixture[], now: number = Date.now()): number {
  let latest = GAMEWEEK_MIN;
  const firsts = firstKickoffsByGameweek(fixtures);
  const started = new Set<number>();
  const open = new Set<number>();

  for (const fixture of fixtures) {
    latest = Math.max(latest, fixture.gameweek);
    const first = firsts.get(fixture.gameweek);
    if (first !== undefined && first <= now) {
      started.add(fixture.gameweek);
    }
    if (!isSettled(fixture, now) && !isRescheduledOutlier(fixture, firsts)) {
      open.add(fixture.gameweek);
    }
  }

  let latestOpen: number | null = null;
  for (const gameweek of open) {
    if (started.has(gameweek) && (latestOpen === null || gameweek > latestOpen)) {
      latestOpen = gameweek;
    }
  }
  if (latestOpen !== null) {
    return latestOpen;
  }

  let next: number | null = null;
  for (const [gameweek, first] of firsts) {
    if (first > now && (next === null || gameweek < next)) {
      next = gameweek;
    }
  }
  return next ?? latest;
}

export function formatScore(score: Score): string {
  return `${score.homeScore}\u2013${score.awayScore}`;
}

export function formatPrediction(score: Score): string {
  return winnerFromScore(score) === 'draw'
    ? `Draw ${formatScore(score)}`
    : `Your pick: ${formatScore(score)}`;
}

export function formatKickoffTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return 'TBC';
  }
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours}:${minutes}`;
}

export function formatKickoffDay(iso: string, now: number): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return 'TBC';
  }
  const today = new Date(now);
  const startOfDay = (value: Date) =>
    new Date(value.getFullYear(), value.getMonth(), value.getDate()).getTime();
  const dayDiff = Math.round((startOfDay(date) - startOfDay(today)) / 86_400_000);

  if (dayDiff === 0) {
    return 'Today';
  }
  if (dayDiff === 1) {
    return 'Tomorrow';
  }
  if (dayDiff === -1) {
    return 'Yesterday';
  }
  return `${WEEKDAYS[date.getDay()]} ${date.getDate()} ${MONTHS[date.getMonth()]}`;
}

export type DeadlineInfo = {
  short: string;
  spoken: string;
};

function plural(value: number, unit: string): string {
  return `${value} ${unit}${value === 1 ? '' : 's'}`;
}

export function deadlineInfo(kickoffAt: string, now: number): DeadlineInfo | null {
  const kickoff = new Date(kickoffAt).getTime();
  if (!Number.isFinite(kickoff) || kickoff <= now) {
    return null;
  }

  const remaining = kickoff - now;
  const minutes = Math.floor(remaining / 60_000);

  if (minutes < 1) {
    return { short: 'under 1m', spoken: 'under a minute' };
  }

  const hours = Math.floor(minutes / 60);
  if (hours === 0) {
    return { short: `${minutes}m`, spoken: plural(minutes, 'minute') };
  }

  const days = Math.floor(hours / 24);
  if (days === 0) {
    const restMinutes = minutes % 60;
    return {
      short: restMinutes > 0 ? `${hours}h ${restMinutes}m` : `${hours}h`,
      spoken:
        restMinutes > 0
          ? `${plural(hours, 'hour')} ${plural(restMinutes, 'minute')}`
          : plural(hours, 'hour'),
    };
  }

  const restHours = hours % 24;
  return {
    short: restHours > 0 ? `${days}d ${restHours}h` : `${days}d`,
    spoken:
      restHours > 0 ? `${plural(days, 'day')} ${plural(restHours, 'hour')}` : plural(days, 'day'),
  };
}

export function firstPickableKickoff(
  fixtures: GameweekFixture[],
  now: number = Date.now()
): string | null {
  let earliest = Number.POSITIVE_INFINITY;
  let kickoffAt: string | null = null;

  for (const fixture of fixtures) {
    if (fixture.status !== 'scheduled' || !fixture.kickoffAt) {
      continue;
    }
    const kickoff = new Date(fixture.kickoffAt).getTime();
    if (!Number.isFinite(kickoff) || kickoff <= now || kickoff >= earliest) {
      continue;
    }
    earliest = kickoff;
    kickoffAt = fixture.kickoffAt;
  }

  return kickoffAt;
}

const STOP_WORDS = new Set(['fc', 'afc', 'cf', 'sc', 'ac', 'club', 'the']);

export function teamInitials(value: string): string {
  const words = value
    .split(/[\s.]+/)
    .map((word) => word.trim())
    .filter((word) => word.length > 0 && !STOP_WORDS.has(word.toLowerCase()));

  if (words.length === 0) {
    return value.slice(0, 2).toUpperCase();
  }
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return (words[0][0] + words[1][0]).toUpperCase();
}

const BADGE_COLORS = [
  '#1E4E8C',
  '#8C1E1E',
  '#1E7A4C',
  '#7A4A1E',
  '#5A1E7A',
  '#1E6A7A',
  '#7A1E5A',
  '#3F3F94',
];

export function teamColor(value: string): string {
  let hash = 0;
  for (let index = 0; index < value.length; index += 1) {
    hash = (hash * 31 + value.charCodeAt(index)) >>> 0;
  }
  return BADGE_COLORS[hash % BADGE_COLORS.length];
}
