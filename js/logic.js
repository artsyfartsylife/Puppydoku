// Puzzle logic for Puppydoku. Shared by the game (hints) and the level
// builder (tools/build-levels.mjs), which uses it to check that every level
// has exactly one answer and to grade how hard it is to reason out.
//
// Rules: an N x N grid split into N colors. Place N puppies so that every
// row, every column and every color has exactly one, and no two puppies
// touch, not even at a corner.
//
// A puzzle is { n, reg } where reg[cell] is the color (0..n-1) of each cell,
// cells numbered row by row (cell = row * n + col).

export function makeShape(n, reg) {
  const units = [];
  for (let r = 0; r < n; r++) units.push(Array.from({ length: n }, (_, c) => r * n + c));
  for (let c = 0; c < n; c++) units.push(Array.from({ length: n }, (_, r) => r * n + c));
  const regions = Array.from({ length: n }, () => []);
  for (let i = 0; i < n * n; i++) regions[reg[i]].push(i);
  for (const g of regions) units.push(g);
  const unitsOf = [];
  const attack = [];
  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n);
    const c = i % n;
    unitsOf.push([r, n + c, 2 * n + reg[i]]);
    const s = new Set();
    for (const u of unitsOf[i]) for (const j of units[u]) s.add(j);
    for (let dr = -1; dr <= 1; dr++)
      for (let dc = -1; dc <= 1; dc++) {
        const rr = r + dr;
        const cc = c + dc;
        if (rr >= 0 && rr < n && cc >= 0 && cc < n) s.add(rr * n + cc);
      }
    s.delete(i);
    attack.push([...s]);
  }
  return { n, reg, units, unitsOf, attack };
}

// Every solution, up to `limit`. Each is an array: col of the puppy in each row.
export function solutions(n, reg, limit = 2) {
  const out = [];
  const cols = new Array(n).fill(-1);
  const usedCol = new Uint8Array(n);
  const usedReg = new Uint8Array(n);
  const go = (r) => {
    if (out.length >= limit) return;
    if (r === n) {
      out.push(cols.slice());
      return;
    }
    for (let c = 0; c < n; c++) {
      if (usedCol[c]) continue;
      const g = reg[r * n + c];
      if (usedReg[g]) continue;
      if (r > 0 && Math.abs(cols[r - 1] - c) <= 1) continue;
      usedCol[c] = 1;
      usedReg[g] = 1;
      cols[r] = c;
      go(r + 1);
      usedCol[c] = 0;
      usedReg[g] = 0;
      if (out.length >= limit) return;
    }
  };
  go(0);
  return out;
}

// ---- step-by-step reasoning ----------------------------------------------
// A state is what is known: cand[cell] = 1 if a puppy could still be there,
// placed[cell] = 1 if a puppy is known to be there.

export function newState(shape) {
  const m = shape.n * shape.n;
  return { cand: new Uint8Array(m).fill(1), placed: new Uint8Array(m) };
}

export function cloneState(s) {
  return { cand: s.cand.slice(), placed: s.placed.slice() };
}

export function place(shape, s, cell) {
  s.placed[cell] = 1;
  s.cand[cell] = 1;
  for (const j of shape.attack[cell]) s.cand[j] = 0;
}

function unitDone(shape, s, u) {
  for (const j of shape.units[u]) if (s.placed[j]) return true;
  return false;
}

function candsOf(shape, s, u) {
  const out = [];
  for (const j of shape.units[u]) if (s.cand[j]) out.push(j);
  return out;
}

// True if some unit can no longer get a puppy, or two puppies clash.
export function broken(shape, s) {
  for (let u = 0; u < shape.units.length; u++) {
    let any = false;
    for (const j of shape.units[u]) if (s.cand[j]) any = true;
    if (!any) return true;
  }
  return false;
}

export function solved(shape, s) {
  let k = 0;
  for (const p of s.placed) k += p;
  return k === shape.n;
}

// unit index -> {kind: 'row'|'col'|'color', i}
export function unitInfo(shape, u) {
  const n = shape.n;
  if (u < n) return { kind: 'row', i: u };
  if (u < 2 * n) return { kind: 'col', i: u - n };
  return { kind: 'color', i: u - 2 * n };
}

// Technique 1: a row, column or color with one spot left.
function stepSingle(shape, s) {
  for (let u = 0; u < shape.units.length; u++) {
    if (unitDone(shape, s, u)) continue;
    const c = candsOf(shape, s, u);
    if (c.length === 1) return { tech: 1, kind: 'place', cells: c, unit: u };
  }
  return null;
}

// Technique 2: whichever spot a row, column or color uses, these cells get
// ruled out (for example a color that only fits in one row clears the rest
// of that row, or a cell whose puppy would leave a color nowhere to go).
function stepCommon(shape, s) {
  for (let u = 0; u < shape.units.length; u++) {
    if (unitDone(shape, s, u)) continue;
    const c = candsOf(shape, s, u);
    if (c.length < 2) continue;
    let common = null;
    for (const x of c) {
      const a = new Set(shape.attack[x]);
      if (!common) common = a;
      else for (const y of common) if (!a.has(y)) common.delete(y);
      if (!common.size) break;
    }
    const kill = [];
    for (const y of common) if (s.cand[y] && !s.placed[y]) kill.push(y);
    if (kill.length) return { tech: 2, kind: 'elim', cells: kill, unit: u, from: c };
  }
  return null;
}

