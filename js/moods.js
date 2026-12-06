// Music for Medium (snakes) and Hard (dragons), written for Puppydoku.
// Easy keeps the soft piano pieces in music.js.
//
// Medium: slow, eerie pieces on the recorded grand piano, with a glockenspiel
// slowed down like an old music box, bowed vibraphone, bells, a gong, a bowed
// wine glass and a bowed cymbal.
// Hard: dark heavy metal. Recorded guitar strings through an amp and speaker
// cabinet (made into a power chord with a low bass under it), and a recorded
// drum kit.
//
// Each bar lists its parts as one token per step: a note name starts a note,
// '-' holds it, '.' is a rest. For drums 'x' is a hit and 'X' a harder one.
// In a 'riff' part a note is palm muted; a note ending in '!' rings open.

import { midi } from './music.js';

// Sample files in sounds/, the note each one plays at its own speed, and how
// much to turn it down (the files are much louder than the piano notes).
export const INSTRUMENTS = {
  glock: { file: 's_glock', root: 79, gain: 0.25 },
  vibe: { file: 's_vibe', root: 64, gain: 0.25 },
  vibe2: { file: 's_vibe2', root: 74, gain: 0.25 },
  bell: { file: 's_bell', root: 72, gain: 0.25 },
  gong: { file: 's_gong', gain: 0.25 },
  glass: { file: 's_glass', root: 75, gain: 0.25 },
  bowcym: { file: 's_bowcym', gain: 0.25 },
  gtr: { file: 'm_gtr', root: 40, choke: true, gain: 0.24 },
  mute: { file: 'm_mute', root: 40, choke: true, gain: 0.24 },
  kick: { file: 'm_kick', gain: 0.24 },
  snare: { file: 'm_snare', gain: 0.24 },
  hat: { file: 'm_hat', gain: 0.24 },
  crash: { file: 'm_crash', gain: 0.24 },
  tom: { file: 'm_tom', root: 45, gain: 0.24 },
};

export const KITS = {
  medium: ['glock', 'vibe', 'vibe2', 'bell', 'gong', 'glass', 'bowcym'],
  hard: ['gtr', 'mute', 'kick', 'snare', 'hat', 'crash', 'tom'],
};

// How loud each style's music is overall.
export const LEVEL = { easy: 0.5, medium: 0.62, hard: 0.36 };

const DRUM = { x: 1, X: 1.35 };

function parse(line, steps, where) {
  const t = line.trim().split(/\s+/);
  if (t.length !== steps) throw new Error(where + ': expected ' + steps + ' steps, got ' + t.length);
  return t;
}

// Turn one part's tokens into notes: [step, instrument, midi|null, volume, steps held]
function notes(tokens, inst, vol) {
  const out = [];
  tokens.forEach((tok, i) => {
    if (tok === '.' || tok === '-') return;
    let len = 1;
    while (i + len < tokens.length && tokens[i + len] === '-') len++;
    if (DRUM[tok]) {
      out.push([i, inst, null, vol * DRUM[tok], len]);
      return;
    }
    let name = tok;
    let use = inst;
    if (inst === 'riff') {
      use = name.endsWith('!') ? 'gtr' : 'mute';
      name = name.replace('!', '');
    }
    out.push([i, use, midi(name), vol, len]);
  });
  return out;
}

function song(name, bpm, perBeat, steps, parts, chord, bars) {
  const rows = bars.map((b, n) => {
    const ev = [];
    for (const key of Object.keys(b)) {
      if (key === 'chord') continue;
      const [inst, vol] = parts[key] || [];
      if (!inst) throw new Error(name + ': unknown part ' + key);
      ev.push(...notes(parse(b[key], steps, name + ' bar ' + (n + 1) + ' ' + key), inst, vol));
    }
    ev.sort((a, b2) => a[0] - b2[0]);
    return { chord: b.chord || chord, ev };
  });
  return { name, bpm, perBeat, steps, bars: rows };
}

// Repeat a bar's parts with some of them swapped out.
const with_ = (base, more) => Object.assign({}, base, more);

// ---- Medium: eerie -------------------------------------------------------

const AM = [45, 57, 60, 64, 69];
const DM = [50, 57, 62, 65, 69];
const EM = [40, 55, 59, 64, 67];
const FM = [41, 57, 60, 65, 69];

