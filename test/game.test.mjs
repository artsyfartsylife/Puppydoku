import test from 'node:test';
import assert from 'node:assert/strict';
import { makeGame, tapCell, dragCells } from './harness.mjs';

const later = (ms) => new Promise((r) => setTimeout(r, ms));

test('single tap marks X, second tap later clears it', () => {
  const h = makeGame();
  tapCell(h, 0);
  assert.equal(h.game.marks[0], 'x');
  h.advance(1000);
  tapCell(h, 0);
  assert.equal(h.game.marks[0], '');
});

test('double tap on the right spot finds the puppy and auto-marks around it', () => {
  const h = makeGame();
  const c = [...h.game.lv.sol][0];
  tapCell(h, c);
  h.advance(150);
  tapCell(h, c);
  assert.equal(h.game.marks[c], 'p');
  assert.deepEqual(h.sound.calls, ['found']);
  for (const j of h.game.shape.attack[c]) assert.equal(h.game.marks[j], 'a');
});

test('double tap on a wrong spot turns it red', () => {
  const h = makeGame();
  const n = h.game.lv.n;
  let c = 0;
  while (h.game.lv.sol.has(c)) c++;
  tapCell(h, c);
  h.advance(100);
  tapCell(h, c);
  assert.equal(h.game.marks[c], 'w');
  assert.deepEqual(h.sound.calls, ['wrong']);
  h.advance(1000);
  tapCell(h, c); // stays red
  assert.equal(h.game.marks[c], 'w');
  assert.ok(n >= 5);
});

test('slow second tap is not a guess', () => {
  const h = makeGame();
  const c = [...h.game.lv.sol][0];
  tapCell(h, c);
  h.advance(600);
  tapCell(h, c);
  assert.equal(h.game.marks[c], '');
});

test('sliding marks a row of Xs', () => {
  const h = makeGame();
  dragCells(h, [0, 1, 2, 3]);
  assert.deepEqual(h.game.marks.slice(0, 4), ['x', 'x', 'x', 'x']);
  dragCells(h, [1, 2]);
  assert.deepEqual(h.game.marks.slice(0, 4), ['x', '', '', 'x']);
});

test('hints alone finish every kind of level, and the next level loads', async () => {
  for (const [diff, level] of [['easy', 1], ['medium', 50], ['hard', 120], ['hard', 200]]) {
    const h = makeGame({ diff, level });
    for (let k = 0; k < 200 && !h.game.done; k++) {
      h.game.hint();
      for (let i = 0; i < h.game.marks.length; i++) {
        const m = h.game.marks[i];
        if (m === 'p' || m === 'h') assert.ok(h.game.lv.sol.has(i), 'puppy on real spot');
        if (m === 'a') assert.ok(!h.game.lv.sol.has(i), `${diff} ${level}: hint X on puppy spot`);
      }
    }
    assert.ok(h.game.done, `${diff} ${level} finished by hints`);
    assert.ok(h.game.isSolved(diff, level));
    if (level < 200) {
      await later(1800);
      assert.equal(h.game.level, level + 1);
      assert.equal(h.game.done, false);
    }
    h.game.clearTimers();
  }
});

test('hint clears an X that sits on a puppy spot', () => {
  const h = makeGame();
  const c = [...h.game.lv.sol][1];
  tapCell(h, c);
  h.game.hint();
  assert.equal(h.game.marks[c], '');
});

test('progress is saved and comes back', () => {
  const h = makeGame();
  tapCell(h, 3);
  const h2 = makeGame({ store: h.store });
  assert.equal(h2.game.marks[3], 'x');
});

test('easy is a puppy, medium a snake, hard a dragon', () => {
  for (const [diff, kind] of [['easy', 'puppy'], ['medium', 'snake'], ['hard', 'dragon']]) {
    const h = makeGame({ diff });
    assert.equal(h.game.kind, kind);
    const c = [...h.game.lv.sol][0];
    tapCell(h, c);
    h.advance(150);
    tapCell(h, c);
    assert.equal(h.game.marks[c], 'p');
    const html = h.game.cells[c].mark.innerHTML;
    if (kind === 'puppy') assert.ok(!/snake|dragon/.test(html));
    else assert.ok(html.includes(`class="pup ${kind}"`), `${diff} shows a ${kind}`);
    assert.ok(h.game.el.how.innerHTML.endsWith(`place a ${kind}`));
  }
});

test('wrong guesses bring a line from the critter at the right miss', () => {
  for (const [diff, from] of [['easy', 2], ['medium', 2], ['hard', 3]]) {
    const h = makeGame({ diff });
    const wrong = [];
    for (let c = 0; wrong.length < 4; c++) if (!h.game.lv.sol.has(c)) wrong.push(c);
    const seen = [];
    wrong.forEach((c, k) => {
      h.game.lastTaunt = null;
      h.advance(1000);
      tapCell(h, c);
      h.advance(100);
      tapCell(h, c);
      assert.equal(h.game.marks[c], 'w');
      if (k + 1 < from) assert.equal(h.game.lastTaunt, null, `${diff}: quiet on miss ${k + 1}`);
      else {
        assert.ok(h.game.lastTaunt, `${diff}: line on miss ${k + 1}`);
        seen.push(h.game.lastTaunt);
      }
    });
    for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i], seen[i - 1]);
    assert.ok(h.game.el.taunt.className.startsWith('show'));
  }
});

test('a tap on the board while options are open only closes them', () => {
  const h = makeGame();
  h.game.el.tray.classList.add('open');
  tapCell(h, 0);
  assert.equal(h.game.el.tray.classList.contains('open'), false);
  assert.equal(h.game.marks[0], '');
  h.advance(1000);
  tapCell(h, 0);
  assert.equal(h.game.marks[0], 'x');
});
