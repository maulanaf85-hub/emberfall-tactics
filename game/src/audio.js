// Procedural WebAudio: no audio files. Sword, bow, magic, heal, UI and a quiet war-drum loop.
let ctx = null, muted = false, drumTimer = null;
export function initAudio() {
  if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
  if (ctx) startDrums();
}
export function toggleMute() { muted = !muted; return muted; }
export function isMuted() { return muted; }
function tone(freq, dur, type = 'sine', vol = 0.12, slideTo = null, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(30, slideTo), t + dur);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + dur + 0.02);
}
function noise(dur, vol = 0.1, freq = 1200, delay = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + delay;
  const len = Math.max(1, ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, len, ctx.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
  const src = ctx.createBufferSource(); src.buffer = buf;
  const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = freq;
  const g = ctx.createGain(); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  src.connect(f).connect(g).connect(ctx.destination); src.start(t);
}
export const sfx = {
  select: () => tone(660, 0.07, 'triangle', 0.06),
  move: () => { noise(0.12, 0.05, 500); tone(180, 0.1, 'sine', 0.04, 120); },
  sword: () => { noise(0.16, 0.14, 2600); tone(900, 0.14, 'sawtooth', 0.05, 220); },
  bow: () => { noise(0.2, 0.1, 1800); tone(1200, 0.18, 'sine', 0.05, 500); },
  magic: () => { tone(320, 0.35, 'sawtooth', 0.07, 980); tone(640, 0.3, 'triangle', 0.06, 1400, 0.05); },
  boom: () => { noise(0.5, 0.22, 220); tone(90, 0.5, 'sine', 0.2, 40); },
  heal: () => { [523, 659, 784].forEach((f, i) => tone(f, 0.22, 'sine', 0.07, null, i * 0.09)); },
  hurt: () => tone(200, 0.16, 'square', 0.07, 90),
  miss: () => noise(0.14, 0.07, 3200),
  death: () => { tone(320, 0.6, 'triangle', 0.1, 60); noise(0.4, 0.08, 400); },
  turn: () => { tone(440, 0.12, 'triangle', 0.08); tone(660, 0.16, 'triangle', 0.08, null, 0.1); },
  victory: () => { [392, 523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.1, null, i * 0.14)); },
  defeat: () => { [392, 330, 262, 196].forEach((f, i) => tone(f, 0.5, 'triangle', 0.1, null, i * 0.2)); },
};
function startDrums() {
  let beat = 0;
  const pattern = [1, 0, 0.5, 0, 1, 0, 0.7, 0.4];
  drumTimer = setInterval(() => {
    if (!ctx || muted) return;
    const v = pattern[beat++ % pattern.length];
    if (v) { tone(72, 0.28, 'sine', 0.10 * v, 48); noise(0.06, 0.02 * v, 900); }
    if (beat % 16 === 0) tone(196, 1.4, 'triangle', 0.025); // low war-horn pad
  }, 430);
}
