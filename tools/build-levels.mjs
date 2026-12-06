// Builds js/levels.js: 200 levels for each of Easy, Medium and Hard.
// Every level is checked to have exactly one answer, then graded by how much
// reasoning it needs (see js/logic.js), and placed in a difficulty by size and
// grade. Within a difficulty the levels get harder overall but in waves, so a
// tough one is followed by a couple of easier ones.
//
// Run: node tools/build-levels.mjs   (takes a minute or two)

import { writeFileSync } from 'node:fs';
import { mulberry32, hashSeed } from '../js/rng.js';
import { solutions, grade } from '../js/logic.js';

const rnd = mulberry32(hashSeed('puppydoku-levels-v1'));
const ri = (k) => Math.floor(rnd() * k);

// Puppies for the answer: one per row and column, never touching.
function randomAnswer(n) {
  for (;;) {
    const cols = [];
    const used = new Set();
    let ok = true;
    for (let r = 0; r < n && ok; r++) {
      const opts = [];
      for (let c = 0; c < n; c++) if (!used.has(c) && (r === 0 || Math.abs(cols[r - 1] - c) > 1)) opts.push(c);
      if (!opts.length) ok = false;
      else {
        const c = opts[ri(opts.length)];
        cols.push(c);
        used.add(c);
      }
    }
    if (ok) return cols;
  }
}

function neighbors4(n, i) {
  const r = Math.floor(i / n);
  const c = i % n;
  const out = [];
  if (r > 0) out.push(i - n);
  if (r < n - 1) out.push(i + n);
  if (c > 0) out.push(i - 1);
  if (c < n - 1) out.push(i + 1);
  return out;
}

// Grow one color around each puppy until the grid is full. `spread` near 0
// gives even sizes; higher gives some big and some small colors.
function growRegions(n, answer, spread) {
  const reg = new Array(n * n).fill(-1);
  const weight = [];
  for (let g = 0; g < n; g++) {
    reg[g * n + answer[g]] = g;
    weight.push(Math.pow(rnd() + 0.15, spread * 3));
  }
  let left = n * n - n;
  while (left > 0) {
    // pick a color by weight, then a random free cell next to it
    let tot = 0;
    for (const w of weight) tot += w;
    let x = rnd() * tot;
    let g = 0;
    while (g < n - 1 && x > weight[g]) {
      x -= weight[g];
      g++;
    }
    const front = [];
    for (let i = 0; i < n * n; i++) if (reg[i] === g) for (const j of neighbors4(n, i)) if (reg[j] < 0) front.push(j);
    if (!front.length) {
      weight[g] *= 0.3;
      if (weight.every((w) => w < 1e-9)) for (let k = 0; k < n; k++) weight[k] = 1;
      continue;
    }
    reg[front[ri(front.length)]] = g;
    left--;
  }
  return reg;
}

function connectedWithout(n, reg, g, skip) {
  const cells = [];
  for (let i = 0; i < n * n; i++) if (reg[i] === g && i !== skip) cells.push(i);
  if (!cells.length) return false;
  const seen = new Set([cells[0]]);
  const stack = [cells[0]];
  while (stack.length) {
    const i = stack.pop();
    for (const j of neighbors4(n, i)) if (j !== skip && reg[j] === g && !seen.has(j)) {
      seen.add(j);
      stack.push(j);
    }
  }
  return seen.size === cells.length;
}

// Make the answer the only one: while another answer exists, hand one of its
// puppy cells to a neighbouring color, which breaks that other answer.
function makeUnique(n, reg, answer) {
  const seeds = new Set(answer.map((c, r) => r * n + c));
  for (let iter = 0; iter < 60; iter++) {
    const sols = solutions(n, reg, 2);
    const other = sols.find((s) => s.some((c, r) => c !== answer[r]));
    if (!other) return true;
    const cells = other.map((c, r) => r * n + c).filter((i) => !seeds.has(i));
    let moved = false;
    for (const i of cells.sort(() => rnd() - 0.5)) {
      const from = reg[i];
      const to = neighbors4(n, i).map((j) => reg[j]).filter((g) => g !== from);
      if (!to.length || !connectedWithout(n, reg, from, i)) continue;
      reg[i] = to[ri(to.length)];
      moved = true;
      break;
    }
    if (!moved) return false;
  }
  return false;
}

function makePuzzle(n, spread) {
  for (;;) {
    const answer = randomAnswer(n);
    const reg = growRegions(n, answer, spread);
    if (!makeUnique(n, reg, answer)) continue;
    const g = grade(n, reg);
    if (!g.ok) continue;
    return { n, reg, answer, g };
  }
}

