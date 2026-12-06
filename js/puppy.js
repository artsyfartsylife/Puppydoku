// Original puppy faces, drawn as small SVGs. Ten coats, one per color on
// the board, so each color gets its own puppy. Soft shading (a light spot on
// the head and a shadow under the chin) gives a slightly 3D look.

export const COATS = [
  { name: 'Biscuit', fur: '#f2c27b', ear: '#c98a4b', muzzle: '#fde9c9' },
  { name: 'Snowball', fur: '#fbf6ec', ear: '#e3c7a0', muzzle: '#ffffff' },
  { name: 'Cocoa', fur: '#ad7651', ear: '#6f442c', muzzle: '#e8c7a6' },
  { name: 'Misty', fur: '#bcc3cf', ear: '#6f7788', muzzle: '#f5f5f7' },
  { name: 'Oreo', fur: '#fdfdfd', ear: '#34333a', muzzle: '#ffffff', patch: '#34333a' },
  { name: 'Rusty', fur: '#e39d5d', ear: '#a95c2d', muzzle: '#f9dfc4' },
  { name: 'Dot', fur: '#ffffff', ear: '#3b3b42', muzzle: '#ffffff', spots: '#3b3b42' },
  { name: 'Bandit', fur: '#f4dbb4', ear: '#8c5a2c', muzzle: '#fffaf0', cap: '#8c5a2c' },
  { name: 'Maple', fur: '#d8b18a', ear: '#9b6a45', muzzle: '#f3e3d0' },
  { name: 'Smokey', fur: '#67616f', ear: '#3d3944', muzzle: '#d9d0ca' },
  { name: 'Peanut', fur: '#e8cf9a', ear: '#b38b4a', muzzle: '#fbf1dc' },
];

// Gradients shared by every puppy of a coat. Put once into the page.
export function puppyDefs() {
  let s = '<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>';
  COATS.forEach((c, i) => {
    s +=
      `<radialGradient id="pf${i}" cx="38%" cy="30%" r="75%">` +
      `<stop offset="0" stop-color="#ffffff" stop-opacity="0.45"/>` +
      `<stop offset="0.35" stop-color="${c.fur}"/>` +
      `<stop offset="1" stop-color="${shade(c.fur, -0.16)}"/></radialGradient>` +
      `<linearGradient id="pe${i}" x1="0" y1="0" x2="0" y2="1">` +
      `<stop offset="0" stop-color="${shade(c.ear, 0.12)}"/><stop offset="1" stop-color="${shade(c.ear, -0.12)}"/></linearGradient>`;
  });
  s += '</defs></svg>';
  return s;
}

function shade(hex, k) {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  const f = (v) => Math.max(0, Math.min(255, Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k)));
  r = f(r);
  g = f(g);
  b = f(b);
  return '#' + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}

// One puppy face. i picks the coat.
export function puppySVG(i, cls = 'pup') {
  const k = ((i % COATS.length) + COATS.length) % COATS.length;
  const c = COATS[k];
  const dark = '#2b2430';
  let extra = '';
  if (c.patch) extra += `<ellipse cx="62" cy="47" rx="10" ry="9" fill="${c.patch}" opacity="0.92"/>`;
  if (c.spots)
    extra +=
      `<circle cx="34" cy="36" r="3.4" fill="${c.spots}"/><circle cx="66" cy="33" r="2.6" fill="${c.spots}"/>` +
      `<circle cx="55" cy="30" r="2" fill="${c.spots}"/><circle cx="29" cy="60" r="2.4" fill="${c.spots}"/>` +
      `<circle cx="72" cy="62" r="3" fill="${c.spots}"/>`;
  if (c.cap) extra += `<path d="M30 40 Q50 18 70 40 Q60 34 50 44 Q40 34 30 40Z" fill="${c.cap}" opacity="0.9"/>`;
  return (
    `<svg class="${cls}" viewBox="0 0 100 100" aria-hidden="true">` +
    // shadow under the head
    `<ellipse cx="50" cy="85" rx="22" ry="4.5" fill="#000" opacity="0.14"/>` +
    // ears, flopping down behind the head
    `<path d="M24 30 C10 30 6 52 12 68 C15 76 24 74 26 66 C28 56 30 44 33 36Z" fill="url(#pe${k})"/>` +
    `<path d="M76 30 C90 30 94 52 88 68 C85 76 76 74 74 66 C72 56 70 44 67 36Z" fill="url(#pe${k})"/>` +
    // head
    `<ellipse cx="50" cy="52" rx="28" ry="30" fill="url(#pf${k})"/>` +
    extra +
    // muzzle
    `<ellipse cx="50" cy="66" rx="15" ry="11.5" fill="${c.muzzle}"/>` +
    // eyes with a sparkle
    `<circle cx="39" cy="50" r="4.6" fill="${dark}"/><circle cx="61" cy="50" r="4.6" fill="${dark}"/>` +
    `<circle cx="40.6" cy="48.3" r="1.6" fill="#fff"/><circle cx="62.6" cy="48.3" r="1.6" fill="#fff"/>` +
    // cheeks
    `<circle cx="32" cy="62" r="4" fill="#ff8fa3" opacity="0.35"/><circle cx="68" cy="62" r="4" fill="#ff8fa3" opacity="0.35"/>` +
    // nose and smile
    `<path d="M44.5 59.5 Q50 56.5 55.5 59.5 Q53 64.5 50 65 Q47 64.5 44.5 59.5Z" fill="${dark}"/>` +
    `<ellipse cx="48.3" cy="59.2" rx="1.8" ry="1" fill="#fff" opacity="0.5"/>` +
    `<path d="M50 65 L50 68 M43.5 68 Q47 72 50 68 Q53 72 56.5 68" fill="none" stroke="${dark}" stroke-width="1.8" stroke-linecap="round"/>` +
    `<path d="M47.5 70.5 Q50 77 52.5 70.5Z" fill="#ff7b93"/>` +
    `</svg>`
  );
}
