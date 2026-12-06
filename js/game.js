// Puppydoku: find one puppy in every row, every column and every color.
// Puppies never touch, not even at a corner.
//
// Tap a square to mark an X (tap again to clear it). Double-tap to say
// "the puppy is here": right shows the puppy, wrong turns the square red.
// Press and slide across squares to mark several Xs at once.
// Guesses and hints are unlimited. Finishing a level goes straight on to the
// next one, with no screens in between.

import { LEVELS } from './levels.js';
import { makeShape, newState, place, apply, nextStep, unitInfo } from './logic.js';
import { TAUNTS, TAUNT_FROM, TauntBag } from './taunts.js';
import { critterSVG, critterDefs, fireRingSVG, CRITTER, PLURAL, VARIANTS } from './critters.js';
import { Sound, MODES, MODE_LABELS } from './audio.js';
import { TRACKS, trackFor } from './music.js';
import { songFor } from './moods.js';
import { mulberry32, hashSeed } from './rng.js';

export const SAVE = 'puppydoku';
export const DIFFS = ['easy', 'medium', 'hard'];
export const DOUBLE_MS = 340;

// Ten soft colors spread round the color wheel, so neighbours look different.
export const PALETTE = [
  '#f7b2cd', // pink
  '#f6a6a1', // coral
  '#f9c690', // apricot
  '#f4e08a', // butter
  '#d4ea92', // lime
  '#a7e0ae', // mint
  '#93dbd6', // aqua
  '#a5d2f4', // sky
  '#b6bdf4', // periwinkle
  '#d6b7ef', // lilac
];

const X_SVG =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 5.5L18.5 18.5M18.5 5.5L5.5 18.5" fill="none" stroke-width="3" stroke-linecap="round"/></svg>';

const RULE_ICONS = {
  color:
    '<svg viewBox="0 0 26 26"><rect x="1" y="1" width="11" height="11" rx="2.5" fill="#f7b2cd"/><rect x="14" y="1" width="11" height="11" rx="2.5" fill="#a5d2f4"/><rect x="1" y="14" width="11" height="11" rx="2.5" fill="#a7e0ae"/><rect x="14" y="14" width="11" height="11" rx="2.5" fill="#f4e08a"/><circle cx="6.5" cy="6.5" r="3" fill="#6b4a3a"/></svg>',
  line:
    '<svg viewBox="0 0 26 26"><rect x="1" y="1" width="24" height="24" rx="3" fill="#f3e6d6"/><rect x="1" y="9.5" width="24" height="7" rx="2" fill="#f9c690"/><rect x="9.5" y="1" width="7" height="24" rx="2" fill="#f9c690"/><circle cx="13" cy="13" r="3" fill="#6b4a3a"/></svg>',
  touch:
    '<svg viewBox="0 0 26 26"><rect x="1" y="1" width="24" height="24" rx="3" fill="#f3e6d6"/><rect x="5" y="5" width="16" height="16" rx="2" fill="#f6a6a1"/><circle cx="13" cy="13" r="3" fill="#6b4a3a"/><path d="M6.5 6.5l3 3M9.5 6.5l-3 3M16.5 16.5l3 3M19.5 16.5l-3 3" stroke="#fff" stroke-width="1.6" stroke-linecap="round"/></svg>',
};

export function decodeLevel(entry) {
  const [n, regStr, ansStr] = entry;
  const reg = [...regStr].map((ch) => parseInt(ch, 36));
  const answer = [...ansStr].map((ch) => parseInt(ch, 36));
  const sol = new Set(answer.map((c, r) => r * n + c));
  return { n, reg, answer, sol };
}

