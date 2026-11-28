// Every sound is synthesised here: no samples, no files, no network. Digs are filtered noise,
// placing is a wooden tick, prisms are a pentatonic bell, and a flip is a long whoosh with the
// world's pitch sliding through it. A quiet pad and slow plucks sit under play.
import { MUTE_KEY } from './config.js';

export function createAudio() {
  let ctx = null;
  let master = null;
  let noiseBuffer = null;
  let armed = false;
  let muted = readMute();
  let pluckClock = 0;
  let pluckStep = 0;
  let padStarted = false;

  function readMute() {
    try {
      return window.localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      return false;
    }
  }

  function ensure() {
    if (ctx) return ctx;
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    ctx = new Ctor();
    master = ctx.createGain();
    master.gain.value = muted ? 0 : 0.42;
    const shelf = ctx.createBiquadFilter();
    shelf.type = 'lowshelf';
    shelf.frequency.value = 220;
    shelf.gain.value = 3;
    master.connect(shelf).connect(ctx.destination);

    const length = ctx.sampleRate * 1.2;
    noiseBuffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = noiseBuffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < length; i += 1) {
      const white = Math.random() * 2 - 1;
      last = last * 0.72 + white * 0.28;
      data[i] = last;
    }
    return ctx;
  }

  function unlock() {
    armed = true;
    const c = ensure();
    if (!c) return;
    if (c.state === 'suspended') c.resume();
    if (!padStarted) {
      padStarted = true;
      startPad();
    }
  }

  function gainNode(value, at) {
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, at);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0002, value), at + 0.012);
    return g;
  }

  function tone(freq, { type = 'sine', dur = 0.18, gain = 0.16, slide = 0, delay = 0, detune = 0 } = {}) {
    if (!armed || muted || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const g = gainNode(gain, t0);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (detune) osc.detune.value = detune;
    if (slide) osc.frequency.exponentialRampToValueAtTime(Math.max(24, freq * slide), t0 + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(master);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  function noise({ dur = 0.15, gain = 0.12, freq = 900, q = 0.9, sweep = 0, type = 'bandpass', delay = 0, attack = 0.01 } = {}) {
    if (!armed || muted || !ensure()) return;
    const t0 = ctx.currentTime + delay;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.setValueAtTime(freq, t0);
    filter.Q.value = q;
    if (sweep) filter.frequency.exponentialRampToValueAtTime(Math.max(60, sweep), t0 + dur);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filter).connect(g).connect(master);
    src.start(t0);
    src.stop(t0 + dur + 0.05);
  }

  function startPad() {
    const t0 = ctx.currentTime;
    const pad = ctx.createGain();
    pad.gain.setValueAtTime(0.0001, t0);
    pad.gain.exponentialRampToValueAtTime(0.035, t0 + 4);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 520;
    filter.Q.value = 0.4;
    for (const [freq, detune, level] of [[110, -6, 0.5], [164.81, 7, 0.34], [220, 3, 0.18]]) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = freq;
      osc.detune.value = detune;
      const g = ctx.createGain();
      g.gain.value = level;
      osc.connect(g).connect(filter);
      osc.start(t0);
    }
    const wind = ctx.createBufferSource();
    wind.buffer = noiseBuffer;
    wind.loop = true;
    const windFilter = ctx.createBiquadFilter();
    windFilter.type = 'lowpass';
    windFilter.frequency.value = 380;
    const windGain = ctx.createGain();
    windGain.gain.value = 0.022;
    wind.connect(windFilter).connect(windGain).connect(filter);
    wind.start(t0);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const lfoGain = ctx.createGain();
    lfoGain.gain.value = 140;
    lfo.connect(lfoGain).connect(windFilter.frequency);
    lfo.start(t0);
    filter.connect(pad).connect(master);
  }

  const SCALE = [220, 261.63, 293.66, 329.63, 392, 440, 523.25];
  const GEM_NOTES = [523.25, 659.25, 783.99, 1046.5, 1318.5];

  function dig(id) {
    const tables = { 3: [1100, 0.1], 2: [520, 0.14], 4: [1500, 0.09], 1: [700, 0.12] };
    const [freq, gain] = tables[id] ?? [900, 0.11];
    const jitter = 0.88 + Math.random() * 0.26;
    noise({ dur: 0.11, gain, freq: freq * jitter, q: 1.2, sweep: freq * 0.45, type: 'bandpass' });
    tone(120 + Math.random() * 30, { type: 'triangle', dur: 0.09, gain: 0.07, slide: 0.7 });
  }

  function place(id) {
    const base = id === 3 ? 210 : id === 4 ? 300 : 250;
    tone(base, { type: 'triangle', dur: 0.1, gain: 0.12, slide: 0.86 });
    noise({ dur: 0.06, gain: 0.05, freq: 1200 + Math.random() * 400, q: 0.7, sweep: 500 });
  }

  function gem(which = 1) {
    const root = GEM_NOTES[Math.min(GEM_NOTES.length - 1, which)];
    for (let i = 0; i < 4; i += 1) {
      tone(root * (1 + i * 0.25), { type: 'sine', dur: 0.5, gain: 0.16 - i * 0.025, delay: i * 0.055 });
    }
    tone(root * 2, { type: 'triangle', dur: 0.7, gain: 0.06, delay: 0.12 });
    noise({ dur: 0.5, gain: 0.04, freq: 3200, q: 2.5, sweep: 5200, delay: 0.05, type: 'bandpass' });
  }

  function flip(up) {
    noise({ dur: 0.5, gain: 0.16, freq: up ? 180 : 1400, q: 0.6, sweep: up ? 1500 : 160, type: 'bandpass', attack: 0.03 });
    tone(up ? 180 : 260, { type: 'sine', dur: 0.55, gain: 0.1, slide: up ? 0.6 : 2 });
    tone(up ? 90 : 120, { type: 'triangle', dur: 0.4, gain: 0.08, slide: up ? 0.7 : 1.6, delay: 0.02 });
    noise({ dur: 0.3, gain: 0.05, freq: 600, q: 0.5, sweep: up ? 2000 : 200, delay: 0.16 });
  }

  function land(hard = 1) {
    tone(90, { type: 'sine', dur: 0.16, gain: 0.14 * hard, slide: 0.55 });
    noise({ dur: 0.12, gain: 0.05 * hard, freq: 420, q: 0.8, sweep: 180 });
  }

  function sizzle() {
    noise({ dur: 0.45, gain: 0.12, freq: 2600, q: 0.6, sweep: 700, type: 'highpass' });
    tone(140, { type: 'sawtooth', dur: 0.4, gain: 0.07, slide: 0.4 });
  }

  function win() {
    const notes = [392, 523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => tone(freq, { type: 'triangle', dur: 0.8, gain: 0.14, delay: i * 0.13 }));
    notes.forEach((freq, i) => tone(freq * 2, { type: 'sine', dur: 0.9, gain: 0.05, delay: 0.2 + i * 0.13 }));
    noise({ dur: 1.2, gain: 0.04, freq: 4000, q: 2, sweep: 6800, delay: 0.1 });
  }

  function lose() {
    tone(220, { type: 'triangle', dur: 0.6, gain: 0.12, slide: 0.45 });
    tone(165, { type: 'sine', dur: 0.8, gain: 0.1, slide: 0.4, delay: 0.12 });
    noise({ dur: 0.7, gain: 0.08, freq: 800, q: 0.5, sweep: 120 });
  }

  function click() {
    tone(660, { type: 'square', dur: 0.05, gain: 0.05, slide: 1.2 });
  }

  /** Slow, sparse plucks underneath play: one voice, a long decay, a pentatonic walk. */
  function tick(dt, mode) {
    if (!armed || muted || !ctx) return;
    pluckClock += dt;
    const every = mode === 'play' ? 2.4 : 3.6;
    if (pluckClock < every) return;
    pluckClock = 0;
    const note = SCALE[[0, 2, 4, 3, 5, 1, 4, 2][pluckStep % 8]] / 2;
    pluckStep += 1;
    tone(note, { type: 'triangle', dur: 1.6, gain: 0.035 });
    tone(note * 2.004, { type: 'sine', dur: 1.2, gain: 0.018, delay: 0.09 });
  }

  function setMuted(value) {
    muted = value;
    try {
      window.localStorage.setItem(MUTE_KEY, value ? '1' : '0');
    } catch {
      // Storage can be off; the mute then lasts this visit only.
    }
    if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : 0.42, ctx.currentTime, 0.08);
  }

  return {
    unlock, dig, place, gem, flip, land, sizzle, win, lose, click, tick,
    get muted() {
      return muted;
    },
    toggleMute: () => setMuted(!muted),
  };
}
