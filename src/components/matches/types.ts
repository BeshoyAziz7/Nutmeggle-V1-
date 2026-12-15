export type MatchStatus = 'scheduled' | 'live' | 'finished' | 'postponed' | 'cancelled';

export type Winner = 'home' | 'away' | 'draw';

export type Score = {
  homeScore: number;
  awayScore: number;
};

export type Prediction = Score;

export type Fixture = {
  id: string;
  gameweek: number;
  homeTeam: string;
  awayTeam: string;
  homeShort?: string | null;
  awayShort?: string | null;
  homeCrest?: string | null;
  awayCrest?: string | null;
  homeColor?: string | null;
  awayColor?: string | null;
  kickoffAt: string;
  status: MatchStatus;
  prediction: Prediction | null;
  actualScore: Score | null;
  points: 0 | 1 | 2 | null;
};

export type CardState =
  | 'scheduled'
  | 'picked'
  | 'locked'
  | 'gameweek-locked'
  | 'live'
  | 'finished'
  | 'postponed'
  | 'cancelled';
