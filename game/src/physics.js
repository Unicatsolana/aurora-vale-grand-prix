// Kart motion: velocity split into forward and lateral parts. Grip kills
// the lateral part; drifting keeps it, slides the kart, and charges a boost
// that fires on release. Off-road and the dirt cut both cost top speed.

import { roadInfo, SAMPLES } from './track.js';

export const TOP_SPEED = 430;

export function makeKart(livery, number, slot) {
  return {
    livery, number, isPlayer: number === 1,
    x: slot.x, y: slot.y, angle: slot.angle, vx: 0, vy: 0,
    steerVis: 0, drifting: false, driftCharge: 0, driftDir: 0,
    boostT: 0, shieldT: 0, spinT: 0, spinAngle: 0, immuneT: 0,
    item: null, rouletteT: 0, hint: slot.hint, progress: slot.progress,
    lap: 1, finished: false, finishTime: 0, laneSeed: number * 1.7,
    aiItemT: 4 + number, offroad: false,
  };
}

export function stepKart(kart, input, dt, events) {
  kart.boostT = Math.max(0, kart.boostT - dt);
  kart.shieldT = Math.max(0, kart.shieldT - dt);
  kart.immuneT = Math.max(0, kart.immuneT - dt);
  const info = roadInfo(kart.x, kart.y, kart.hint);
  // unwrap progress: nearest sample may jump backwards across the line
  let delta = info.index - kart.hint;
  if (delta > SAMPLES / 2) delta -= SAMPLES;
  if (delta < -SAMPLES / 2) delta += SAMPLES;
  kart.progress += delta / SAMPLES;
  kart.hint = info.index;
  kart.offroad = !info.onRoad && !info.onCut;
  kart.onCut = info.onCut && !info.onRoad;

  if (kart.spinT > 0) {
    kart.spinT -= dt;
    kart.spinAngle += dt * Math.PI * 2 / 1.05; // exactly one full turn
    kart.vx *= Math.exp(-2.6 * dt); kart.vy *= Math.exp(-2.6 * dt);
    kart.x += kart.vx * dt; kart.y += kart.vy * dt;
    return;
  }

  const fx = Math.cos(kart.angle), fy = Math.sin(kart.angle);
  let fwd = kart.vx * fx + kart.vy * fy;
  let lat = -kart.vx * fy + kart.vy * fx;

  const wantDrift = input.drift && Math.abs(input.steer) > 0.1 && fwd > 190;
  if (wantDrift && !kart.drifting) { kart.drifting = true; kart.driftDir = Math.sign(input.steer); kart.driftCharge = 0; }
  if (kart.drifting) {
    if (!input.drift || fwd < 120) {
      if (kart.driftCharge > 0.55) {
        kart.boostT = Math.max(kart.boostT, kart.driftCharge > 1.25 ? 1.35 : 0.8);
        events.push({ type: 'drift-boost', kart, tier: kart.driftCharge > 1.25 ? 2 : 1 });
      }
      kart.drifting = false; kart.driftCharge = 0;
    } else {
      kart.driftCharge += dt;
      kart.angle += kart.driftDir * 1.55 * dt * Math.min(1, fwd / 300);
    }
  }
  if (!kart.drifting) {
    const turn = 2.35 * Math.min(1, Math.abs(fwd) / 240) * (fwd < 0 ? -1 : 1);
    kart.angle += input.steer * turn * dt;
  }
  kart.steerVis += ((kart.drifting ? kart.driftDir : input.steer) - kart.steerVis) * Math.min(1, dt * 10);

  const surface = kart.offroad ? 0.52 : kart.onCut ? 0.82 : 1;
  const top = (kart.boostT > 0 ? TOP_SPEED * 1.42 : TOP_SPEED) * surface;
  if (input.gas) fwd += (kart.boostT > 0 ? 520 : 330) * dt;
  if (input.brake) fwd -= (fwd > 20 ? 460 : 190) * dt;
  fwd -= fwd * (input.gas ? 0.32 : 0.85) * dt;
  fwd = Math.max(-130, Math.min(top, fwd));
  // grip: lateral velocity dies fast normally, slowly while drifting
  lat *= Math.exp(-(kart.drifting ? 1.7 : 9) * dt);
  if (kart.drifting) lat += kart.driftDir * 130 * dt;

  const nfx = Math.cos(kart.angle), nfy = Math.sin(kart.angle);
  kart.vx = nfx * fwd - nfy * lat;
  kart.vy = nfy * fwd + nfx * lat;
  kart.x += kart.vx * dt; kart.y += kart.vy * dt;
  kart.speed = fwd;

  // deep grass past the apron bleeds speed hard: cutting the valley never pays
  if (Math.abs(info.lateral) > 128 && !info.onCut) {
    kart.vx *= Math.exp(-3 * dt); kart.vy *= Math.exp(-3 * dt);
  }
}
