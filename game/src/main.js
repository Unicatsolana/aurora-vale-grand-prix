// Aurora Vale Grand Prix — race director. Owns state, input, laps,
// standings and the camera; driving, items, art and HUD live in their files.

import { CENTER, SAMPLES, LAPS, CRATE_ROWS, BOOST_PADS, atFrac, pointAt } from './track.js';
import { ROSTER } from './kart-art.js';
import { makeKart, stepKart } from './physics.js';
import { aiInput } from './ai.js';
import { drawItemFor, useItem, stepProjectiles } from './items.js';
import { drawWorld } from './render-world.js';
import { drawHud, W, H, ordinal } from './hud.js';
import { startAudio, engineSound, sfx } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const SHOT = params.get('shot');
let seed = Number(params.get('seed') || 7);
const rng = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

let trackLength = 0;
for (let i = 0; i < SAMPLES; i++) {
  const a = CENTER[i], b = CENTER[(i + 1) % SAMPLES];
  trackLength += Math.hypot(b.x - a.x, b.y - a.y);
}
const fracOf = (dist) => dist / trackLength;

function gridSlot(slotIndex) {
  const row = Math.floor(slotIndex / 2);
  const lane = slotIndex % 2 === 0 ? -40 : 40;
  const back = 96 + row * 82;
  const p = pointAt(-fracOf(back), lane);
  return { ...p, hint: ((SAMPLES - Math.round(fracOf(back) * SAMPLES)) % SAMPLES), progress: -fracOf(back) };
}

function freshState() {
  const gridOrder = [1, 2, 3, 4, 0, 5, 6, 7]; // player starts 5th
  const karts = gridOrder.map((rosterIdx, slot) =>
    makeKart(ROSTER[rosterIdx], rosterIdx + 1, gridSlot(slot)));
  karts.sort((a, b) => a.number - b.number); // karts[0] is always the player
  const crates = [];
  for (const row of CRATE_ROWS) for (const lane of [-48, 0, 48]) {
    const p = pointAt(row, lane);
    crates.push({ x: p.x, y: p.y, active: true, respawnT: 0, phase: rng() * 6 });
  }
  return {
    phase: 'grid', time: 0, raceTime: 0, countdown: 0,
    karts, crates, seekers: [], slicks: [], particles: [],
    standings: [...karts].sort((a, b) => b.progress - a.progress),
    message: '', messageUntil: 0, cam: { x: karts[0].x, y: karts[0].y },
    padCooldown: 0, lastCount: 4, frozen: false,
  };
}
let state = freshState();
frameCamera(true);

const keys = {};
let mouseGas = false, mouseX = W / 2;
addEventListener('keydown', (e) => {
  keys[e.code] = true;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) e.preventDefault();
  startAudio();
  if ((e.code === 'Enter' || e.code === 'Space') && state.phase === 'grid') startRace();
  else if (e.code === 'Space' && state.phase === 'race') useItem(state, state.karts[0], pendingEvents);
  if (e.code === 'KeyR' && state.phase === 'finished') { state = freshState(); frameCamera(true); }
});
addEventListener('keyup', (e) => { keys[e.code] = false; });
canvas.addEventListener('pointerdown', (e) => {
  startAudio();
  const r = canvas.getBoundingClientRect();
  const x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H;
  if (state.phase === 'grid' && x > W - 390 && x < W - 55 && y > H - 215 && y < H - 125) startRace();
  else mouseGas = true;
});
addEventListener('pointerup', () => { mouseGas = false; });
canvas.addEventListener('pointermove', (e) => {
  const r = canvas.getBoundingClientRect();
  mouseX = (e.clientX - r.left) / r.width * W;
});

const pendingEvents = [];
function startRace() {
  if (state.phase !== 'grid') return;
  state.phase = 'countdown'; state.countdown = 3.2; state.lastCount = 4;
}
function say(message, seconds = 2.2) {
  state.message = message; state.messageUntil = state.time + seconds;
}
function burst(x, y, color, n = 16) {
  for (let i = 0; i < n; i++) {
    const a = rng() * Math.PI * 2, sp = 60 + rng() * 190;
    state.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, life: 0.9, color });
  }
}
function frameCamera(snap = false) {
  const p = state.karts[0];
  const tx = p.x + Math.cos(p.angle) * 105 + p.vx * 0.16;
  const ty = p.y + Math.sin(p.angle) * 80 + p.vy * 0.16;
  if (snap) { state.cam.x = tx; state.cam.y = ty; }
  else { state.cam.x += (tx - state.cam.x) * 0.08; state.cam.y += (ty - state.cam.y) * 0.08; }
}

function playerInput() {
  const steer = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0)
    || (mouseGas ? Math.max(-1, Math.min(1, (mouseX - W / 2) / 260)) : 0);
  return {
    steer,
    gas: !!(keys.ArrowUp || keys.KeyW || mouseGas),
    brake: !!(keys.ArrowDown || keys.KeyS),
    drift: !!(keys.ShiftLeft || keys.ShiftRight),
  };
}

