// Rival drivers: aim at a point up the racing line, pick a lane that wanders
// per kart, brake for sharp bends, and use items after a human-ish delay.
// Rubber-banding is gentle and capped so comebacks come from items, not magic.

import { CENTER, SAMPLES } from './track.js';
import { useItem } from './items.js';

function wrapAngle(a) {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

export function aiInput(state, kart, dt, events) {
  const look = Math.round(16 + Math.abs(kart.speed || 0) * 0.032);
  const idx = ((kart.hint + look) % SAMPLES + SAMPLES) % SAMPLES;
  const c = CENTER[idx];
  const lane = Math.sin(state.time * 0.35 + kart.laneSeed) * 18;
  const tx = c.x + c.nx * lane, ty = c.y + c.ny * lane;
  const want = Math.atan2(ty - kart.y, tx - kart.x);
  const diff = wrapAngle(want - kart.angle);
  const bend = Math.abs(wrapAngle(Math.atan2(CENTER[(idx + 18) % SAMPLES].ty, CENTER[(idx + 18) % SAMPLES].tx)
    - Math.atan2(c.ty, c.tx)));
  const player = state.karts[0];
  const gap = kart.progress - player.progress;
  const rubber = Math.max(0.93, Math.min(1.05, 1 - gap * 0.05));
  const cruise = kart.livery.skill * rubber;
  const speedNow = Math.abs(kart.speed || 0);
  const cornerFactor = bend > 0.75 ? 0.74 : bend > 0.45 ? 0.88 : 1;
  const targetSpeed = 430 * cruise * cornerFactor;
  const input = {
    steer: Math.max(-1, Math.min(1, diff * 3)),
    gas: speedNow < targetSpeed,
    brake: speedNow > targetSpeed + 45,
    drift: bend > 0.4 && speedNow > 300 && Math.abs(diff) > 0.3,
  };
  if (kart.item) {
    kart.aiItemT -= dt;
    if (kart.aiItemT <= 0) { useItem(state, kart, events); kart.aiItemT = 5 + kart.number; }
  }
  return input;
}
