// A tiny fake page so the real Game runs in Node: taps, guesses, hints, saving.
import { Game } from '../js/game.js';

export const BOARD = 360;

function el(tag = 'div') {
  const cls = new Set();
  const listeners = {};
  const e = {
    tag,
    textContent: '',
    _html: '',
    className: '',
    dataset: {},
    value: '',
    disabled: false,
    children: [],
    offsetWidth: 10,
    offsetHeight: 30,
    clientWidth: BOARD,
    style: { setProperty() {}, removeProperty() {} },
    classList: {
      add: (...c) => c.forEach((x) => cls.add(x)),
      remove: (...c) => c.forEach((x) => cls.delete(x)),
      toggle: (c, on) => ((on ?? !cls.has(c)) ? cls.add(c) : cls.delete(c)),
      contains: (c) => cls.has(c),
    },
    setAttribute() {},
    appendChild(ch) {
      this.children.push(ch);
      return ch;
    },
    remove() {},
    insertAdjacentHTML() {},
    addEventListener(t, fn) {
      (listeners[t] = listeners[t] || []).push(fn);
    },
    fire(t, ev) {
      for (const fn of listeners[t] || []) fn(ev);
    },
    setPointerCapture() {},
    closest: () => null,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: BOARD, height: BOARD }),
    set innerHTML(v) {
      this._html = v;
      const k = (v.match(/class="token"/g) || []).length;
      this.children = Array.from({ length: k }, () => el());
    },
    get innerHTML() {
      return this._html;
    },
  };
  return e;
}

export function makeGame(opts = {}) {
  const els = {};
  const doc = {
    getElementById: (id) => (els[id] = els[id] || el()),
    createElement: (t) => el(t),
    querySelectorAll: () => [],
    body: el('body'),
    documentElement: el('html'),
    addEventListener() {},
    visibilityState: 'visible',
  };
  els.play = el();
  els.play.getBoundingClientRect = () => ({ left: 0, top: 0, width: 390, height: 640 });
  const store = opts.store || new Map();
  let now = 1000;
  const win = {
    document: doc,
    localStorage: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
    addEventListener() {},
    performance: { now: () => now },
  };
  const sound = { calls: [], setMode() {}, unlock() {}, setTrack() {}, pause() {}, found() { this.calls.push('found'); }, wrong() { this.calls.push('wrong'); }, done() { this.calls.push('done'); }, hint() { this.calls.push('hint'); } };
  const game = new Game({ window: win, sound });
  if (opts.diff) game.diff = opts.diff;
  if (opts.level) game.levels[game.diff] = opts.level;
  game.start();
  const advance = (ms) => (now += ms);
  return { game, els, store, sound, advance };
}

let pid = 1;
// Tap the centre of a cell.
export function tapCell(h, cell) {
  const { game, els } = h;
  const n = game.lv.n;
  const size = (BOARD - 8) / n;
  const x = 4 + (cell % n) * size + size / 2;
  const y = 4 + Math.floor(cell / n) * size + size / 2;
  const id = pid++;
  const ev = { pointerId: id, clientX: x, clientY: y, preventDefault() {}, type: 'pointerdown' };
  els.board.fire('pointerdown', ev);
  els.board.fire('pointerup', { ...ev, type: 'pointerup' });
}

export function dragCells(h, cells) {
  const { game, els } = h;
  const n = game.lv.n;
  const size = (BOARD - 8) / n;
  const at = (c) => ({ clientX: 4 + (c % n) * size + size / 2, clientY: 4 + Math.floor(c / n) * size + size / 2 });
  const id = pid++;
  els.board.fire('pointerdown', { pointerId: id, ...at(cells[0]), preventDefault() {}, type: 'pointerdown' });
  for (const c of cells.slice(1)) els.board.fire('pointermove', { pointerId: id, ...at(c), type: 'pointermove' });
  els.board.fire('pointerup', { pointerId: id, ...at(cells[cells.length - 1]), type: 'pointerup' });
}
