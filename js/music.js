// Four short, gentle piano pieces written for Puppydoku. They loop softly
// behind the game, a different one each level. Each bar is a chord, played
// as a slow broken chord, with a simple tune on top.

const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
export function midi(name) {
  const m = /^([A-G])(#|b)?(-?\d)$/.exec(name);
  if (!m) throw new Error('bad note ' + name);
  return 12 * (Number(m[3]) + 1) + PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
}

// bass note, then four chord notes for the broken chord
export const CHORDS = {
  C: [48, 55, 60, 64, 67],
  G: [43, 55, 59, 62, 67],
  Am: [45, 57, 60, 64, 69],
  F: [41, 57, 60, 65, 69],
  Em: [40, 55, 59, 64, 67],
  Dm: [38, 57, 62, 65, 69],
  D: [38, 57, 62, 66, 69],
  Bm: [47, 54, 59, 62, 66],
  A: [45, 57, 61, 64, 69],
  'F#m': [42, 54, 57, 61, 66],
  Bb: [46, 53, 58, 62, 65],
  Gm: [43, 55, 58, 62, 67],
};

// Pattern: what plays on each eighth note of a bar, as indexes into the chord
// (0 = bass). An array plays notes together; null is a rest.
function piece(name, bpm, pattern, bars) {
  const rows = bars
    .trim()
    .split('\n')
    .map((l) => l.trim())
    .filter(Boolean)
    .map((l) => {
      const [chord, tune] = l.split(':');
      const tokens = tune.trim().split(/\s+/);
      if (tokens.length !== pattern.length) throw new Error(name + ': bar length ' + l);
      return { chord: chord.trim(), tune: tokens.map((t) => (t === '-' ? null : midi(t))) };
    });
  for (const r of rows) if (!CHORDS[r.chord]) throw new Error(name + ': chord ' + r.chord);
  return { name, bpm, pattern, bars: rows };
}

export const TRACKS = [
  piece(
    'Sunny Porch',
    70,
    [0, 1, 2, 3, 4, 3, 2, 1],
    `
    C: E5 - - D5 C5 - D5 -
    G: D5 - - - B4 - - -
    Am: C5 - - E5 A5 - G5 -
    F: F5 - E5 - C5 - - -
    C: E5 - - D5 C5 - G5 -
    G: G5 - F5 - D5 - - -
    F: C5 - D5 - E5 - F5 -
    C: E5 - - - - - - -
    Am: A4 - C5 - E5 - - -
    Em: G5 - - E5 B4 - - -
    F: A4 - C5 - F5 - E5 -
    C: E5 - - - G4 - - -
    Dm: F5 - - E5 D5 - A4 -
    G: B4 - D5 - G5 - F5 -
    C: E5 - D5 - C5 - - -
    C: - - - - - - - -
    `
  ),
  piece(
    'Nap Time',
    80,
    [0, null, [2, 3], null, [2, 3], 1],
    `
    F: A4 - - - C5 -
    Dm: D5 - - - A4 -
    Bb: D5 - C5 - Bb4 -
    C: G4 - - - - -
    F: A4 - - - C5 -
    Am: E5 - - - C5 -
    Bb: D5 - F5 - D5 -
    C: C5 - - - - -
    Dm: F5 - - - D5 -
    Am: E5 - - - C5 -
    Bb: D5 - C5 - Bb4 -
    F: A4 - - - - -
    Gm: Bb4 - D5 - G5 -
    C: E5 - - - C5 -
    F: F5 - - - - -
    F: - - - - - -
    `
  ),
  piece(
    'Puddle Walk',
    76,
    [0, 1, 3, 2, 4, 2, 3, 1],
    `
    G: B4 - D5 - G5 - - -
    D: F#5 - - - D5 - - -
    Em: E5 - G5 - E5 - D5 -
    C: C5 - - - E5 - - -
    G: D5 - B4 - G4 - B4 -
    D: A4 - - - D5 - - -
    C: E5 - D5 - C5 - B4 -
    D: A4 - - - - - - -
    Em: G4 - B4 - E5 - - -
    C: E5 - D5 - C5 - - -
    G: B4 - D5 - G5 - - -
    D: F#5 - E5 - D5 - - -
    C: E5 - - - G5 - - -
    D: F#5 - - - A5 - - -
    G: G5 - - - D5 - B4 -
    G: G4 - - - - - - -
    `
  ),
  piece(
    'Evening Lamp',
    64,
    [0, 2, 3, 4, 3, 2, 1, 2],
    `
    D: F#5 - - - A4 - - -
    Bm: B4 - D5 - F#5 - - -
    G: G5 - F#5 - D5 - - -
    A: E5 - - - - - C#5 -
    D: D5 - F#5 - A5 - - -
    F#m: A5 - F#5 - C#5 - - -
    G: B4 - D5 - G5 - F#5 -
    A: E5 - - - - - - -
    Bm: D5 - - - F#5 - - -
    G: G5 - - - B4 - D5 -
    D: A4 - - - F#5 - - -
    A: E5 - C#5 - A4 - - -
    G: B4 - D5 - G5 - - -
    A: A5 - G5 - E5 - C#5 -
    D: D5 - - - - - - -
    D: - - - - - - - -
    `
  ),
];

export function trackFor(level) {
  return (((level - 1) % TRACKS.length) + TRACKS.length) % TRACKS.length;
}