// Give each color region a palette color so that touching regions are far
// apart on the color wheel.
export function colorRegions(n, reg, seed) {
  const adj = Array.from({ length: n }, () => new Set());
  for (let i = 0; i < n * n; i++) {
    const r = Math.floor(i / n);
    const c = i % n;
    for (const j of [c < n - 1 ? i + 1 : -1, r < n - 1 ? i + n : -1, c < n - 1 && r < n - 1 ? i + n + 1 : -1, c > 0 && r < n - 1 ? i + n - 1 : -1]) {
      if (j >= 0 && reg[j] !== reg[i]) {
        adj[reg[i]].add(reg[j]);
        adj[reg[j]].add(reg[i]);
      }
    }
  }
  const rnd = mulberry32(seed);
  const P = PALETTE.length;
  let best = null;
  let bestCost = Infinity;
  for (let t = 0; t < 400 && bestCost > 0; t++) {
    const idx = [...Array(P).keys()];
    for (let i = P - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    const pick = idx.slice(0, n);
    let cost = 0;
    for (let a = 0; a < n; a++)
      for (const b of adj[a]) {
        if (b < a) continue;
        const d = Math.abs(pick[a] - pick[b]);
        const ring = Math.min(d, P - d);
        if (ring === 1) cost += 3;
        else if (ring === 2) cost += 1;
      }
    if (cost < bestCost) {
      bestCost = cost;
      best = pick;
    }
  }
  return best.map((k) => PALETTE[k]);
}

export class Game {
  constructor(opts = {}) {
    this.win = opts.window || window;
    this.doc = this.win.document;
    const $ = (id) => this.doc.getElementById(id);
    this.taunts = new TauntBag();
    this.el = {
      board: $('board'),
      wrap: $('board-wrap'),
      fx: $('fx'),
      tokens: $('tokens'),
      play: $('play'),
      rules: $('rules'),
      how: $('how'),
      level: $('level-label'),
      diff: $('diff-label'),
      tray: $('tray'),
      gear: $('btn-settings'),
      sound: $('btn-sound'),
      auto: $('btn-auto'),
      levelPick: $('level-pick'),
      prev: $('btn-prev'),
      next: $('btn-next'),
      playing: $('now-playing'),
      toast: $('toast'),
      taunt: $('taunt'),
      hint: $('btn-hint'),
    };
    this.sound = opts.sound || new Sound({ window: this.win });
    this.diff = 'easy';
    this.levels = { easy: 1, medium: 1, hard: 1 };
    this.solvedMap = { easy: '', medium: '', hard: '' };
    this.prog = {};
    this.soundMode = 'music';
    this.autoX = true;
    this.press = null;
    this.lastTap = null;
    this.timers = [];
    this.loadSave();
  }

  // ---- saving -----------------------------------------------------------
  loadSave() {
    try {
      const raw = this.win.localStorage.getItem(SAVE);
      if (!raw) return;
      const d = JSON.parse(raw);
      if (DIFFS.includes(d.diff)) this.diff = d.diff;
      for (const k of DIFFS) {
        const n = d.levels && d.levels[k] | 0;
        if (n >= 1 && n <= LEVELS[k].length) this.levels[k] = n;
        if (d.solved && typeof d.solved[k] === 'string') this.solvedMap[k] = d.solved[k];
      }
      if (d.prog && typeof d.prog === 'object') this.prog = d.prog;
      if (MODES.includes(d.sound)) this.soundMode = d.sound;
      if (typeof d.auto === 'boolean') this.autoX = d.auto;
    } catch (e) {
      /* start fresh */
    }
  }

  save() {
    try {
      this.win.localStorage.setItem(
        SAVE,
        JSON.stringify({
          diff: this.diff,
          levels: this.levels,
          solved: this.solvedMap,
          prog: this.prog,
          sound: this.soundMode,
          auto: this.autoX,
        })
      );
    } catch (e) {
      /* private mode: no saving */
    }
  }

  saveMarks() {
    if (!this.lv) return;
    this.prog[this.diff] = { l: this.level, m: this.marks.map((m) => m || '.').join('') };
    this.save();
  }

  isSolved(diff, level) {
    return this.solvedMap[diff][level - 1] === '1';
  }

  markSolved(diff, level) {
    const s = this.solvedMap[diff].padEnd(LEVELS[diff].length, '0').split('');
    s[level - 1] = '1';
    this.solvedMap[diff] = s.join('');
  }

  get level() {
    return this.levels[this.diff];
  }

  // ---- start ------------------------------------------------------------
  start() {
    this.doc.body.insertAdjacentHTML('afterbegin', critterDefs());
    const icons = this.doc.querySelectorAll('#rules .ri');
    ['color', 'line', 'touch'].forEach((k, i) => icons[i] && (icons[i].innerHTML = RULE_ICONS[k]));
    this.sound.setMode(this.soundMode);
    this.bindHud();
    this.bindBoard();
    this.bindResize();
    this.loadLevel();
  }

  loadLevel() {
    this.clearTimers();
    if (this.el.taunt) this.el.taunt.className = '';
    this.done = false;
    this.lastTap = null;
    this.press = null;
    const list = LEVELS[this.diff];
    const level = Math.min(Math.max(1, this.level), list.length);
    this.levels[this.diff] = level;
    this.lv = decodeLevel(list[level - 1]);
    const { n, reg } = this.lv;
    this.shape = makeShape(n, reg);
    const seed = hashSeed(this.diff + ':' + level);
    this.colors = colorRegions(n, reg, seed);
    // a different puppy for each color, shuffled per level
    const rnd = mulberry32(seed ^ 0x9e3779b9);
    this.kind = CRITTER[this.diff] || 'puppy';
    for (const k of Object.values(CRITTER)) this.el.play.classList.remove('theme-' + k);
    this.el.play.classList.add('theme-' + this.kind);
    const coats = [...Array(VARIANTS).keys()];
    for (let i = coats.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [coats[i], coats[j]] = [coats[j], coats[i]];
    }
    this.coats = coats.slice(0, n);
    // marks: '' empty, 'x' your X, 'a' automatic X, 'p' found, 'h' found by hint, 'w' wrong guess
    this.marks = new Array(n * n).fill('');
    const p = this.prog[this.diff];
    if (p && p.l === level && typeof p.m === 'string' && p.m.length === n * n) {
      this.marks = [...p.m].map((ch) => ('xapwh'.includes(ch) ? ch : ''));
    }
    this.buildBoard();
    this.buildTokens();
    this.layout();
    this.updateHud();
    const mood = songFor(this.diff, level);
    if (mood) this.sound.setTrack(mood.index, mood.style);
    else this.sound.setTrack(trackFor(level), 'easy');
    this.saveMarks();
  }

  // ---- drawing ----------------------------------------------------------
  buildBoard() {
    const { n, reg } = this.lv;
    const b = this.el.board;
    b.style.gridTemplateColumns = `repeat(${n}, 1fr)`;
    b.style.gridTemplateRows = `repeat(${n}, 1fr)`;
    b.innerHTML = '';
    this.el.fx.innerHTML = '';
    this.cells = [];
    const same = (i, j) => j >= 0 && reg[j] === reg[i];
    for (let i = 0; i < n * n; i++) {
      const r = Math.floor(i / n);
      const c = i % n;
      const up = same(i, r > 0 ? i - n : -1);
      const down = same(i, r < n - 1 ? i + n : -1);
      const left = same(i, c > 0 ? i - 1 : -1);
      const right = same(i, c < n - 1 ? i + 1 : -1);
      const cell = this.doc.createElement('div');
      cell.className = 'cell';
      cell.setAttribute('role', 'gridcell');
      const tile = this.doc.createElement('div');
      tile.className = 'tile';
      const gIn = 0.5;
      const gOut = 2.75;
      tile.style.top = (up ? gIn : gOut) + 'px';
      tile.style.bottom = (down ? gIn : gOut) + 'px';
      tile.style.left = (left ? gIn : gOut) + 'px';
      tile.style.right = (right ? gIn : gOut) + 'px';
      const R = 8;
      const r0 = 2.5;
      tile.style.borderRadius = [
        !up && !left ? R : r0,
        !up && !right ? R : r0,
        !down && !right ? R : r0,
        !down && !left ? R : r0,
      ]
        .map((v) => v + 'px')
        .join(' ');
      tile.style.setProperty('--c', this.colors[reg[i]]);
      const mark = this.doc.createElement('div');
      mark.className = 'mark';
      cell.appendChild(tile);
      cell.appendChild(mark);
      b.appendChild(cell);
      this.cells.push({ cell, tile, mark, shown: null });
      this.drawCell(i);
    }
  }

  drawCell(i, pop = false) {
    const m = this.marks[i];
    const c = this.cells[i];
    c.cell.classList.toggle('wrong', m === 'w');
    if (c.shown === m && !pop) return;
    c.shown = m;
    if (!m) {
      c.mark.className = 'mark';
      c.mark.innerHTML = '';
    } else if (m === 'x' || m === 'a') {
      c.mark.className = 'mark x' + (m === 'a' ? ' auto' : '') + (pop ? ' pop' : '');
      c.mark.innerHTML = X_SVG;
    } else if (m === 'w') {
      c.mark.className = 'mark x wrongx' + (pop ? ' pop' : '');
      c.mark.innerHTML = X_SVG;
    } else {
      c.mark.className = 'mark pup';
      c.mark.innerHTML = critterSVG(this.kind, this.coats[this.lv.reg[i]]);
    }
  }

  buildTokens() {
    const { n } = this.lv;
    let html = '';
    for (let g = 0; g < n; g++) {
      html += `<div class="token" data-g="${g}" style="background:${this.colors[g]}">${critterSVG(this.kind, this.coats[g])}</div>`;
    }
    this.el.tokens.innerHTML = html;
    this.tokenEls = [...this.el.tokens.children];
    this.updateTokens();
  }

  updateTokens(popG = -1) {
    const found = this.foundRegions();
    this.tokenEls.forEach((t, g) => {
      t.classList.toggle('got', found.has(g));
      if (g === popG) {
        t.classList.remove('got');
        void t.offsetWidth;
        t.classList.add('got');
      }
    });
  }

  foundRegions() {
    const s = new Set();
    this.marks.forEach((m, i) => {
      if (m === 'p' || m === 'h') s.add(this.lv.reg[i]);
    });
    return s;
  }

  updateHud() {
    const e = this.el;
    const level = this.level;
    e.level.textContent = 'Level ' + level;
    if (e.how) e.how.innerHTML = `Tap to mark <b>✕</b> · Double-tap to place a ${this.kind}`;
    e.diff.textContent = this.diff.charAt(0).toUpperCase() + this.diff.slice(1);
    e.diff.className = this.diff;
    for (const btn of this.doc.querySelectorAll('#tray [data-diff]')) {
      const on = btn.dataset.diff === this.diff;
      btn.classList.toggle('on', on);
      btn.setAttribute('aria-pressed', on ? 'true' : 'false');
    }
    const total = LEVELS[this.diff].length;
    let html = '';
    for (let i = 1; i <= total; i++) html += `<option value="${i}">Level ${i}${this.isSolved(this.diff, i) ? '  ✓' : ''}</option>`;
    e.levelPick.innerHTML = html;
    e.levelPick.value = String(level);
    e.prev.disabled = level <= 1;
    e.next.disabled = level >= total;
    e.sound.textContent = MODE_LABELS[this.soundMode];
    e.sound.classList.toggle('off', this.soundMode === 'off');
    e.auto.textContent = 'Auto ✕: ' + (this.autoX ? 'On' : 'Off');
    e.auto.classList.toggle('off', !this.autoX);
    const mood = songFor(this.diff, level);
    const piece = mood ? mood.song : TRACKS[trackFor(level)];
    e.playing.textContent = this.soundMode === 'music' ? '♪ ' + piece.name : '';
  }

  layout() {
    if (!this.lv) return;
    const e = this.el;
    const rect = e.play.getBoundingClientRect();
    const n = this.lv.n;
    const width = rect.width - 24;
    const tok = Math.max(22, Math.min(38, Math.floor((Math.min(width, 520) - (n - 1) * 5) / n)));
    e.tokens.style.setProperty('--tok', tok + 'px');
    e.tokens.style.minHeight = tok + 'px';
    const used = e.rules.offsetHeight + e.how.offsetHeight + tok + 8 * 3 + 4;
    const size = Math.floor(Math.max(200, Math.min(width, rect.height - used, 560)));
    this.doc.documentElement.style.setProperty('--board', size + 'px');
  }

  // ---- input ------------------------------------------------------------
  cellAt(x, y) {
    const r = this.el.board.getBoundingClientRect();
    const n = this.lv.n;
    const pad = 4;
    const cx = Math.floor(((x - r.left - pad) / (r.width - pad * 2)) * n);
    const cy = Math.floor(((y - r.top - pad) / (r.height - pad * 2)) * n);
    if (cx < 0 || cy < 0 || cx >= n || cy >= n) return -1;
    return cy * n + cx;
  }

  bindBoard() {
    const b = this.el.board;
    b.addEventListener('pointerdown', (ev) => {
      this.sound.unlock();
      // A tap while the options are open only closes them.
      if (this.el.tray.classList.contains('open')) {
        this.closeTray();
        ev.preventDefault();
        return;
      }
      if (this.done) {
        this.goNext();
        return;
      }
      if (this.press) return;
      const c = this.cellAt(ev.clientX, ev.clientY);
      if (c < 0) return;
      ev.preventDefault();
      this.press = { id: ev.pointerId, start: c, last: c, drag: false, mode: null };
      try {
        b.setPointerCapture(ev.pointerId);
      } catch (e) {
        /* ignore */
      }
    });
    b.addEventListener('pointermove', (ev) => {
      const p = this.press;
      if (!p || p.id !== ev.pointerId) return;
      const c = this.cellAt(ev.clientX, ev.clientY);
      if (c < 0 || c === p.last) return;
      if (!p.drag) {
        p.drag = true;
        this.lastTap = null;
        const m = this.marks[p.start];
        p.mode = m === 'x' || m === 'a' ? 'clear' : 'mark';
        this.dragMark(p.start, p.mode);
      }
      this.dragMark(c, p.mode);
      p.last = c;
    });
    const end = (ev) => {
      const p = this.press;
      if (!p || p.id !== ev.pointerId) return;
      this.press = null;
      if (ev.type === 'pointerup' && !p.drag) this.tap(p.start);
      if (p.drag) this.saveMarks();
    };
    b.addEventListener('pointerup', end);
    b.addEventListener('pointercancel', end);
    b.addEventListener('contextmenu', (e) => e.preventDefault());
    // stop iOS double-tap zoom and text selection on the board
    b.addEventListener('dblclick', (e) => e.preventDefault());
    b.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  }

  dragMark(c, mode) {
    const m = this.marks[c];
    if (m === 'p' || m === 'h' || m === 'w') return;
    if (mode === 'mark' && !m) this.marks[c] = 'x';
    else if (mode === 'clear' && (m === 'x' || m === 'a')) this.marks[c] = '';
    else return;
    this.drawCell(c, true);
  }

  tap(c) {
    if (this.done) return;
    this.unlight();
    const m = this.marks[c];
    const now = this.win.performance.now();
    const lt = this.lastTap;
    if (lt && lt.cell === c && now - lt.t < DOUBLE_MS) {
      this.lastTap = null;
      this.marks[c] = lt.prev;
      this.guess(c);
      return;
    }
    if (m === 'p' || m === 'h') {
      this.lastTap = null;
      this.hop(c);
      return;
    }
    if (m === 'w') {
      this.lastTap = null;
      return;
    }
    this.lastTap = { cell: c, t: now, prev: m };
    this.marks[c] = m === 'x' || m === 'a' ? '' : 'x';
    this.drawCell(c, true);
    this.saveMarks();
  }

  guess(c, byHint = false) {
    const m = this.marks[c];
    if (m === 'p' || m === 'h' || m === 'w') return;
    if (this.lv.sol.has(c)) {
      this.marks[c] = byHint ? 'h' : 'p';
      this.drawCell(c);
      this.burst(c);
      this.sound.found();
      this.updateTokens(this.lv.reg[c]);
      if (this.autoX) {
        for (const j of this.shape.attack[c]) {
          if (!this.marks[j]) {
            this.marks[j] = 'a';
            this.drawCell(j);
          }
        }
      }
      this.saveMarks();
      this.checkWin();
    } else {
      this.marks[c] = 'w';
      this.drawCell(c, true);
      const cl = this.cells[c].cell;
      cl.classList.remove('shake');
      void cl.offsetWidth;
      cl.classList.add('shake');
      this.sound.wrong();
      this.saveMarks();
      const misses = this.marks.filter((m) => m === 'w').length;
      if (TAUNTS[this.diff] && misses >= TAUNT_FROM[this.diff]) this.taunt(c);
    }
  }

  burst(c) {
    const n = this.lv.n;
    const pad = 4;
    const size = (this.el.board.clientWidth - pad * 2) / n;
    const r = Math.floor(c / n);
    const col = c % n;
    const d = this.doc.createElement('div');
    d.className = 'burst ' + this.kind;
    d.style.left = pad + col * size + 'px';
    d.style.top = pad + r * size + 'px';
    d.style.width = size + 'px';
    d.style.height = size + 'px';
    d.style.setProperty('--c', this.colors[this.lv.reg[c]]);
    const ring = this.kind === 'dragon' ? '<div class="flames">' + fireRingSVG() + '</div>' : '';
    d.innerHTML = '<div class="glow"></div>' + ring + critterSVG(this.kind, this.coats[this.lv.reg[c]]);
    const mark = this.cells[c].mark;
    mark.style.visibility = 'hidden';
    this.el.fx.appendChild(d);
    this.later(() => {
      mark.style.visibility = '';
      d.remove();
    }, this.kind === 'puppy' ? 640 : 780);
  }

  hop(c) {
    const cl = this.cells[c].cell;
    cl.classList.remove('hop');
    void cl.offsetWidth;
    cl.classList.add('hop');
  }

  checkWin() {
    if (this.foundRegions().size < this.lv.n) return;
    this.done = true;
    this.lastTap = null;
    const diff = this.diff;
    const level = this.level;
    this.markSolved(diff, level);
    delete this.prog[diff];
    this.save();
    this.later(() => {
      this.sound.done();
      let k = 0;
      this.marks.forEach((m, i) => {
        if (m === 'p' || m === 'h') {
          const at = k++ * 70;
          this.later(() => this.hop(i), at);
        }
      });
    }, 380);
    const total = LEVELS[diff].length;
    this.toast(level >= total ? `You found every ${diff} ${PLURAL[this.kind] || 'puppies'}!` : `Level ${level} done!`, 1500);
    this.later(() => this.goNext(), 1700);
  }

  goNext() {
    if (!this.done) return;
    this.done = false;
    this.clearTimers();
    const total = LEVELS[this.diff].length;
    if (this.level < total) this.levels[this.diff] = this.level + 1;
    this.save();
    this.loadLevel();
  }

  // ---- hints ------------------------------------------------------------
  hint() {
    if (this.done || !this.lv) return;
    this.unlight();
    this.lastTap = null;
    const { n, sol } = this.lv;
    // An X sitting on a real spot is fixed first.
    for (let i = 0; i < n * n; i++) {
      if ((this.marks[i] === 'x' || this.marks[i] === 'a') && sol.has(i)) {
        this.marks[i] = '';
        this.drawCell(i);
        this.light([i], true);
        this.sound.hint();
        this.toast(`This ✕ was on a ${this.kind}’s spot, so I cleared it.`, 2600);
        this.saveMarks();
        return;
      }
    }
    // Reason from what is certain: puppies found and wrong guesses.
    const s = newState(this.shape);
    for (let i = 0; i < n * n; i++) if (this.marks[i] === 'w') s.cand[i] = 0;
    for (let i = 0; i < n * n; i++) if (this.marks[i] === 'p' || this.marks[i] === 'h') place(this.shape, s, i);
    for (let guard = 0; guard < 300; guard++) {
      const st = nextStep(this.shape, s);
      if (!st) break;
      if (st.kind === 'place') {
        const c = st.cells[0];
        this.light(this.shape.units[st.unit]);
        this.toast(`Only one spot is left for ${this.unitName(st.unit)}.`, 2600);
        this.guess(c, true);
        return;
      }
      const fresh = st.cells.filter((c) => !this.marks[c]);
      if (fresh.length) {
        for (const c of fresh) {
          this.marks[c] = 'a';
          this.drawCell(c, true);
        }
        this.light(fresh, true);
        if (st.tech === 2) this.light(st.from);
        if (st.tech === 3) for (const u of st.units) this.light(this.shape.units[u].filter((c) => s.cand[c]));
        this.sound.hint();
        this.toast(this.explain(st), 3200);
        this.saveMarks();
        return;
      }
      apply(this.shape, s, st);
    }
    // Nothing left to reason out: show one puppy.
    const found = this.foundRegions();
    let best = -1;
    let bestOpen = Infinity;
    for (const c of sol) {
      const g = this.lv.reg[c];
      if (found.has(g)) continue;
      const open = this.shape.units[2 * n + g].filter((j) => !this.marks[j]).length;
      if (open < bestOpen) {
        bestOpen = open;
        best = c;
      }
    }
    if (best >= 0) {
      this.toast(`Here’s one ${this.kind} to get you going.`, 2200);
      this.guess(best, true);
    }
  }

  unitName(u) {
    const k = unitInfo(this.shape, u).kind;
    return k === 'row' ? 'this row' : k === 'col' ? 'this column' : 'this color';
  }

  explain(st) {
    if (st.tech === 2) {
      const k = unitInfo(this.shape, st.unit).kind;
      const what = k === 'row' ? 'this row’s' : k === 'col' ? 'this column’s' : 'this color’s';
      return `Wherever ${what} ${this.kind} goes, the new ✕ spots get ruled out.`;
    }
    if (st.tech === 3) {
      const k = st.units.length;
      const a = unitInfo(this.shape, st.units[0]).kind;
      const t = unitInfo(this.shape, st.targets[0]).kind;
      const lines = t === 'row' ? 'rows' : 'columns';
      if (a === 'color') return `These ${k} colors only fit in ${k} ${lines}, so nothing else in those ${lines} can have a ${this.kind}.`;
      const al = a === 'row' ? 'rows' : 'columns';
      return `These ${k} ${al} only touch ${k} colors, so the rest of those colors is ruled out.`;
    }
    return `A ${this.kind} there would leave a row, column or color with no spot at all.`;
  }

  light(cells, ping = false) {
    for (const c of cells) {
      const el = this.cells[c].cell;
      el.classList.add('lit');
      if (ping) {
        el.classList.remove('ping');
        void el.offsetWidth;
        el.classList.add('ping');
      }
    }
    clearTimeout(this.lightTimer);
    this.lightTimer = setTimeout(() => this.unlight(), 2600);
  }

  unlight() {
    clearTimeout(this.lightTimer);
    if (!this.cells) return;
    for (const c of this.cells) c.cell.classList.remove('lit', 'ping');
  }

  // ---- top bar and settings ----------------------------------------------
  bindHud() {
    const e = this.el;
    e.gear.addEventListener('click', () => {
      this.sound.unlock();
      const open = !e.tray.classList.contains('open');
      e.tray.classList.toggle('open', open);
      e.gear.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
    e.tray.addEventListener('click', (ev) => {
      const d = ev.target.closest('[data-diff]');
      if (d && d.dataset.diff !== this.diff) {
        this.diff = d.dataset.diff;
        this.save();
        this.loadLevel();
      }
    });
    e.levelPick.addEventListener('change', () => this.goTo(Number(e.levelPick.value)));
    e.prev.addEventListener('click', () => this.goTo(this.level - 1));
    e.next.addEventListener('click', () => this.goTo(this.level + 1));
    e.sound.addEventListener('click', () => {
      const i = MODES.indexOf(this.soundMode);
      this.soundMode = MODES[(i + 1) % MODES.length];
      this.sound.setMode(this.soundMode);
      this.save();
      this.updateHud();
    });
    e.auto.addEventListener('click', () => {
      this.autoX = !this.autoX;
      this.save();
      this.updateHud();
    });
    this.doc.getElementById('btn-restart').addEventListener('click', () => {
      this.marks = this.marks.map(() => '');
      for (let i = 0; i < this.marks.length; i++) this.drawCell(i);
      this.updateTokens();
      this.done = false;
      this.saveMarks();
      this.closeTray();
    });
    e.hint.addEventListener('click', () => {
      this.sound.unlock();
      this.closeTray();
      this.hint();
    });
    this.win.addEventListener('pointerdown', () => this.sound.unlock(), { capture: true });
    // Tapping anywhere outside the open options closes them, and that tap
    // does nothing else (no ✕, no guess, no hint).
    this.win.addEventListener(
      'pointerdown',
      (ev) => {
        if (!e.tray.classList.contains('open')) return;
        const t = ev.target;
        if (t && t.closest && (t.closest('#tray') || t.closest('#btn-settings'))) return;
        this.closeTray();
        this.eatClickUntil = this.win.performance.now() + 700;
        ev.stopPropagation();
        if (ev.cancelable) ev.preventDefault();
      },
      { capture: true },
    );
    this.win.addEventListener(
      'click',
      (ev) => {
        if (!this.eatClickUntil || this.win.performance.now() > this.eatClickUntil) return;
        this.eatClickUntil = 0;
        ev.stopPropagation();
        ev.preventDefault();
      },
      { capture: true },
    );
    this.doc.addEventListener('visibilitychange', () => {
      if (this.doc.visibilityState === 'hidden') {
        this.saveMarks();
        this.sound.pause();
      }
    });
    this.win.addEventListener('pagehide', () => this.saveMarks());
  }

  closeTray() {
    this.el.tray.classList.remove('open');
    this.el.gear.setAttribute('aria-expanded', 'false');
  }

  goTo(level) {
    const total = LEVELS[this.diff].length;
    level = Math.max(1, Math.min(total, level | 0));
    if (level === this.level && !this.done) return;
    this.levels[this.diff] = level;
    this.save();
    this.loadLevel();
  }

  bindResize() {
    const go = () => this.layout();
    this.win.addEventListener('resize', go);
    this.win.addEventListener('orientationchange', () => setTimeout(go, 120));
    if (this.win.visualViewport) this.win.visualViewport.addEventListener('resize', go);
  }

  // A line from the critter after a wrong guess. It fades on its own and
  // never takes taps, so play goes on underneath it.
  taunt(c) {
    const t = this.el.taunt;
    if (!t) return;
    const text = this.taunts.next(this.diff);
    this.lastTaunt = text;
    const face = critterSVG(this.kind, this.coats[this.lv.reg[c]], 'tpup');
    t.innerHTML = `<span class="tface">${face}</span><span class="ttext">${text}</span>`;
    t.className = '';
    void t.offsetWidth;
    t.className = 'show ' + this.kind;
    this.el.toast.classList.remove('show');
    clearTimeout(this.tauntTimer);
    this.tauntTimer = setTimeout(() => (t.className = ''), 4000);
  }

  toast(text, ms = 1400) {
    const t = this.el.toast;
    t.textContent = text;
    t.classList.add('show');
    clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => t.classList.remove('show'), ms);
  }

  later(fn, ms) {
    const id = setTimeout(fn, ms);
    this.timers.push(id);
  }

  clearTimers() {
    for (const id of this.timers) clearTimeout(id);
    this.timers = [];
  }
}
