// Screen furniture. Every panel has its own corner and a solid backing, so
// no text ever sits on a kart, a wheel or another panel:
//   top-left lap + position + standings, top-centre title / race message,
//   top-right minimap, bottom-left item, bottom-right speed + drift,
//   bottom-centre controls strip (grid and pause only).

import { CENTER, SAMPLES, LAPS } from './track.js';
import { ITEMS } from './items.js';

export const W = 1280, H = 720;
const FONT = 'system-ui, sans-serif';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(13,17,40,0.93)';
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(125,249,255,0.45)'; ctx.lineWidth = 1.6; ctx.stroke();
}
function text(ctx, s, x, y, size, color, align = 'left', weight = 800) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.fillStyle = color; ctx.fillText(s, x, y);
}
export const ordinal = (n) => n + (['th', 'st', 'nd', 'rd'][n] || 'th');

export function drawHud(ctx, state) {
  const player = state.karts[0];
  const pos = state.standings.indexOf(player) + 1;

  // top-left: lap, position, live standings with livery chips
  panel(ctx, 16, 16, 196, 218);
  text(ctx, `LAP ${Math.min(player.lap, LAPS)}/${LAPS}`, 32, 42, 27, '#ffffff');
  text(ctx, ordinal(pos).toUpperCase(), 196, 42, 27, '#ffcf3f', 'right');
  ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.fillRect(32, 62, 164, 2);
  state.standings.forEach((kart, i) => {
    const y = 82 + i * 18.5;
    ctx.fillStyle = kart.livery.body;
    ctx.beginPath(); ctx.roundRect(32, y - 6, 14, 12, 3); ctx.fill();
    text(ctx, `${i + 1}. ${kart.livery.name}`, 54, y, 14,
      kart.isPlayer ? '#ffcf3f' : '#dfe6ff', 'left', kart.isPlayer ? 900 : 600);
    if (kart.finished) text(ctx, 'FIN', 196, y, 12, '#37e0a0', 'right');
  });

  // top-centre: title on the grid, race message while running
  if (state.phase === 'grid' || state.phase === 'countdown') {
    panel(ctx, W / 2 - 262, 16, 524, 64);
    text(ctx, 'AURORA VALE GRAND PRIX', W / 2, 40, 30, '#ffffff', 'center', 900);
    text(ctx, '8 karts · 3 laps · drift boost · comeback items · one shortcut', W / 2, 66, 14.5, '#a9f5e2', 'center', 600);
  } else if (state.message && state.time < state.messageUntil) {
    ctx.font = `900 24px ${FONT}`;
    const w = Math.max(300, ctx.measureText(state.message).width + 70);
    panel(ctx, W / 2 - w / 2, 16, w, 50);
    text(ctx, state.message, W / 2, 42, 24, '#ffcf3f', 'center', 900);
  }

  // top-right: minimap with every kart as a livery dot
  panel(ctx, W - 232, 16, 216, 176);
  text(ctx, 'AURORA VALE', W - 124, 36, 13, '#a9f5e2', 'center', 700);
  const mx = (x) => W - 124 + x * 0.082, my = (y) => 118 + y * 0.082;
  ctx.strokeStyle = '#8fa3d9'; ctx.lineWidth = 7; ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= SAMPLES; i += 6) {
    const c = CENTER[i % SAMPLES];
    i === 0 ? ctx.moveTo(mx(c.x), my(c.y)) : ctx.lineTo(mx(c.x), my(c.y));
  }
  ctx.closePath(); ctx.stroke();
  for (const kart of state.karts) {
    ctx.fillStyle = kart.livery.body;
    ctx.strokeStyle = kart.isPlayer ? '#ffffff' : 'rgba(10,12,30,0.7)';
    ctx.lineWidth = kart.isPlayer ? 2.4 : 1.2;
    ctx.beginPath(); ctx.arc(mx(kart.x), my(kart.y), kart.isPlayer ? 6 : 4.6, 0, 7);
    ctx.fill(); ctx.stroke();
  }

  // bottom-left: held item, big icon + name, or the roulette spin
  panel(ctx, 16, H - 118, 196, 102);
  text(ctx, 'ITEM', 32, H - 96, 13, '#a9f5e2', 'left', 700);
  text(ctx, 'SPACE', 196, H - 96, 13, '#8fa3d9', 'right', 700);
  if (player.rouletteT > 0) {
    const keys = Object.keys(ITEMS);
    const shown = ITEMS[keys[Math.floor(state.time * 12) % keys.length]];
    text(ctx, shown.icon, 64, H - 52, 40, shown.color, 'center', 900);
    text(ctx, '···', 140, H - 52, 24, '#ffffff', 'center');
  } else if (player.item) {
    const item = ITEMS[player.item];
    text(ctx, item.icon, 64, H - 52, 42, item.color, 'center', 900);
    text(ctx, item.label, 140, H - 52, 21, '#ffffff', 'center', 900);
  } else {
    text(ctx, 'grab a ? crate', 114, H - 52, 16, '#8fa3d9', 'center', 600);
  }

  // bottom-right: speed and drift charge meter
  panel(ctx, W - 232, H - 118, 216, 102);
  const kmh = Math.round(Math.abs(player.speed || 0) * 0.32);
  text(ctx, String(kmh), W - 110, H - 70, 38, player.boostT > 0 ? '#ffb03d' : '#ffffff', 'right', 900);
  text(ctx, 'km/h', W - 102, H - 62, 15, '#8fa3d9', 'left', 700);
  text(ctx, 'DRIFT', W - 216, H - 40, 13, '#a9f5e2', 'left', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  ctx.beginPath(); ctx.roundRect(W - 216, H - 30, 184, 11, 5); ctx.fill();
  const charge = Math.min(1, player.driftCharge / 1.25);
  if (charge > 0) {
    ctx.fillStyle = player.driftCharge > 1.25 ? '#ffb03d' : player.driftCharge > 0.55 ? '#3fa7ff' : '#e8ecf7';
    ctx.beginPath(); ctx.roundRect(W - 216, H - 30, 184 * charge, 11, 5); ctx.fill();
  }
  if (player.boostT > 0) text(ctx, 'BOOST!', W - 216, H - 100, 16, '#ffb03d', 'left', 900);

  // bottom-centre controls strip, clear of both corner panels
  if (state.phase === 'grid' || state.phase === 'countdown' || state.phase === 'finished') {
    panel(ctx, W / 2 - 330, H - 58, 660, 42);
    text(ctx, '↑ gas · ↓ brake · ← → steer · SHIFT drift · SPACE item · mouse hold = gas',
      W / 2, H - 36, 16.5, '#eef1ff', 'center', 700);
  }

  if (state.phase === 'grid') {
    panel(ctx, W - 372, H - 196, 300, 56);
    text(ctx, '▶  START RACE', W - 222, H - 167, 27, '#37e0a0', 'center', 900);
  }
  if (state.phase === 'countdown') {
    const n = Math.ceil(state.countdown);
    text(ctx, n > 0 ? String(n) : 'GO!', W / 2, 210, 110, n > 0 ? '#ffffff' : '#37e0a0', 'center', 900);
  }
  if (state.phase === 'finished') drawResults(ctx, state);
}