const MED_PARTS = {
  lo: ['piano', 0.15],
  hi: ['piano', 0.17],
  box: ['glock', 0.45],
  vibe: ['vibe', 0.24],
  vibe2: ['vibe2', 0.22],
  bell: ['bell', 0.35],
  gong: ['gong', 0.3],
  glass: ['glass', 0.2],
  bowcym: ['bowcym', 0.35],
};
const R8 = '. . . . . . . .';
const AT0 = (n) => n + ' - - - - - - -';

const HOLLOW = song('Hollow Log', 62, 2, 8, MED_PARTS, AM, [
  { lo: 'A2 E3 A3 Bb3 A3 E3 C4 E3', box: 'E5 - - - F5 - E5 -', vibe: AT0('A3'), gong: 'x . . . . . . .' },
  { lo: 'Bb2 F3 Bb3 D4 Bb3 F3 D4 F3', box: 'D5 - - - - - - -' },
  { lo: 'A2 E3 A3 Bb3 A3 E3 C4 E3', box: 'C5 - D5 - E5 - - -' },
  { lo: 'A2 E3 A3 C#4 A3 E3 C#4 E3', box: 'C#5 - - - - - Bb4 -' },
  { lo: 'D3 A3 D4 F4 D4 A3 F4 A3', box: 'A4 - - - D5 - F5 -', vibe2: AT0('D4'), chord: DM },
  { lo: 'Bb2 F3 Bb3 D4 Bb3 F3 D4 F3', box: 'E5 - - - D5 - - -' },
  { lo: 'E2 E3 G#3 D4 G#3 E3 D4 E3', box: 'G#4 - - - B4 - D5 -', chord: EM },
  { lo: 'A2 E3 A3 C#4 A3 E3 C#4 E3', box: 'C#5 - - - - - - -', bell: 'x . . . . . . .' },
  { lo: 'A2 E3 A3 Bb3 A3 E3 C4 E3', box: 'A5 - - - G5 - F5 -', vibe: AT0('A3') },
  { lo: 'Bb2 F3 Bb3 D4 Bb3 F3 D4 F3', box: 'E5 - - - F5 - - -' },
  { lo: 'G2 D3 G3 Bb3 G3 D3 Bb3 D3', box: 'D5 - - - Bb4 - G4 -', bowcym: 'x . . . . . . .' },
  { lo: 'A2 E3 A3 C#4 A3 E3 C#4 E3', box: 'A4 - - - - - - -' },
  { lo: 'D3 A3 D4 F4 D4 A3 F4 A3', box: 'F5 - E5 - D5 - - -', vibe2: AT0('D4'), chord: DM },
  { lo: 'Bb2 F3 Bb3 D4 Bb3 F3 D4 F3', box: 'D5 - - - - - - -' },
  { lo: 'E2 E3 G#3 D4 G#3 E3 D4 E3', box: 'G#4 - B4 - D5 - F5 -', chord: EM },
  { lo: 'A2 E3 A3 C4 A3 E3 A3 . ', box: 'E5 - - - - - - -', bell: 'x . . . . . . .' },
]);

const STAIRS = song('Creaky Stairs', 56, 2, 8, MED_PARTS, DM, [
  { lo: 'D3 . A3 D4 F4 D4 A3 D4', box: 'A5 - - - G#5 - A5 -', vibe2: AT0('D4'), gong: 'x . . . . . . .' },
  { lo: 'C#3 . A3 D4 F4 D4 A3 D4', box: 'F5 - - - E5 - - -' },
  { lo: 'C3 . A3 D4 F4 D4 A3 D4', box: 'D5 - - - E5 - F5 -' },
  { lo: 'B2 . A3 D4 F4 D4 A3 D4', box: 'F5 - - - - - - -' },
  { lo: 'Bb2 . Bb3 D4 F4 D4 Bb3 D4', box: 'F5 - E5 - D5 - - -', glass: AT0('A4') },
  { lo: 'A2 . A3 C#4 E4 C#4 A3 C#4', box: 'C#5 - - - E5 - - -', chord: AM },
  { lo: 'D3 . A3 D4 F4 D4 A3 D4', box: 'D5 - - - - - - -' },
  { lo: 'A2 . G3 C#4 E4 C#4 G3 C#4', box: '. . . . E5 - C#5 -', chord: AM },
  { lo: 'D3 . A3 D4 F4 D4 A3 D4', box: 'A5 - - - Bb5 - A5 -', vibe2: AT0('D4'), gong: 'x . . . . . . .' },
  { lo: 'C#3 . A3 D4 F4 D4 A3 D4', box: 'G#5 - - - E5 - - -' },
  { lo: 'C3 . A3 D4 F4 D4 A3 D4', box: 'F5 - - - E5 - D5 -' },
  { lo: 'B2 . A3 D4 F4 D4 A3 D4', box: 'D5 - - - F5 - - -' },
  { lo: 'G2 . Bb3 D4 G4 D4 Bb3 D4', box: 'Bb5 - - - A5 - G5 -', glass: AT0('A4') },
  { lo: 'A2 . G3 C#4 E4 C#4 G3 C#4', box: 'E5 - - - C#5 - - -', chord: AM },
  { lo: 'D3 . A3 D4 F4 D4 A3 D4', box: 'D5 - - - - - - -' },
  { lo: 'D3 - - - - - - -', box: R8, bell: '. . . . x . . .' },
]);

