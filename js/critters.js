// The piece you hunt for changes with the difficulty:
//   Easy: a puppy. Medium: a snake that wants to bite. Hard: a fire dragon.
// All drawn here as small original SVGs, 11 color variants each, so every
// color on the board gets its own critter.

import { COATS, puppyDefs, puppySVG } from './puppy.js';

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  const f = (v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  const r = f((n >> 16) & 255);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

export const CRITTER = { easy: 'puppy', medium: 'snake', hard: 'dragon' };
export const PLURAL = { puppy: 'puppies', snake: 'snakes', dragon: 'dragons' };
export const VARIANTS = 11;

const SNAKES = [
  { body: '#6cc36a', belly: '#e9f5b8', spot: '#3f8f45', eye: '#ffd84a' }, // green
  { body: '#a7d84c', belly: '#f4f9c8', spot: '#6f9e22', eye: '#ff9f43' }, // lime
  { body: '#3fb8a8', belly: '#d6f4e8', spot: '#24806f', eye: '#ffe066' }, // teal
  { body: '#9b6fd6', belly: '#eadcff', spot: '#6a44a8', eye: '#ffd84a' }, // purple
  { body: '#e2575b', belly: '#ffe0c7', spot: '#a83236', eye: '#ffe066' }, // red
  { body: '#f0953e', belly: '#ffeccc', spot: '#b5621c', eye: '#7be07b' }, // orange
  { body: '#f2cf3d', belly: '#fff6c9', spot: '#b8922a', eye: '#4fb3ff' }, // yellow
  { body: '#4f97e0', belly: '#d9ecff', spot: '#2c63a8', eye: '#ffd84a' }, // blue
  { body: '#e979ad', belly: '#ffe3f0', spot: '#b44a7d', eye: '#7be07b' }, // pink
  { body: '#9a7350', belly: '#f0dcc2', spot: '#634529', eye: '#ffd84a' }, // brown
  { body: '#4b4a57', belly: '#d8d6e0', spot: '#2b2a33', eye: '#ff6b6b' }, // black
];

const DRAGONS = [
  { skin: '#e2474b', belly: '#ffd7a8', wing: '#a92a33', horn: '#fff1d6' }, // red
  { skin: '#3fae6a', belly: '#e9f7b9', wing: '#257a49', horn: '#fff1d6' }, // green
  { skin: '#4b8fe0', belly: '#d8ecff', wing: '#2b5ea8', horn: '#fff1d6' }, // blue
  { skin: '#9a62d8', belly: '#f1dcff', wing: '#6a3ca8', horn: '#ffe9a8' }, // purple
  { skin: '#f08a32', belly: '#fff0c9', wing: '#b85b18', horn: '#fff6e0' }, // orange
  { skin: '#2fb2a6', belly: '#d6f6ec', wing: '#1d7c73', horn: '#fff1d6' }, // teal
  { skin: '#e5b52f', belly: '#fff6c9', wing: '#ad7e17', horn: '#ffffff' }, // gold
  { skin: '#5a5868', belly: '#e0d6cc', wing: '#36343f', horn: '#ffd27a' }, // black
  { skin: '#e872a6', belly: '#ffe2ef', wing: '#b0467a', horn: '#fff1d6' }, // pink
  { skin: '#a7b8c8', belly: '#f4f7fb', wing: '#6c7f93', horn: '#fff1d6' }, // silver
  { skin: '#8fc23b', belly: '#f2f9cc', wing: '#5f8a1f', horn: '#fff1d6' }, // lime
];

export function critterDefs() {
  let s = puppyDefs().replace('</defs></svg>', '');
  SNAKES.forEach((c, i) => {
    s +=
      `<radialGradient id="sf${i}" cx="38%" cy="30%" r="75%">` +
      `<stop offset="0" stop-color="#ffffff" stop-opacity="0.45"/>` +
      `<stop offset="0.35" stop-color="${c.body}"/>` +
      `<stop offset="1" stop-color="${shade(c.body, -0.2)}"/></radialGradient>`;
  });
  DRAGONS.forEach((c, i) => {
    s +=
      `<radialGradient id="df${i}" cx="38%" cy="30%" r="75%">` +
      `<stop offset="0" stop-color="#ffffff" stop-opacity="0.45"/>` +
      `<stop offset="0.35" stop-color="${c.skin}"/>` +
      `<stop offset="1" stop-color="${shade(c.skin, -0.2)}"/></radialGradient>`;
  });
  s +=
    '<linearGradient id="fireg" x1="0" y1="0" x2="0" y2="1">' +
    '<stop offset="0" stop-color="#ffe066"/><stop offset="0.45" stop-color="#ff9a2e"/><stop offset="1" stop-color="#ff3b2f"/></linearGradient>' +
    '<radialGradient id="fireglow" cx="50%" cy="50%" r="50%">' +
    '<stop offset="0" stop-color="#fff3b0" stop-opacity="1"/><stop offset="0.45" stop-color="#ffb13b" stop-opacity="0.9"/>' +
    '<stop offset="1" stop-color="#ff4a2b" stop-opacity="0"/></radialGradient>';
  return s + '</defs></svg>';
}

const pick = (list, i) => ((i % list.length) + list.length) % list.length;
const DARK = '#2b2430';

// A coiled snake looking at you, mouth open, fangs out, tongue flicking.
export function snakeSVG(i, cls = 'pup') {
  const k = pick(SNAKES, i);
  const c = SNAKES[k];
  const f = `url(#sf${k})`;
  const edge = shade(c.body, -0.28);
  return (
    `<svg class="${cls} snake" viewBox="0 0 100 100" aria-hidden="true">` +
    `<ellipse cx="50" cy="88" rx="30" ry="4.5" fill="#000" opacity="0.14"/>` +
    // two coils
    `<ellipse cx="50" cy="78" rx="33" ry="10" fill="${f}" stroke="${edge}" stroke-width="1.2"/>` +
    `<path d="M22 78 Q50 70 78 78" fill="none" stroke="${c.belly}" stroke-width="2.2" opacity="0.55"/>` +
    `<ellipse cx="50" cy="70" rx="25" ry="8.5" fill="${f}" stroke="${edge}" stroke-width="1.2"/>` +
    `<circle cx="34" cy="78" r="2.4" fill="${c.spot}"/><circle cx="68" cy="79" r="2.6" fill="${c.spot}"/>` +
    `<circle cx="38" cy="70" r="2" fill="${c.spot}"/><circle cx="64" cy="70" r="2" fill="${c.spot}"/>` +
    // neck rising from the coils, with a light belly
    `<g class="snk">` +
    `<path d="M40 52 Q38 64 42 72 L58 72 Q62 64 60 52Z" fill="${f}"/>` +
    `<path d="M45 56 Q44 64 46 71 L54 71 Q56 64 55 56Z" fill="${c.belly}" opacity="0.85"/>` +
    // head
    `<path d="M24 37 C24 19 37 13 50 13 C63 13 76 19 76 37 C76 50 65 58 50 58 C35 58 24 50 24 37Z" fill="${f}"/>` +
    `<path d="M44 20 L50 26 L56 20 L50 15Z" fill="${c.spot}" opacity="0.9"/>` +
    `<circle cx="30" cy="44" r="1.8" fill="${c.spot}"/><circle cx="70" cy="44" r="1.8" fill="${c.spot}"/>` +
    // eyes: slit pupils and cheeky brows
    `<circle cx="39" cy="33" r="6" fill="${c.eye}" stroke="${DARK}" stroke-width="1"/>` +
    `<circle cx="61" cy="33" r="6" fill="${c.eye}" stroke="${DARK}" stroke-width="1"/>` +
    `<ellipse cx="39.5" cy="33.5" rx="1.6" ry="4.4" fill="${DARK}"/><ellipse cx="60.5" cy="33.5" rx="1.6" ry="4.4" fill="${DARK}"/>` +
    `<circle cx="37" cy="31" r="1.5" fill="#fff"/><circle cx="59" cy="31" r="1.5" fill="#fff"/>` +
    `<path d="M31 25 L45 28.5 M69 25 L55 28.5" stroke="${DARK}" stroke-width="2.4" stroke-linecap="round"/>` +
    `<circle cx="46.5" cy="41" r="1.1" fill="${DARK}"/><circle cx="53.5" cy="41" r="1.1" fill="${DARK}"/>` +
    // open mouth, two fangs, forked tongue
    `<path d="M36 45 Q50 63 64 45 Q50 50 36 45Z" fill="#7a1f2b"/>` +
    `<path d="M40.5 46.6 L43 54 L45.5 47.8Z M59.5 46.6 L57 54 L54.5 47.8Z" fill="#ffffff"/>` +
    `<g class="tongue"><path d="M50 52 L50 63 M50 63 L46 68 M50 63 L54 68" fill="none" stroke="#ff4f70" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></g>` +
    `</g>` +
    `</svg>`
  );
}

// A small dragon with horns and wings. Its fire is hidden until it breathes.
export function dragonSVG(i, cls = 'pup') {
  const k = pick(DRAGONS, i);
  const c = DRAGONS[k];
  const f = `url(#df${k})`;
  const wingDark = shade(c.wing, -0.15);
  return (
    `<svg class="${cls} dragon" viewBox="0 0 100 100" aria-hidden="true">` +
    `<ellipse cx="50" cy="88" rx="24" ry="4.5" fill="#000" opacity="0.14"/>` +
    // wings behind the head
    `<path d="M30 46 Q12 26 3 40 Q10 42 8 52 Q15 50 15 59 Q21 53 24 61 Q26 53 32 54Z" fill="${c.wing}"/>` +
    `<path d="M70 46 Q88 26 97 40 Q90 42 92 52 Q85 50 85 59 Q79 53 76 61 Q74 53 68 54Z" fill="${c.wing}"/>` +
    `<path d="M30 47 L8 41 M30 49 L13 52 M30 51 L21 58 M70 47 L92 41 M70 49 L87 52 M70 51 L79 58" stroke="${wingDark}" stroke-width="1.3" stroke-linecap="round"/>` +
    // horns and crest
    `<path d="M34 30 Q23 20 26 6 Q35 16 42 26Z" fill="${c.horn}" stroke="${shade(c.horn, -0.25)}" stroke-width="1"/>` +
    `<path d="M66 30 Q77 20 74 6 Q65 16 58 26Z" fill="${c.horn}" stroke="${shade(c.horn, -0.25)}" stroke-width="1"/>` +
    `<path d="M45 26 L50 16 L55 26Z" fill="${c.wing}"/>` +
    // head, ear frills, snout
    `<path d="M27 38 L19 31 L27 47Z M73 38 L81 31 L73 47Z" fill="${c.wing}"/>` +
    `<ellipse cx="50" cy="48" rx="25" ry="23" fill="${f}"/>` +
    `<ellipse cx="50" cy="63" rx="17.5" ry="12" fill="${c.belly}"/>` +
    `<ellipse cx="50" cy="60" rx="12" ry="5" fill="#ffffff" opacity="0.3"/>` +
    // fierce eyes
    `<circle cx="39" cy="45" r="5.2" fill="${DARK}"/><circle cx="61" cy="45" r="5.2" fill="${DARK}"/>` +
    `<circle cx="40.8" cy="43.2" r="1.8" fill="#fff"/><circle cx="62.8" cy="43.2" r="1.8" fill="#fff"/>` +
    `<path d="M32 37.5 L45 41 M68 37.5 L55 41" stroke="${DARK}" stroke-width="2.6" stroke-linecap="round"/>` +
    `<circle cx="31" cy="54" r="3.6" fill="#ff8fa3" opacity="0.35"/><circle cx="69" cy="54" r="3.6" fill="#ff8fa3" opacity="0.35"/>` +
    // nostrils with a wisp of smoke
    `<ellipse cx="45" cy="58" rx="1.7" ry="1.2" fill="${DARK}"/><ellipse cx="55" cy="58" rx="1.7" ry="1.2" fill="${DARK}"/>` +
    // grin with little fangs
    `<path d="M40 66 Q50 74 60 66" fill="none" stroke="${DARK}" stroke-width="2" stroke-linecap="round"/>` +
    `<path d="M43 67.6 L44.5 71.5 L46 69.2Z M57 67.6 L55.5 71.5 L54 69.2Z" fill="#ffffff"/>` +
    // fire, shown only while it breathes
    `<g class="fire">` +
    `<path d="M50 69 C38 76 33 88 41 99 C41 91 45 89 47 85 C48 91 52 91 53 85 C55 89 59 91 59 99 C67 88 62 76 50 69Z" fill="url(#fireg)"/>` +
    `<path d="M50 74 C44 80 43 88 47 94 C48 89 50 88 50 86 C51 88 52 89 53 94 C57 88 56 80 50 74Z" fill="#fff3a0"/>` +
    `</g>` +
    `</svg>`
  );
}

export function critterSVG(kind, i, cls = 'pup') {
  if (kind === 'snake') return snakeSVG(i, cls);
  if (kind === 'dragon') return dragonSVG(i, cls);
  return puppySVG(i, cls);
}

// Flames that ring the square when a dragon is found.
export function fireRingSVG() {
  let s = '<svg class="ring" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="46" fill="url(#fireglow)"/>';
  for (let a = 0; a < 8; a++) {
    const deg = a * 45 + 22.5;
    s +=
      `<g transform="rotate(${deg} 50 50)"><path d="M50 2 C43 10 42 18 46 24 C47 20 49 19 50 16 C51 19 53 20 54 24 C58 18 57 10 50 2Z" fill="url(#fireg)"/></g>`;
  }
  return s + '</svg>';
}

export { COATS };
