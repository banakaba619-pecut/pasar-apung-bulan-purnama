// Tiny WebAudio synth: water plips, lantern chimes, sambal pops.
// No audio files, everything is oscillators + filtered noise.
let ctx = null;
let muted = false;

export function setMuted(value) {
  muted = value;
}

export function isMuted() {
  return muted;
}

function ensure() {
  if (muted) return null;
  if (!ctx) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  if (ctx.state === 'suspended') ctx.resume();
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  const ac = ensure();
  if (!ac) return;
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  const now = ac.currentTime;
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, now + dur);
  amp.gain.setValueAtTime(gain, now);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start(now);
  osc.stop(now + dur + 0.02);
}

export function plip() {
  tone(620, 0.12, 'sine', 0.08, 240);
}

export function chime(streak) {
  const base = 523 * Math.pow(2, Math.min(streak, 8) / 12);
  tone(base, 0.22, 'triangle', 0.12);
  tone(base * 1.5, 0.3, 'sine', 0.07);
}

export function thud() {
  tone(140, 0.18, 'square', 0.06, 70);
}

export function splash() {
  const ac = ensure();
  if (!ac) return;
  const len = Math.floor(ac.sampleRate * 0.25);
  const buffer = ac.createBuffer(1, len, ac.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ac.createBufferSource();
  src.buffer = buffer;
  const filter = ac.createBiquadFilter();
  filter.type = 'lowpass';
  filter.frequency.value = 900;
  const amp = ac.createGain();
  amp.gain.value = 0.12;
  src.connect(filter).connect(amp).connect(ac.destination);
  src.start();
}

export function fanfare() {
  [523, 659, 784, 1046].forEach((f, i) => {
    setTimeout(() => tone(f, 0.35, 'triangle', 0.12), i * 110);
  });
}

export function bell() {
  tone(1568, 0.7, 'sine', 0.1);
  tone(2093, 0.5, 'sine', 0.05);
}