const THROB = 'E2 - F2 - E2 - F2 -';
const THROB_F = 'F2 - F#2 - F2 - F#2 -';
const CELLAR = song('Cold Cellar', 66, 2, 8, MED_PARTS, EM, [
  { lo: THROB, hi: R8, bowcym: 'x . . . . . . .' },
  { lo: THROB, hi: 'B4 - - - - - F5 -' },
  { lo: THROB, hi: 'E5 - - - D#5 - - -' },
  { lo: THROB, hi: 'C5 - - - B4 - - -' },
  { lo: THROB_F, hi: 'C5 - - - - - F#5 -', gong: 'x . . . . . . .', chord: FM },
  { lo: THROB_F, hi: 'A5 - - - G#5 - - -', chord: FM },
  { lo: THROB, hi: 'G5 - - - F5 - E5 -' },
  { lo: 'E2 - - - - - - -', hi: 'D#5 - - - - - - -', bell: 'x . . . . . . .' },
  { lo: THROB, box: 'B5 - - - - - - -', bowcym: 'x . . . . . . .' },
  { lo: THROB, box: 'C6 - - - B5 - - -', hi: 'E4 - - - - - - -' },
  { lo: THROB, box: 'F5 - - - - - - -', hi: 'B4 - - - - - - -' },
  { lo: THROB, box: 'E5 - - - D#5 - - -' },
  { lo: THROB_F, box: 'C6 - - - B5 - Bb5 -', glass: AT0('E4'), chord: FM },
  { lo: THROB_F, box: 'A5 - - - - - - -', chord: FM },
  { lo: THROB, box: 'G5 - F5 - E5 - - -', hi: 'B4 - - - - - - -' },
  { lo: 'E2 - - - - - - -', box: 'E5 - - - - - - -', bell: 'x . . . . . . .' },
]);

// ---- Hard: heavy metal ----------------------------------------------------

const HARD_PARTS = {
  riff: ['riff', 0.6],
  kick: ['kick', 0.3],
  snare: ['snare', 0.7],
  hat: ['hat', 0.3],
  crash: ['crash', 0.36],
  tom: ['tom', 0.6],
};
const R16 = '. . . . . . . . . . . . . . . .';
const CRASH = 'X . . . . . . . . . . . . . . .';
const BACK = '. . . . x . . . . . . . x . . .';
const HAT8 = 'x . x . x . x . x . x . x . x .';
const HAT4 = 'x . . . x . . . x . . . x . . .';
const GALLOP_K = 'X . x x x . x x x . x x . . . .';
const DOUBLE = 'x x x x x x x x x x x x x x x x';

// Scorched Keep: galloping palm mutes answered by open chords.
const G = (n) => `${n} . ${n} ${n} ${n} . ${n} ${n} ${n} . ${n} ${n}`;
const KEEP_A = { riff: G('E2') + ' F2! - - -', kick: GALLOP_K, snare: BACK, hat: HAT8 };
const KEEP_B = with_(KEEP_A, { riff: G('E2') + ' G2! - F2! -' });
const KEEP_C = with_(KEEP_A, { riff: G('E2') + ' Bb2! - A2! -' });
const KEEP_D = {
  riff: 'E2! - - - - - - - F2! - - - - - - -',
  kick: 'X . . . . . . . X . . . . . . .',
  snare: 'x . . . . . . . x . . . . . . .',
  tom: '. . . . . . . . . . E3 . D3 C3 A2 A2',
};
const KEEP_A5 = with_(KEEP_A, { riff: G('A2') + ' Bb2! - - -' });
const KEEP_C5 = with_(KEEP_A, { riff: G('A2') + ' C3! - B2! -' });
const KEEP_END = {
  riff: 'C3! - - - B2! - - - Bb2! - - - A2! - - -',
  kick: DOUBLE,
  snare: '. . . . . . . . x . . . . . . .',
  hat: HAT4,
};
const KEEP = song('Scorched Keep', 150, 4, 16, HARD_PARTS, EM, [
  with_(KEEP_A, { crash: CRASH }), KEEP_B, KEEP_A, KEEP_C,
  KEEP_A, KEEP_B, KEEP_A, KEEP_D,
  with_(KEEP_A5, { crash: CRASH }), KEEP_A5, KEEP_C5, KEEP_A5,
  with_(KEEP_END, { crash: CRASH }), KEEP_END, KEEP_C, with_(KEEP_D, { crash: CRASH }),
]);

