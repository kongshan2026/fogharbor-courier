// Tiny WebAudio synth: every sound is made in code, no audio files.
// The context is created on the first user gesture, as browsers require.

let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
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
