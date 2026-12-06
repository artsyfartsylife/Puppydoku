import test from 'node:test';
import assert from 'node:assert/strict';
import { TRACKS, CHORDS, trackFor } from '../js/music.js';
import { Sound } from '../js/audio.js';

test('tracks parse and stay in the piano sample range', () => {
  assert.ok(TRACKS.length >= 4);
  for (const t of TRACKS) {
    assert.equal(t.bars.length, 16);
    for (const b of t.bars) for (const m of b.tune) if (m != null) assert.ok(m >= 36 && m <= 86, t.name);
  }
  for (const c of Object.values(CHORDS)) for (const m of c) assert.ok(m >= 36 && m <= 84);
  assert.equal(trackFor(1), 0);
  assert.equal(trackFor(5), 0);
  assert.equal(trackFor(2), 1);
});

test('sound with no audio device does nothing and never throws', () => {
  const s = new Sound({ window: { setInterval, clearInterval, navigator: {} }, fetch: null });
  s.setMode('music');
  s.found();
  s.wrong();
  s.done();
  s.tick();
  s.setMode('off');
  s.stopMusic();
});