// Ash Wings: fast chugs over double kick.
const C16 = (n, a, b) => `${n} ${n} ${n} ${n} ${n} ${n} ${a} - ${n} ${n} ${n} ${n} ${n} ${n} ${b} -`;
const ASH_A = { riff: C16('E2', 'F2!', 'G2!'), kick: DOUBLE, snare: BACK, hat: HAT4 };
const ASH_B = with_(ASH_A, { riff: 'E2 E2 E2 E2 E2 E2 F2! - E2 E2 E2 E2 Bb2! - A2! -' });
const ASH_C = {
  riff: 'C3! - - - B2! - - - Bb2! - - - A2! - G2! -',
  kick: 'X . . . . . x . x . . . . . x .',
  snare: '. . . . . . . . X . . . . . . .',
  hat: HAT8,
};
const ASH_D = {
  riff: 'E2! - - - - - - - - - - - E2 E2 E2 E2',
  kick: 'X . . . . . . . . . . . x x x x',
  tom: '. . . . E3 . D3 . C3 . A2 . . . . .',
};
const ASH_A5 = with_(ASH_A, { riff: C16('A2', 'Bb2!', 'C3!') });
const ASH_B5 = with_(ASH_A, { riff: 'A2 A2 A2 A2 A2 A2 Bb2! - A2 A2 A2 A2 D3! - C#3! -' });
const ASH = song('Ash Wings', 168, 4, 16, HARD_PARTS, EM, [
  with_(ASH_A, { crash: CRASH }), ASH_B, ASH_A, ASH_B,
  ASH_A, ASH_B, with_(ASH_C, { crash: CRASH }), ASH_D,
  with_(ASH_A5, { crash: CRASH }), ASH_B5, ASH_A5, ASH_B5,
  with_(ASH_A, { crash: CRASH }), ASH_B, with_(ASH_C, { crash: CRASH }), ASH_D,
]);

// Lava Pit: slow and crushing.
const MOLT_K = 'X . . . . . . x X . . . . . . .';
const MOLT_S = '. . . . . . . . X . . . . . . .';
const MOLT = (riff, more) => Object.assign({ riff, kick: MOLT_K, snare: MOLT_S, hat: HAT4 }, more);
const M1 = 'E2! - - - - - - - G2! - - - F2! - - -';
const M2 = 'E2! - - - - - - - Bb2! - - - A2! - - -';
const M3 = 'C3! - - - - - B2! - Bb2! - - - - - A2! -';
const M4 = 'E2 . E2 . E2 E2 E2 . G2! - F2! - E2! - - -';
const FILL = { tom: '. . . . . . . . E3 E3 D3 D3 C3 C3 A2 A2', snare: R16 };
const STAIRS_H = song('Lava Pit', 112, 4, 16, HARD_PARTS, EM, [
  MOLT(M1, { crash: CRASH }), MOLT(M2), MOLT(M3), MOLT(M4),
  MOLT(M1, { crash: CRASH }), MOLT(M2), MOLT(M3), MOLT(M4, FILL),
  MOLT(M1, { crash: CRASH, kick: DOUBLE }), MOLT(M2, { kick: DOUBLE }), MOLT(M3, { kick: DOUBLE }), MOLT(M4),
  MOLT(M1, { crash: CRASH }), MOLT(M2), MOLT(M3), MOLT('E2! - - - - - - - - - - - - - - -', FILL),
]);

export const SONGS = {
  medium: [HOLLOW, STAIRS, CELLAR],
  hard: [KEEP, ASH, STAIRS_H],
};

export function songFor(diff, level) {
  const list = SONGS[diff];
  if (!list) return null;
  const i = (((level - 1) % list.length) + list.length) % list.length;
  return { style: diff, index: i, song: list[i] };
}
