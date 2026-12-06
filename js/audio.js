// Sound for Puppydoku: real recordings of a grand piano (Salamander Grand
// Piano by Alexander Holm, CC BY 3.0), the same notes Facet uses.
//   - background music, a new piece each level: soft piano on Easy
//     (music.js), eerie on Medium and heavy metal on Hard (moods.js, played
//     with more recorded instruments that load only when needed)
//   - small sounds: a happy little run of notes when you find a puppy, a low
//     soft note for a wrong guess, a rolled chord when the level is done.
// Modes: 'music' (music and sounds), 'sounds' (sounds only), 'off'.
//
// Sound never gets in the way of a tap: nothing here waits or throws. Notes
// that aren't loaded yet are skipped.

import { TRACKS, CHORDS } from './music.js';
import { SONGS, INSTRUMENTS, KITS, LEVEL } from './moods.js';

export const MODES = ['music', 'sounds', 'off'];
export const MODE_LABELS = { music: 'Sound: Music + effects', sounds: 'Sound: Effects only', off: 'Sound: Off' };
export const SAMPLES = [39, 42, 45, 48, 51, 54, 57, 60, 63, 66, 69, 72, 75, 78];
const MAX_VOICES = 40;
const MUSIC_VOL = 0.5;

export class Sound {
  constructor(opts = {}) {
    this.mode = 'music';
    this.win = opts.window || (typeof window !== 'undefined' ? window : null);
    this.fetchFn = opts.fetch || (typeof fetch !== 'undefined' ? (u) => fetch(u) : null);
    this.base = opts.base || 'sounds/';
    this.ctx = null;
    this.buffers = new Map();
    this.loading = null;
    this.voices = [];
    this.track = 0;
    this.nextTrack = 0;
    this.bar = 0;
    this.slot = 0;
    this.nextTime = 0;
    this.timer = null;
    this.style = 'easy';
    this.kit = new Map();
    this.kitLoading = new Set();
    this.choked = null;
  }

  setMode(mode) {
    if (!MODES.includes(mode)) mode = 'music';
    this.mode = mode;
    try {
      if (mode === 'off') {
        this.stopMusic();
        this.silence();
        if (this.ctx && this.ctx.state === 'running') {
          const p = this.ctx.suspend();
          if (p && p.catch) p.catch(() => {});
        }
      } else {
        this.unlock();
        if (mode === 'music') this.startMusic();
        else this.stopMusic();
      }
    } catch (e) {
      /* ignore */
    }
  }

  audio() {
    if (this.ctx) return this.ctx;
    const w = this.win;
    const AC = w && (w.AudioContext || w.webkitAudioContext);
    if (!AC) return null;
    // 'ambient' mixes with a video playing on the phone and follows the
    // silent switch.
    try {
      if (w.navigator && w.navigator.audioSession) w.navigator.audioSession.type = 'ambient';
    } catch (e) {
      /* ignore */
    }
    const ctx = new AC();
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -14;
    comp.ratio.value = 3;
    comp.connect(ctx.destination);
    this.fx = ctx.createGain();
    this.fx.gain.value = 0.8;
    this.fx.connect(comp);
    this.mus = ctx.createGain();
    this.mus.gain.value = LEVEL[this.style] || MUSIC_VOL;
    this.mus.connect(comp);
    this.ctx = ctx;
    return ctx;
  }

  load() {
    if (this.loading) return this.loading;
    const ctx = this.ctx;
    if (!ctx || !this.fetchFn) return Promise.resolve();
    const decode = (data) =>
      new Promise((resolve, reject) => {
        const p = ctx.decodeAudioData(data, resolve, reject);
        if (p && p.then) p.then(resolve, reject);
      });
    this.loading = Promise.allSettled(
      SAMPLES.map(async (m) => {
        const res = await this.fetchFn(this.base + 'p' + m + '.mp3');
        if (!res.ok) throw new Error('missing sound');
        this.buffers.set(m, await decode(await res.arrayBuffer()));
      })
    );
    return this.loading;
  }

  // Call from every tap: iOS only lets sound start from a touch.
  unlock() {
    if (this.mode === 'off') return;
    try {
      const ctx = this.audio();
      if (!ctx) return;
      if (ctx.state !== 'running') {
        const p = ctx.resume();
        if (p && p.catch) p.catch(() => {});
      }
      this.load();
      this.loadKit(this.style);
      if (this.mode === 'music') this.startMusic();
    } catch (e) {
      /* no sound here */
    }
  }

  pause() {
    this.stopMusic();
    if (this.ctx && this.ctx.state === 'running') {
      const p = this.ctx.suspend();
      if (p && p.catch) p.catch(() => {});
    }
  }