function* combos(arr, k, start = 0, pick = []) {
  if (pick.length === k) {
    yield pick.slice();
    return;
  }
  for (let i = start; i <= arr.length - (k - pick.length); i++) {
    pick.push(arr[i]);
    yield* combos(arr, k, i + 1, pick);
    pick.pop();
  }
}

// Technique 3: k colors that only fit inside k rows (or columns) fill those
// rows, so nothing else in them can have a puppy. Also the other way round:
// k rows that only touch k colors use up those colors.
function stepGroups(shape, s) {
  const n = shape.n;
  const open = (from, to) => {
    const out = [];
    for (let u = from; u < to; u++) if (!unitDone(shape, s, u)) out.push(u);
    return out;
  };
  const rows = open(0, n);
  const cols = open(n, 2 * n);
  const colors = open(2 * n, 3 * n);
  const lineOf = (cell, isRow) => (isRow ? Math.floor(cell / n) : n + (cell % n));
  const tries = [
    // colors inside lines
    [colors, rows, (cell) => lineOf(cell, true)],
    [colors, cols, (cell) => lineOf(cell, false)],
    // lines inside colors
    [rows, colors, (cell) => 2 * n + shape.reg[cell]],
    [cols, colors, (cell) => 2 * n + shape.reg[cell]],
  ];
  for (let k = 2; k <= Math.min(n - 2, 5); k++) {
    for (const [groupUnits, , keyOf] of tries) {
      if (groupUnits.length <= k) continue;
      for (const pick of combos(groupUnits, k)) {
        const inPick = new Set();
        const targets = new Set();
        for (const u of pick)
          for (const cell of shape.units[u])
            if (s.cand[cell]) {
              inPick.add(cell);
              targets.add(keyOf(cell));
            }
        if (targets.size !== k) continue;
        const kill = [];
        for (const t of targets)
          for (const cell of shape.units[t]) if (s.cand[cell] && !s.placed[cell] && !inPick.has(cell)) kill.push(cell);
        if (kill.length) return { tech: 3, kind: 'elim', cells: kill, units: pick, targets: [...targets] };
      }
    }
  }
  return null;
}

const BASIC = [stepSingle, stepCommon, stepGroups];

export function apply(shape, s, step) {
  if (step.kind === 'place') place(shape, s, step.cells[0]);
  else for (const c of step.cells) s.cand[c] = 0;
}

// Run the basic techniques until stuck. Returns 'solved', 'broken' or 'stuck'.
function propagate(shape, s, maxTech = 3) {
  for (let guard = 0; guard < 500; guard++) {
    if (broken(shape, s)) return 'broken';
    if (solved(shape, s)) return 'solved';
    let step = null;
    for (let t = 0; t < maxTech && !step; t++) step = BASIC[t](shape, s);
    if (!step) return 'stuck';
    apply(shape, s, step);
  }
  return 'stuck';
}

// Technique 4 (and 5): try a puppy in a spot and follow it through; if that
// leads to a dead end, the spot is ruled out.
function stepTrial(shape, s, deep) {
  const m = shape.n * shape.n;
  for (let cell = 0; cell < m; cell++) {
    if (!s.cand[cell] || s.placed[cell]) continue;
    const t = cloneState(s);
    place(shape, t, cell);
    let r = propagate(shape, t);
    if (r === 'stuck' && deep) {
      // one more level of trying inside the trial
      for (let g = 0; g < 40 && r === 'stuck'; g++) {
        const st = stepTrial(shape, t, false);
        if (!st) break;
        apply(shape, t, st);
        r = propagate(shape, t);
      }
    }
    if (r === 'broken') return { tech: deep ? 5 : 4, kind: 'elim', cells: [cell], trial: true };
  }
  return null;
}

export function nextStep(shape, s, maxTech = 5) {
  if (broken(shape, s) || solved(shape, s)) return null;
  for (let t = 0; t < Math.min(3, maxTech); t++) {
    const st = BASIC[t](shape, s);
    if (st) return st;
  }
  if (maxTech >= 4) {
    const st = stepTrial(shape, s, false);
    if (st) return st;
  }
  if (maxTech >= 5) {
    const st = stepTrial(shape, s, true);
    if (st) return st;
  }
  return null;
}

// Solve by reasoning alone and report how hard it was.
export function grade(n, reg) {
  const shape = makeShape(n, reg);
  const s = newState(shape);
  const used = [0, 0, 0, 0, 0, 0];
  for (let guard = 0; guard < 2000; guard++) {
    if (solved(shape, s)) break;
    const st = nextStep(shape, s);
    if (!st) return { ok: false, used };
    used[st.tech]++;
    apply(shape, s, st);
  }
  if (!solved(shape, s)) return { ok: false, used };
  let max = 1;
  for (let t = 1; t <= 5; t++) if (used[t]) max = t;
  const score = used[1] + used[2] * 3 + used[3] * 8 + used[4] * 20 + used[5] * 50;
  return { ok: true, used, max, score };
}
