// Tiny WebAudio synth: every sound is made in code, no audio files.
// The context is created on the first user gesture, as browsers require.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
  if (ctx && bgmGain) {
    const t = ctx.currentTime;
    bgmGain.gain.cancelScheduledValues(t);
    bgmGain.gain.setValueAtTime(bgmGain.gain.value, t);
    bgmGain.gain.linearRampToValueAtTime(muted ? 0 : bgmLevel, t + 0.4);
  }
}

export function isMuted() {
  return muted;
}

function ensure() {
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, start, dur, type = 'sine', gain = 0.12) {
  const ac = ensure();
  if (!ac || muted) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const t0 = ac.currentTime + start;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, t0);
  amp.gain.setValueAtTime(0, t0);
  amp.gain.linearRampToValueAtTime(gain, t0 + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(t0);
  osc.stop(t0 + dur + 0.05);
}

export function sfx(name) {
  if (muted) return;
  if (name === 'talk') tone(520, 0, 0.09, 'triangle', 0.06);
  else if (name === 'pickup') { tone(660, 0, 0.12, 'triangle'); tone(880, 0.09, 0.16, 'triangle'); }
  else if (name === 'deliver') { tone(523, 0, 0.14, 'triangle'); tone(659, 0.11, 0.14, 'triangle'); tone(784, 0.22, 0.3, 'triangle'); }
  else if (name === 'shell') { tone(1175, 0, 0.1, 'sine', 0.09); tone(1568, 0.07, 0.18, 'sine', 0.09); }
  else if (name === 'bell') { tone(1046, 0, 0.7, 'sine', 0.1); tone(1568, 0, 0.5, 'sine', 0.04); }
  else if (name === 'splash') tone(220, 0, 0.18, 'sine', 0.05);
  else if (name === 'blocked') tone(180, 0, 0.12, 'square', 0.035);
  else if (name === 'fanfare') { [523, 659, 784, 1046].forEach((f, i) => tone(f, i * 0.14, 0.4, 'triangle', 0.11)); }
}

// ---- Procedural BGM: soft waves + pentatonic plucks, no audio files. ----
// Starts only after a user gesture (autoplay policy), fades in slowly,
// sits well under the sfx, and thins out at night via updateBgm(dayT).
let bgmGain = null;
let bgmLevel = 0.5;
let bgmStarted = false;
let nightFactor = 0; // 0 = day, 1 = deep night
let noteTimer = null;
let padTimer = null;
let scaleIdx = 4;
// C major pentatonic across two octaves — always consonant, never busy.
const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25, 783.99];
const PAD_CHORDS = [[130.81, 196.0, 261.63], [110.0, 164.81, 220.0], [87.31, 130.81, 174.61], [98.0, 146.83, 196.0]];
let padIdx = 0;

function pluck(freq, gain) {
  const ac = ctx; if (!ac) return;
  const t0 = ac.currentTime;
  for (const [mult, g] of [[1, gain], [2, gain * 0.35], [3, gain * 0.12]]) {
    const osc = ac.createOscillator(); const amp = ac.createGain();
    osc.type = 'sine'; osc.frequency.value = freq * mult;
    amp.gain.setValueAtTime(0, t0);
    amp.gain.linearRampToValueAtTime(g, t0 + 0.02);
    amp.gain.exponentialRampToValueAtTime(0.0001, t0 + 2.6);
    osc.connect(amp).connect(bgmGain);
    osc.start(t0); osc.stop(t0 + 2.8);
  }
}

function pad() {
  const ac = ctx; if (!ac) return;
  const t0 = ac.currentTime;
  for (const freq of PAD_CHORDS[padIdx % PAD_CHORDS.length]) {
    const osc = ac.createOscillator(); const amp = ac.createGain();
    osc.type = 'triangle'; osc.frequency.value = freq;
    amp.gain.setValueAtTime(0, t0);
    amp.gain.linearRampToValueAtTime(0.016, t0 + 3.5);
    amp.gain.linearRampToValueAtTime(0.0001, t0 + 11);
    osc.connect(amp).connect(bgmGain);
    osc.start(t0); osc.stop(t0 + 11.2);
  }
  padIdx += 1;
}

function waves() {
  const ac = ctx; if (!ac) return;
  const len = ac.sampleRate * 4;
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  let last = 0;
  for (let i = 0; i < len; i += 1) { // pink-ish noise, looped
    const white = Math.random() * 2 - 1;
    last = last * 0.96 + white * 0.04;
    data[i] = last * 3.2;
  }
  const src = ac.createBufferSource(); src.buffer = buffer; src.loop = true;
  const filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
  const amp = ac.createGain(); amp.gain.value = 0.05;
  const lfo = ac.createOscillator(); lfo.frequency.value = 0.09; // ~11s swell
  const lfoGain = ac.createGain(); lfoGain.gain.value = 0.028;
  lfo.connect(lfoGain).connect(amp.gain);
  src.connect(filter).connect(amp).connect(bgmGain);
  src.start(); lfo.start();
}

function scheduleNote() {
  // Random walk on the pentatonic scale; night = sparser and lower.
  const restChance = 0.25 + nightFactor * 0.4;
  if (Math.random() > restChance) {
    scaleIdx = Math.max(0, Math.min(SCALE.length - 1, scaleIdx + [-2, -1, -1, 0, 1, 1, 2][Math.floor(Math.random() * 7)]));
    const octave = nightFactor > 0.6 && scaleIdx > 4 ? 0.5 : 1;
    pluck(SCALE[scaleIdx] * octave, 0.055);
    if (Math.random() < 0.22) setTimeout(() => pluck(SCALE[Math.max(0, scaleIdx - 2)] * octave, 0.04), 420);
  }
  const gap = 1900 + Math.random() * 1600 + nightFactor * 1800;
  noteTimer = setTimeout(scheduleNote, gap);
}

export function startBgm() {
  if (bgmStarted) { ensure(); return; }
  const ac = ensure(); if (!ac) return;
  bgmStarted = true;
  bgmGain = ac.createGain();
  bgmGain.gain.setValueAtTime(0, ac.currentTime);
  bgmGain.gain.linearRampToValueAtTime(muted ? 0 : bgmLevel, ac.currentTime + 3.5); // slow fade-in
  bgmGain.connect(ac.destination);
  waves(); pad(); scheduleNote();
  padTimer = setInterval(pad, 10500);
}

export function updateBgm(dayT) {
  // dayT: 0.84+ is night, wraps to dawn ~0.16 (see hud clockLabel).
  const night = dayT >= 0.84 || dayT < 0.05 ? 1 : dayT >= 0.72 ? (dayT - 0.72) / 0.12 : dayT < 0.16 ? 1 - (dayT - 0.05) / 0.11 : 0;
  nightFactor = Math.max(0, Math.min(1, night));
  bgmLevel = 0.5 - nightFactor * 0.18;
  if (ctx && bgmGain && !muted) {
    bgmGain.gain.setTargetAtTime(bgmLevel, ctx.currentTime, 2.5);
  }
}

export function bgmState() { return { started: bgmStarted, muted, nightFactor }; }
