const CLUB_COLOURS: Record<string, string> = {
  arsenal: '#EF0107',
  'aston villa': '#670E36',
  bournemouth: '#DA291C',
  brentford: '#E30613',
  brighton: '#0057B8',
  'brighton and hove albion': '#0057B8',
  burnley: '#6C1D45',
  chelsea: '#034694',
  coventry: '#78D0F3',
  'coventry city': '#78D0F3',
  'crystal palace': '#1B458F',
  palace: '#1B458F',
  everton: '#003399',
  fulham: '#5A5A5A',
  hull: '#F5A12D',
  'hull city': '#F5A12D',
  ipswich: '#3A64A3',
  'ipswich town': '#3A64A3',
  leeds: '#1D428A',
  'leeds united': '#1D428A',
  liverpool: '#C8102E',
  'man city': '#6CABDD',
  'manchester city': '#6CABDD',
  'man united': '#DA291C',
  'manchester united': '#DA291C',
  newcastle: '#4B4B4B',
  'newcastle united': '#4B4B4B',
  'nott m forest': '#DD0000',
  'nottingham forest': '#DD0000',
  sunderland: '#EB172B',
  spurs: '#132257',
  tottenham: '#132257',
  'tottenham hotspur': '#132257',
  'west ham': '#7A263A',
  'west ham united': '#7A263A',
  wolves: '#FDB913',
  'wolverhampton wanderers': '#FDB913',
};

function normalise(value: string): string {
  return value
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/\b(fc|afc|cf|sc|ac|club)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function clubColor(...names: (string | null | undefined)[]): string | null {
  for (const name of names) {
    if (!name) {
      continue;
    }
    const color = CLUB_COLOURS[normalise(name)];
    if (color) {
      return color;
    }
  }
  return null;
}