function drawResults(ctx, state) {
  panel(ctx, W / 2 - 270, 108, 540, 470);
  const player = state.karts[0];
  const pos = state.standings.indexOf(player) + 1;
  text(ctx, pos === 1 ? '🏆 YOU WIN THE VALE CUP!' : `FINISHED ${ordinal(pos).toUpperCase()}`,
    W / 2, 152, 33, '#ffcf3f', 'center', 900);
  text(ctx, 'Final standings · 3 laps', W / 2, 186, 16, '#a9f5e2', 'center', 600);
  state.standings.forEach((kart, i) => {
    const y = 226 + i * 38;
    if (kart.isPlayer) {
      ctx.fillStyle = 'rgba(255,207,63,0.16)';
      ctx.beginPath(); ctx.roundRect(W / 2 - 240, y - 17, 480, 34, 9); ctx.fill();
    }
    ctx.fillStyle = kart.livery.body;
    ctx.beginPath(); ctx.roundRect(W / 2 - 224, y - 10, 26, 20, 5); ctx.fill();
    text(ctx, `${i + 1}.`, W / 2 - 186, y, 20, '#ffffff', 'left', 900);
    text(ctx, kart.livery.name, W / 2 - 140, y, 20, kart.isPlayer ? '#ffcf3f' : '#eef1ff', 'left', 800);
    const t = kart.finishTime > 0 ? `${Math.floor(kart.finishTime / 60)}:${String(Math.floor(kart.finishTime % 60)).padStart(2, '0')}` : '—';
    text(ctx, t, W / 2 + 224, y, 18, '#a9f5e2', 'right', 700);
  });
  text(ctx, 'Press R to race again', W / 2, 548, 17, '#8fa3d9', 'center', 700);
}
