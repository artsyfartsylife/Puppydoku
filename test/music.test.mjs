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

import { SONGS, INSTRUMENTS, KITS, songFor } from '../js/moods.js';
import { existsSync } from 'node:fs';

test('medium and hard have their own pieces, with sound files for every instrument', () => {
  for (const diff of ['medium', 'hard']) {
    assert.ok(SONGS[diff].length >= 3);
    for (const s of SONGS[diff]) {
      assert.equal(s.bars.length, 16, s.name);
      for (const b of s.bars) {
        assert.equal(b.chord.length, 5);
        for (const [step, inst, m] of b.ev) {
          assert.ok(step >= 0 && step < s.steps);
          assert.ok(inst === 'piano' || KITS[diff].includes(inst), s.name + ' uses ' + inst);
          if (inst === 'piano') assert.ok(m >= 36 && m <= 84);
        }
      }
    }
  }
  for (const k of Object.keys(INSTRUMENTS)) assert.ok(existsSync(new URL('../sounds/' + INSTRUMENTS[k].file + '.mp3', import.meta.url)), k);
  assert.equal(songFor('easy', 1), null);
  assert.equal(songFor('hard', 4).index, 0);
  assert.equal(songFor('medium', 2).song.name, SONGS.medium[1].name);
});

// A pretend audio device that records what gets played.
function fakeAudio() {
  const played = [];
  const param = () => ({ value: 1, setValueAtTime() {}, setTargetAtTime() {}, exponentialRampToValueAtTime() {}, cancelScheduledValues() {} });
  class Ctx {
    constructor() {
      this.currentTime = 0;
      this.state = 'running';
      this.destination = {};
    }
    createDynamicsCompressor() { return { threshold: param(), ratio: param(), connect() {} }; }
    createGain() { return { gain: param(), connect() {} }; }
    createBufferSource() {
      const src = { playbackRate: param(), connect() {}, start: (t) => played.push({ buf: src.buffer, t, rate: src.playbackRate.value }), stop() {} };
      return src;
    }
    resume() { return Promise.resolve(); }
    suspend() { return Promise.resolve(); }
    decodeAudioData(d, ok) { const b = { duration: 2, name: d.name }; ok(b); return Promise.resolve(b); }
  }
  const timers = [];
  const win = { AudioContext: Ctx, navigator: {}, setInterval: (f) => timers.push(f), clearInterval() {} };
  const fetch = async (u) => ({ ok: true, arrayBuffer: async () => ({ name: u.replace(/^sounds\/|\.mp3$/g, '') }) });
  return { win, fetch, played, timers };
}

test('hard plays guitar and drums, medium plays its eerie sounds, and easy stays piano', async () => {
  const f = fakeAudio();
  const s = new Sound({ window: f.win, fetch: f.fetch });
  s.setTrack(0, 'hard');
  s.unlock();
  await new Promise((r) => setTimeout(r, 20));
  for (let i = 0; i < 40; i++) {
    s.ctx.currentTime += 0.3;
    s.tick();
  }
  const names = new Set(f.played.map((p) => p.buf.name));
  for (const n of ['m_gtr', 'm_mute', 'm_kick', 'm_snare', 'm_hat', 'm_crash']) assert.ok(names.has(n), 'hard plays ' + n);

  f.played.length = 0;
  s.setTrack(2, 'medium');
  await new Promise((r) => setTimeout(r, 20));
  for (let i = 0; i < 120; i++) {
    s.ctx.currentTime += 0.3;
    s.tick();
  }
  const med = new Set(f.played.map((p) => p.buf.name));
  assert.ok(!med.has('m_gtr') && !med.has('m_kick'), 'no metal on medium');
  assert.ok(med.has('s_bowcym') && med.has('s_glock'), 'medium plays its own sounds');

  f.played.length = 0;
  s.setTrack(0, 'easy');
  for (let i = 0; i < 20; i++) {
    s.ctx.currentTime += 0.3;
    s.tick();
  }
  assert.ok(f.played.length > 0 && f.played.every((p) => /^p\d+$/.test(p.buf.name)), 'easy is piano only');

  s.setMode('off');
  s.setMode('music');
});