const enc = (reg) => reg.map((g) => g.toString(36)).join('');

// Each band: size, how many levels, which grades fit, and a target range.
const BANDS = {
  easy: [
    { n: 5, count: 40, fit: (g) => g.max === 1 },
    { n: 6, count: 70, fit: (g) => g.max <= 2 && g.used[2] <= 2 },
    { n: 7, count: 90, fit: (g) => g.max <= 2 && g.used[2] <= 4 },
  ],
  medium: [
    { n: 7, count: 50, fit: (g) => g.max === 3 || (g.max === 2 && g.used[2] >= 4) },
    { n: 8, count: 150, fit: (g) => g.max >= 2 && g.max <= 3 && (g.max === 3 || g.used[2] >= 5) },
  ],
  hard: [
    { n: 8, count: 30, fit: (g) => g.max >= 4 },
    { n: 9, count: 110, fit: (g) => g.max >= 3 && (g.max >= 4 || g.used[3] >= 2) },
    { n: 10, count: 60, fit: (g) => g.max >= 3 && (g.max >= 4 || g.used[3] >= 2) },
  ],
};

const pool = new Map(); // key n -> list
const seen = new Set();
function fill(band, need) {
  const got = [];
  const t0 = Date.now();
  let tries = 0;
  while (got.length < need) {
    tries++;
    const spread = rnd() * (band.n <= 6 ? 1.6 : 1.0);
    const p = makePuzzle(band.n, spread);
    const key = enc(p.reg);
    if (seen.has(key)) continue;
    if (!band.fit(p.g)) {
      // keep for other bands of the same size
      const list = pool.get(band.n) || [];
      if (list.length < 3000) list.push(p);
      pool.set(band.n, list);
      continue;
    }
    seen.add(key);
    got.push(p);
    if (tries % 200 === 0) process.stderr.write(`  n=${band.n} ${got.length}/${need} (${tries} tries, ${((Date.now() - t0) / 1000).toFixed(0)}s)\n`);
  }
  return got;
}

function takeFromPool(band, need) {
  const list = pool.get(band.n) || [];
  const got = [];
  for (const p of list) {
    if (got.length >= need) break;
    const key = enc(p.reg);
    if (seen.has(key) || !band.fit(p.g)) continue;
    seen.add(key);
    got.push(p);
  }
  return got;
}

// Order a band: rising overall, with waves (hard, then a breather).
function waves(list) {
  const sorted = list.slice().sort((a, b) => a.g.score - b.g.score);
  const out = [];
  const used = new Array(sorted.length).fill(false);
  for (let i = 0; i < sorted.length; i++) {
    const trend = sorted.length > 1 ? i / (sorted.length - 1) : 0;
    const wave = 0.22 * Math.sin((i * 2 * Math.PI) / 6);
    const target = Math.min(1, Math.max(0, 0.15 + trend * 0.7 + wave));
    let best = -1;
    let bd = 9;
    for (let j = 0; j < sorted.length; j++) {
      if (used[j]) continue;
      const d = Math.abs(j / Math.max(1, sorted.length - 1) - target);
      if (d < bd) {
        bd = d;
        best = j;
      }
    }
    used[best] = true;
    out.push(sorted[best]);
  }
  return out;
}

const result = {};
for (const diff of ['easy', 'medium', 'hard']) {
  result[diff] = [];
  for (const band of BANDS[diff]) {
    process.stderr.write(`${diff} n=${band.n}: ${band.count}\n`);
    const got = takeFromPool(band, band.count);
    got.push(...fill(band, band.count - got.length));
    for (const p of waves(got)) result[diff].push(p);
  }
}

let js = '// Made by tools/build-levels.mjs. Each level: [size, colors, answer].\n';
js += '// colors: one character per cell (0-9, a), row by row. answer: puppy column per row.\n';
js += 'export const LEVELS = {\n';
for (const diff of ['easy', 'medium', 'hard']) {
  js += `  ${diff}: [\n`;
  for (const p of result[diff]) js += `    [${p.n},'${enc(p.reg)}','${p.answer.map((c) => c.toString(36)).join('')}'],\n`;
  js += '  ],\n';
}
js += '};\n';
writeFileSync(new URL('../js/levels.js', import.meta.url), js);

for (const diff of ['easy', 'medium', 'hard']) {
  const m = {};
  for (const p of result[diff]) m[p.g.max] = (m[p.g.max] || 0) + 1;
  process.stderr.write(`${diff}: ${result[diff].length} levels, hardest step used: ${JSON.stringify(m)}\n`);
}