  ready() {
    return this.mode !== 'off' && !!this.ctx && this.buffers.size > 0;
  }

  note(midi, at, vol, len, bus) {
    let best = -1;
    let gap = 99;
    for (const m of this.buffers.keys()) {
      const d = Math.abs(m - midi);
      if (d < gap) {
        gap = d;
        best = m;
      }
    }
    if (best < 0) return;
    const ctx = this.ctx;
    const src = ctx.createBufferSource();
    src.buffer = this.buffers.get(best);
    src.playbackRate.value = Math.pow(2, (midi - best) / 12);
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, at);
    g.gain.setValueAtTime(vol, at + len);
    g.gain.exponentialRampToValueAtTime(0.0001, at + len + 1.0);
    src.connect(g);
    g.connect(bus || this.fx);
    src.start(at);
    src.stop(at + len + 1.05);
    this.voices.push({ src, g, bus, end: at + len + 1.05 });
    const now = ctx.currentTime;
    this.voices = this.voices.filter((x) => x.end > now);
    while (this.voices.length > MAX_VOICES) this.fade(this.voices.shift(), now);
  }

  fade(v, now) {
    try {
      v.g.gain.cancelScheduledValues(now);
      v.g.gain.setTargetAtTime(0.0001, now, 0.03);
      v.src.stop(now + 0.15);
    } catch (e) {
      /* already stopped */
    }
  }

  silence() {
    const now = this.ctx ? this.ctx.currentTime : 0;
    for (const v of this.voices) this.fade(v, now);
    this.voices = [];
  }

  safe(fn) {
    if (!this.ready()) return false;
    try {
      const ctx = this.ctx;
      if (ctx.state !== 'running') {
        const p = ctx.resume();
        if (p && p.catch) p.catch(() => {});
      }
      fn(ctx.currentTime + 0.005);
      return true;
    } catch (e) {
      return false;
    }
  }

  // ---- background music ------------------------------------------------

  // The piece for this level starts at the next bar. A new difficulty
  // switches style at once.
  setTrack(i, style = 'easy') {
    if (!SONGS[style]) style = 'easy';
    const n = this.list(style).length;
    const idx = ((i % n) + n) % n;
    if (style !== this.style) {
      this.style = style;
      this.track = idx;
      this.nextTrack = idx;
      this.bar = 0;
      this.slot = 0;
      this.nextTime = 0;
      try {
        this.cutMusic();
        this.loadKit(style);
        if (this.mus && this.ctx) this.mus.gain.setTargetAtTime(LEVEL[style] || MUSIC_VOL, this.ctx.currentTime, 0.15);
      } catch (e) {
        /* ignore */
      }
    } else {
      this.nextTrack = idx;
    }
  }

  list(style = this.style) {
    return SONGS[style] || TRACKS;
  }

  // Load the extra instruments a style needs. Missing ones are just skipped.
  loadKit(style) {
    const names = KITS[style];
    const ctx = this.ctx;
    if (!names || !ctx || !this.fetchFn) return;
    const decode = (data) =>
      new Promise((resolve, reject) => {
        const p = ctx.decodeAudioData(data, resolve, reject);
        if (p && p.then) p.then(resolve, reject);
      });
    for (const name of names) {
      if (this.kit.has(name) || this.kitLoading.has(name)) continue;
      this.kitLoading.add(name);
      (async () => {
        try {
          const res = await this.fetchFn(this.base + INSTRUMENTS[name].file + '.mp3');
          if (!res.ok) throw new Error('missing sound');
          this.kit.set(name, await decode(await res.arrayBuffer()));
        } catch (e) {
          this.kitLoading.delete(name);
        }
      })();
    }
  }

  // Quickly fade out the music that's playing (not the effects).
  cutMusic() {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    this.voices = this.voices.filter((v) => {
      if (v.bus !== this.mus) return true;
      this.fade(v, now);
      return false;
    });
    this.choked = null;
  }

  // One recorded instrument note, for the Medium and Hard music.
  hit(name, m, at, vol, hold) {
    const buf = this.kit.get(name);
    const inst = INSTRUMENTS[name];
    if (!buf || !inst) return;
    const ctx = this.ctx;
    const rate = inst.root != null && m != null ? Math.pow(2, (m - inst.root) / 12) : 1;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    src.playbackRate.value = rate;
    vol *= inst.gain || 1;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol, at);
    let end = at + buf.duration / rate;
    if (inst.choke) {
      // A guitar plays one chord at a time: the new one stops the last.
      const last = this.choked;
      if (last && last.end > at) {
        try {
          last.g.gain.cancelScheduledValues(at);
          last.g.gain.setTargetAtTime(0.0001, at, 0.012);
        } catch (e) {
          /* already gone */
        }
      }
      g.gain.setValueAtTime(vol, at + hold);
      g.gain.setTargetAtTime(0.0001, at + hold, 0.05);
      end = Math.min(end, at + hold + 0.4);
    }
    src.connect(g);
    g.connect(this.mus);
    src.start(at);
    src.stop(end + 0.02);
    const v = { src, g, bus: this.mus, end: end + 0.02 };
    if (inst.choke) this.choked = v;
    this.voices.push(v);
    const now = ctx.currentTime;
    this.voices = this.voices.filter((x) => x.end > now);
    while (this.voices.length > MAX_VOICES) this.fade(this.voices.shift(), now);
  }

  startMusic() {
    if (this.timer || !this.win || this.mode !== 'music') return;
    this.nextTime = 0;
    this.timer = this.win.setInterval(() => this.tick(), 60);
  }

  stopMusic() {
    if (this.timer && this.win) this.win.clearInterval(this.timer);
    this.timer = null;
  }

  // Look ahead a little and schedule the notes due soon.
  tick() {
    if (!this.ready() || this.ctx.state !== 'running') return;
    const ctx = this.ctx;
    try {
      if (this.nextTime < ctx.currentTime) this.nextTime = ctx.currentTime + 0.05;
      while (this.nextTime < ctx.currentTime + 0.35) {
        const tr = this.list()[this.track] || this.list()[0];
        if (this.bar >= tr.bars.length) this.bar = 0;
        this.playSlot(this.nextTime);
        const song = this.style !== 'easy';
        this.nextTime += song ? 60 / tr.bpm / tr.perBeat : 30 / tr.bpm;
        this.slot++;
        if (this.slot >= (song ? tr.steps : tr.pattern.length)) {
          this.slot = 0;
          this.bar++;
          if (this.bar >= tr.bars.length) this.bar = 0;
          if (this.nextTrack !== this.track && (this.bar % 4 === 0 || this.bar === 0)) {
            this.track = this.nextTrack;
            this.bar = 0;
          }
        }
      }
    } catch (e) {
      /* keep the game going */
    }
  }

  playSlot(t) {
    if (this.style !== 'easy') return this.playStep(t);
    const tr = TRACKS[this.track];
    const bar = tr.bars[this.bar];
    const ch = CHORDS[bar.chord];
    const step = 30 / tr.bpm;
    const p = tr.pattern[this.slot];
    if (p != null) {
      for (const k of [].concat(p)) this.note(ch[k], t, k === 0 ? 0.22 : 0.11, step * (k === 0 ? 3 : 1.6), this.mus);
    }
    const m = bar.tune[this.slot];
    if (m != null) {
      let len = 1;
      while (this.slot + len < bar.tune.length && bar.tune[this.slot + len] == null) len++;
      this.note(m, t, 0.2, step * len * 0.9, this.mus);
    }
  }

  playStep(t) {
    const tr = this.list()[this.track] || this.list()[0];
    const bar = tr.bars[this.bar] || tr.bars[0];
    const step = 60 / tr.bpm / tr.perBeat;
    for (const [at, inst, m, vol, len] of bar.ev) {
      if (at !== this.slot) continue;
      if (inst === 'piano') this.note(m, t, vol, step * len * 0.95, this.mus);
      else this.hit(inst, m, t, vol, step * len * 0.92);
    }
  }

  // Notes of the chord playing now, for sounds that fit the music.
  chordNow() {
    const tr = this.list()[this.track] || TRACKS[0];
    const bar = tr.bars[this.bar] || tr.bars[0];
    if (Array.isArray(bar.chord)) return bar.chord;
    return CHORDS[bar.chord] || CHORDS.C;
  }

  // ---- effects ----------------------------------------------------------

  found() {
    this.safe((t) => {
      const ch = this.chordNow();
      [ch[2] + 12, ch[3] + 12, ch[4] + 12].forEach((m, i) => this.note(m, t + i * 0.07, 0.32, 0.25));
    });
  }

  wrong() {
    this.safe((t) => {
      this.note(40, t, 0.26, 0.12);
      this.note(47, t + 0.01, 0.12, 0.1);
    });
  }

  tick2() {
    this.safe((t) => this.note(84, t, 0.05, 0.03));
  }

  hint() {
    this.safe((t) => {
      const ch = this.chordNow();
      this.note(ch[4] + 12, t, 0.18, 0.2);
    });
  }

  done() {
    this.safe((t) => {
      const ch = this.chordNow();
      const notes = [ch[0], ch[1], ch[2], ch[3], ch[4], ch[2] + 12, ch[3] + 12, ch[4] + 12];
      notes.forEach((m, i) => this.note(m, t + i * 0.06, i < 2 ? 0.3 : 0.26, 1.4));
    });
  }
}