function handleEvents(events) {
  for (const e of events) {
    if (e.type === 'drift-boost' && e.kart.isPlayer) { sfx.boost(); say(e.tier === 2 ? 'SUPER DRIFT BOOST!' : 'DRIFT BOOST!'); }
    if (e.type === 'turbo' && e.kart.isPlayer) { sfx.boost(); say('TURBO!'); }
    if (e.type === 'shield' && e.kart.isPlayer) { sfx.shield(); say('SHIELD UP'); }
    if (e.type === 'seeker' && e.kart.isPlayer) say('SEEKER AWAY!');
    if (e.type === 'spin') {
      burst(e.kart.x, e.kart.y, '#ffd23f', 18);
      if (e.kart.isPlayer) { sfx.hit(); say('SPUN OUT!'); }
      else if (state.standings.indexOf(e.kart) < state.standings.indexOf(state.karts[0])) say(`${e.kart.livery.name} SPUN!`);
    }
    if (e.type === 'shield-block' && e.kart.isPlayer) { sfx.shield(); say('SHIELD BLOCKED IT!'); }
  }
}

function update(dt) {
  state.time += dt;
  const events = pendingEvents.splice(0);
  if (state.phase === 'countdown') {
    state.countdown -= dt;
    const n = Math.ceil(state.countdown);
    if (n !== state.lastCount && n >= 0) { state.lastCount = n; n > 0 ? sfx.count() : sfx.go(); }
    if (state.countdown <= 0) { state.phase = 'race'; say('GO!', 1.2); }
  }
  const racing = state.phase === 'race';
  if (racing) state.raceTime += dt;

  for (const kart of state.karts) {
    if (kart.rouletteT > 0) {
      kart.rouletteT -= dt;
      if (kart.rouletteT <= 0) {
        kart.item = drawItemFor(state.standings.indexOf(kart) + 1, rng);
        if (kart.isPlayer) sfx.pickup();
      }
    }
    const input = !racing ? { steer: 0, gas: false, brake: false, drift: false }
      : kart.isPlayer ? playerInput() : aiInput(state, kart, dt, events);
    if (racing || kart.spinT > 0) stepKart(kart, input, dt, events);
    const newLap = Math.max(1, Math.floor(kart.progress) + 1);
    if (racing && newLap > kart.lap && newLap <= LAPS) {
      kart.lap = newLap;
      if (kart.isPlayer) { sfx.lap(); say(newLap === LAPS ? 'FINAL LAP!' : `LAP ${newLap}/${LAPS}`); }
    }
    if (racing && !kart.finished && kart.progress >= LAPS) {
      kart.finished = true; kart.finishTime = state.raceTime;
      if (kart.isPlayer) finishRace();
    }
  }
  // gentle kart-to-kart shoving
  for (let i = 0; i < state.karts.length; i++) for (let j = i + 1; j < state.karts.length; j++) {
    const a = state.karts[i], b = state.karts[j];
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d > 0.01 && d < 44) {
      const push = (44 - d) / 2, ux = dx / d, uy = dy / d;
      a.x -= ux * push; a.y -= uy * push; b.x += ux * push; b.y += uy * push;
    }
  }
  // crates
  for (const crate of state.crates) {
    if (!crate.active) { crate.respawnT -= dt; if (crate.respawnT <= 0) crate.active = true; continue; }
    for (const kart of state.karts) {
      if (!kart.item && kart.rouletteT <= 0 && Math.hypot(kart.x - crate.x, kart.y - crate.y) < 34) {
        crate.active = false; crate.respawnT = 6; kart.rouletteT = 0.65;
        burst(crate.x, crate.y, '#7df9ff', 12);
        break;
      }
    }
  }
  // boost pads
  state.padCooldown = Math.max(0, state.padCooldown - dt);
  for (const kart of state.karts) for (const pad of BOOST_PADS) {
    const c = atFrac(pad);
    if (Math.hypot(kart.x - c.x, kart.y - c.y) < 58 && kart.boostT < 0.4) {
      kart.boostT = 0.9;
      if (kart.isPlayer && state.padCooldown <= 0) { sfx.boost(); state.padCooldown = 1.5; }
    }
  }
  if (racing) stepProjectiles(state, dt, events);
  for (const p of state.particles) {
    p.life -= dt * 0.8; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 260 * dt;
  }
  state.particles = state.particles.filter((p) => p.life > 0);
  state.standings = [...state.karts].sort((a, b) =>
    (b.finished - a.finished) || (a.finished && b.finished ? a.finishTime - b.finishTime : b.progress - a.progress));
  handleEvents(events);
  frameCamera();
  const player = state.karts[0];
  engineSound(Math.min(1, Math.abs(player.speed || 0) / 430), player.drifting);
  status.textContent = `Lap ${player.lap} of ${LAPS}, position ${ordinal(state.standings.indexOf(player) + 1)} of 8`;
}

