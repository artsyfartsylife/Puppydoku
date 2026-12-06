import test from 'node:test';
import assert from 'node:assert/strict';
import { LEVELS } from '../js/levels.js';
import { solutions, grade, makeShape, newState, place, nextStep, apply, solved } from '../js/logic.js';
import { decodeLevel, colorRegions } from '../js/game.js';
import { hashSeed } from '../js/rng.js';

test('200 levels per difficulty, sizes grow', () => {
  for (const d of ['easy', 'medium', 'hard']) assert.equal(LEVELS[d].length, 200);
  assert.equal(LEVELS.easy[0][0], 5);
  assert.equal(LEVELS.hard[199][0], 10);
});

test('every level has exactly one answer, and it is the stored one', () => {
  for (const d of ['easy', 'medium', 'hard'])
    LEVELS[d].forEach((e, i) => {
      const { n, reg, answer } = decodeLevel(e);
      assert.equal(reg.length, n * n);
      assert.equal(new Set(reg).size, n, `${d} ${i + 1} colors`);
      const sols = solutions(n, reg, 2);
      assert.equal(sols.length, 1, `${d} ${i + 1} unique`);
      assert.deepEqual(sols[0], answer);
    });
});

test('every level can be solved by reasoning (what hints use)', () => {
  for (const d of ['easy', 'medium', 'hard'])
    LEVELS[d].forEach((e, i) => {
      const { n, reg } = decodeLevel(e);
      const g = grade(n, reg);
      assert.ok(g.ok, `${d} ${i + 1}`);
      if (d === 'easy') assert.ok(g.max <= 2, `easy ${i + 1} too hard`);
    });
});

test('hint steps never rule out a real puppy spot', () => {
  for (const d of ['easy', 'medium', 'hard'])
    for (let i = 0; i < 200; i += 7) {
      const { n, reg, sol } = decodeLevel(LEVELS[d][i]);
      const shape = makeShape(n, reg);
      const s = newState(shape);
      for (let k = 0; k < 400 && !solved(shape, s); k++) {
        const st = nextStep(shape, s);
        assert.ok(st);
        if (st.kind === 'place') assert.ok(sol.has(st.cells[0]));
        else for (const c of st.cells) assert.ok(!sol.has(c));
        apply(shape, s, st);
      }
      assert.ok(solved(shape, s));
    }
});

test('region colors are all different', () => {
  for (const d of ['easy', 'hard']) {
    const { n, reg } = decodeLevel(LEVELS[d][10]);
    const cols = colorRegions(n, reg, hashSeed(d));
    assert.equal(new Set(cols).size, n);
  }
});
