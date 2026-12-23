// Tiny WebAudio synth: engine hum, drift screech, pickup, boost, hit, fanfare.
// No audio files, nothing loads over the network.

let ctx = null, engine = null, engineGain = null;

export function startAudio() {
  if (ctx) { ctx.resume(); return; }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    engine = ctx.createOscillator(); engine.type = 'sawtooth'; engine.frequency.value = 60;
    const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'; filter.frequency.value = 420;
    engineGain = ctx.createGain(); engineGain.gain.value = 0;
    engine.connect(filter).connect(engineGain).connect(ctx.destination);
    engine.start();
  } catch { ctx = null; }
}

export function engineSound(speedRatio, drifting) {
  if (!ctx) return;
  engine.frequency.value = 55 + speedRatio * 165 + (drifting ? 30 : 0);
  engineGain.gain.value = 0.018 + speedRatio * 0.03;
}

function blip(freq, dur, type = 'square', vol = 0.06, slide = 0) {
  if (!ctx) return;
  const o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.value = freq;
  if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), ctx.currentTime + dur);
  g.gain.setValueAtTime(vol, ctx.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + dur);
  o.connect(g).connect(ctx.destination);
  o.start(); o.stop(ctx.currentTime + dur);
}

export const sfx = {
  count: () => blip(440, 0.16),
  go: () => blip(880, 0.4, 'square', 0.08),
  pickup: () => { blip(660, 0.09); setTimeout(() => blip(990, 0.12), 70); },
  boost: () => blip(300, 0.45, 'sawtooth', 0.05, 700),
  hit: () => blip(220, 0.35, 'triangle', 0.09, -140),
  shield: () => blip(520, 0.25, 'sine', 0.07, 260),
  lap: () => { blip(784, 0.12); setTimeout(() => blip(1046, 0.18), 110); },
  fanfare: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => blip(f, 0.3, 'square', 0.07), i * 140)),
};