function finishRace() {
  state.phase = 'finished';
  for (const kart of state.karts) {
    if (!kart.finished) {
      kart.finished = true;
      kart.finishTime = state.raceTime + Math.max(0, (LAPS - kart.progress)) * trackLength / 330;
    }
  }
  sfx.fanfare();
  const colors = ['#ffcf3f', '#37e0a0', '#ff5d8f', '#3fa7ff', '#b06bff'];
  for (let i = 0; i < 5; i++)
    burst(state.karts[0].x + (rng() - 0.5) * 500, state.karts[0].y - 160 - rng() * 120, colors[i], 26);
}

// --- screenshot scenes: the real game, staged at a chosen race moment ---
function place(kart, frac, lane, progress, speed = 360) {
  const p = pointAt(frac, lane);
  kart.x = p.x; kart.y = p.y; kart.angle = p.angle;
  kart.vx = Math.cos(p.angle) * speed; kart.vy = Math.sin(p.angle) * speed;
  kart.speed = speed; kart.progress = progress;
  kart.hint = ((Math.round(frac * SAMPLES) % SAMPLES) + SAMPLES) % SAMPLES;
  kart.lap = Math.min(LAPS, Math.floor(progress) + 1);
}
function stageShot(name) {
  const [you, vega, orion, lyra, comet, nova, astra, pico] = state.karts;
  state.frozen = true;
  if (name === 'cover') {
    state.phase = 'grid'; frameCamera(true);
    state.cam.x += Math.cos(you.angle) * 90; state.cam.y += Math.sin(you.angle) * 70;
  } else if (name === 'race') {
    state.phase = 'race'; state.time = 74;
    place(you, 0.918, -16, 1.918, 540); you.boostT = 1.2; you.item = 'seeker';
    place(vega, 0.933, 34, 1.933); place(orion, 0.927, -54, 1.927);
    place(lyra, 0.908, 46, 1.908); place(comet, 0.901, -34, 1.901);
    place(nova, 0.894, 20, 1.894); place(astra, 0.887, -46, 1.887); place(pico, 0.880, 38, 1.880);
    state.seekers.push({ x: you.x + Math.cos(you.angle) * 150, y: you.y + Math.sin(you.angle) * 150, vx: 0, vy: 0, target: vega, owner: you, age: 1 });
    say('SEEKER AWAY! · TURBO BOOST', 99);
    state.standings = [...state.karts].sort((a, b) => b.progress - a.progress);
    frameCamera(true);
  } else if (name === 'drift') {
    state.phase = 'race'; state.time = 131;
    place(you, 0.532, -6, 2.532, 400);
    you.drifting = true; you.driftDir = 1; you.driftCharge = 1.45; you.shieldT = 5; you.item = 'turbo';
    you.angle += 0.5; you.steerVis = 1;
    place(vega, 0.548, 42, 2.548); place(orion, 0.520, -48, 2.520);
    place(lyra, 0.508, 30, 2.508); place(comet, 0.498, -24, 2.498);
    place(nova, 0.488, 44, 2.488); place(astra, 0.478, -40, 2.478); place(pico, 0.468, 20, 2.468);
    say('FINAL LAP · SUPER DRIFT CHARGED', 99);
    state.standings = [...state.karts].sort((a, b) => b.progress - a.progress);
    frameCamera(true);
    state.cam.x += 175; state.cam.y -= 25;
  } else if (name === 'finish') {
    state.phase = 'race'; state.time = 188;
    place(you, 0.012, 0, 3.012, 300);
    const rest = [vega, orion, lyra, comet, nova, astra, pico];
    rest.forEach((kart, i) => place(kart, 0.995 - i * 0.012, (i % 2 ? 42 : -42), 2.995 - i * 0.012, 320));
    you.finished = true; you.finishTime = 187.4;
    rest.forEach((kart, i) => { kart.finished = true; kart.finishTime = 189.1 + i * 2.3; });
    state.standings = [you, ...rest];
    state.phase = 'finished';
    const colors = ['#ffcf3f', '#37e0a0', '#ff5d8f', '#3fa7ff', '#b06bff'];
    for (let i = 0; i < 90; i++)
      state.particles.push({ x: you.x + (rng() - 0.5) * 900, y: you.y - 260 + rng() * 420, vx: 0, vy: 40, life: 0.55 + rng() * 0.45, color: colors[i % 5] });
    frameCamera(true);
    state.cam.x += 300;
  }
}
if (SHOT) stageShot(SHOT);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  if (!state.frozen) update(dt);
  ctx.save();
  ctx.translate(W / 2 - state.cam.x, H / 2 - state.cam.y);
  drawWorld(ctx, state, state.cam);
  ctx.restore();
  // aurora ribbons across the top of the dusk sky
  for (let band = 0; band < 3; band++) {
    ctx.strokeStyle = ['rgba(55,224,160,0.20)', 'rgba(63,167,255,0.16)', 'rgba(176,107,255,0.14)'][band];
    ctx.lineWidth = 16 - band * 4;
    ctx.beginPath();
    for (let x = 0; x <= W; x += 32)
      ctx.lineTo(x, 26 + band * 17 + Math.sin(x / 190 + state.time * 0.4 + band) * 11);
    ctx.stroke();
  }
  drawHud(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// hooks for automated playtest evidence (read-only state + start)
window.__kart = { get state() { return state; }, startRace, center: CENTER, samples: SAMPLES };
