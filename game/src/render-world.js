// The valley at dusk: aurora-lit grass, a dark circuit with glowing edges,
// checkered start under a gantry, item crates, boost pads and the dirt cut.
// Everything is drawn from the one spline in track.js.

import { CENTER, SAMPLES, ROAD_HALF, CUT, atFrac, cutEnds, CRATE_ROWS, BOOST_PADS, pointAt, TRACK_LENGTH } from './track.js';
import { drawKart } from './kart-art.js';

function ribbon(ctx, half, style) {
  ctx.fillStyle = style;
  ctx.beginPath();
  for (let i = 0; i <= SAMPLES; i += 2) {
    const c = CENTER[i % SAMPLES];
    const x = c.x + c.nx * half, y = c.y + c.ny * half;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  for (let i = SAMPLES; i >= 0; i -= 2) {
    const c = CENTER[i % SAMPLES];
    ctx.lineTo(c.x - c.nx * half, c.y - c.ny * half);
  }
  ctx.closePath(); ctx.fill();
}

function edgeLine(ctx, half, style, width, dash) {
  ctx.strokeStyle = style; ctx.lineWidth = width; ctx.setLineDash(dash || []);
  ctx.beginPath();
  for (let i = 0; i <= SAMPLES; i += 2) {
    const c = CENTER[i % SAMPLES];
    const x = c.x + c.nx * half, y = c.y + c.ny * half;
    i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y);
  }
  ctx.closePath(); ctx.stroke(); ctx.setLineDash([]);
}

// deterministic scatter so the valley looks the same every load
function seeded(n) { let s = n; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }
const TREES = [];
{
  const rng = seeded(20261223);
  for (let i = 0; i < 260; i++) {
    const x = -1500 + rng() * 3000, y = -1250 + rng() * 2750;
    let near = false;
    for (let j = 0; j < SAMPLES; j += 6) {
      if ((CENTER[j].x - x) ** 2 + (CENTER[j].y - y) ** 2 < (ROAD_HALF + 55) ** 2) { near = true; break; }
    }
    if (!near) TREES.push({ x, y, r: 13 + rng() * 15, tone: rng() });
  }
}

function drawTerrain(ctx, cam) {
  const g = ctx.createLinearGradient(0, cam.y - 500, 0, cam.y + 500);
  g.addColorStop(0, '#1d2b52'); g.addColorStop(0.5, '#173d3a'); g.addColorStop(1, '#123324');
  ctx.fillStyle = g;
  ctx.fillRect(cam.x - 760, cam.y - 460, 1520, 920);
  // mowing bands on the grass
  ctx.fillStyle = 'rgba(255,255,255,0.028)';
  for (let i = -8; i < 8; i++) if (i % 2 === 0) ctx.fillRect(cam.x - 760, Math.floor((cam.y - 460) / 120) * 120 + i * 120, 1520, 60);
  for (const t of TREES) {
    if (Math.abs(t.x - cam.x) > 760 || Math.abs(t.y - cam.y) > 470) continue;
    ctx.fillStyle = 'rgba(4,10,20,0.35)';
    ctx.beginPath(); ctx.ellipse(t.x + 4, t.y + 7, t.r, t.r * 0.55, 0, 0, 7); ctx.fill();
    ctx.fillStyle = t.tone > 0.75 ? '#2e7d6b' : t.tone > 0.4 ? '#1f5c4d' : '#17493e';
    ctx.beginPath(); ctx.arc(t.x, t.y, t.r, 0, 7); ctx.fill();
    ctx.fillStyle = 'rgba(140,255,214,0.20)';
    ctx.beginPath(); ctx.arc(t.x - t.r * 0.3, t.y - t.r * 0.35, t.r * 0.45, 0, 7); ctx.fill();
  }
}

function drawCut(ctx) {
  const { a, b } = cutEnds();
  ctx.strokeStyle = '#8a6a44'; ctx.lineWidth = CUT.half * 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
  ctx.strokeStyle = '#a37f52'; ctx.lineWidth = CUT.half * 2 - 14;
  ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
}

function drawCutSign(ctx) {
  const { a, b } = cutEnds();
  // sign at the entrance
  const mx = a.x + (b.x - a.x) * 0.06, my = a.y + (b.y - a.y) * 0.06;
  ctx.save(); ctx.translate(mx, my - CUT.half - 16);
  ctx.fillStyle = '#20264a'; ctx.beginPath(); ctx.roundRect(-58, -15, 116, 30, 7); ctx.fill();
  ctx.strokeStyle = '#ffcf3f'; ctx.lineWidth = 2; ctx.stroke();
  ctx.fillStyle = '#ffcf3f'; ctx.font = 'bold 15px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('VALE CUT →', 0, 1);
  ctx.restore();
}

function drawStart(ctx, time) {
  const c = atFrac(0);
  ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(Math.atan2(c.ty, c.tx));
  // checkered line across the full road
  const sq = 14;
  for (let row = 0; row < 2; row++)
    for (let i = 0; i < Math.floor(ROAD_HALF * 2 / sq); i++) {
      ctx.fillStyle = (i + row) % 2 ? '#f4f6ff' : '#14161f';
      ctx.fillRect(-sq + row * sq, -ROAD_HALF + i * sq, sq, sq);
    }
  ctx.restore();
  // grid slots painted on the curve, exactly where the karts sit
  ctx.strokeStyle = 'rgba(244,246,255,0.5)'; ctx.lineWidth = 3;
  for (let r = 0; r < 4; r++) for (const lane of [-40, 40]) {
    const p = pointAt(-(96 + r * 82) / TRACK_LENGTH, lane);
    ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.angle);
    ctx.strokeRect(-30, -25, 60, 50);
    ctx.restore();
  }
  // gantry: two posts and a banner over the line
  const px = c.nx * (ROAD_HALF + 26), py = c.ny * (ROAD_HALF + 26);
  ctx.fillStyle = '#20264a';
  for (const s of [-1, 1]) {
    ctx.beginPath(); ctx.roundRect(c.x + px * s - 9, c.y + py * s - 9, 18, 18, 4); ctx.fill();
    ctx.fillStyle = '#ffcf3f'; ctx.beginPath(); ctx.arc(c.x + px * s, c.y + py * s, 5, 0, 7); ctx.fill();
    ctx.fillStyle = '#20264a';
  }
  ctx.save(); ctx.translate(c.x + c.tx * 52, c.y + c.ty * 52); ctx.rotate(Math.atan2(c.ny, c.nx));
  const w = (ROAD_HALF + 26) * 2;
  const g = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
  g.addColorStop(0, '#37e0a0'); g.addColorStop(0.5, '#3fa7ff'); g.addColorStop(1, '#b06bff');
  ctx.fillStyle = '#141a38'; ctx.beginPath(); ctx.roundRect(-w / 2, -21, w, 42, 9); ctx.fill();
  ctx.strokeStyle = g; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = '#ffffff'; ctx.font = '900 24px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText('★ AURORA VALE ★', 0, 1);
  ctx.restore();
  void time;
}

function drawCratesAndPads(ctx, state, time) {
  for (const pad of BOOST_PADS) {
    const c = atFrac(pad);
    ctx.save(); ctx.translate(c.x, c.y); ctx.rotate(Math.atan2(c.ty, c.tx));
    ctx.fillStyle = 'rgba(55,224,160,0.85)';
    for (let i = 0; i < 3; i++) {
      ctx.beginPath();
      ctx.moveTo(-26 + i * 22, -34); ctx.lineTo(-6 + i * 22, 0); ctx.lineTo(-26 + i * 22, 34);
      ctx.lineTo(-14 + i * 22, 0); ctx.closePath(); ctx.fill();
    }
    ctx.restore();
  }
  for (const crate of state.crates) {
    if (!crate.active) continue;
    const bob = Math.sin(time * 3 + crate.phase) * 3;
    ctx.save(); ctx.translate(crate.x, crate.y + bob); ctx.rotate(time * 0.9 + crate.phase);
    ctx.fillStyle = 'rgba(6,8,24,0.3)';
    ctx.beginPath(); ctx.ellipse(0, 16 - bob, 17, 6, 0, 0, 7); ctx.fill();
    const g = ctx.createLinearGradient(-16, -16, 16, 16);
    g.addColorStop(0, '#7df9ff'); g.addColorStop(0.5, '#3fa7ff'); g.addColorStop(1, '#b06bff');
    ctx.fillStyle = g; ctx.beginPath(); ctx.roundRect(-16, -16, 32, 32, 7); ctx.fill();
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 2.4; ctx.stroke();
    ctx.fillStyle = '#ffffff'; ctx.font = '900 21px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('?', 0, 1);
    ctx.restore();
  }
  void CRATE_ROWS;
}

export function drawWorld(ctx, state, cam) {
  drawTerrain(ctx, cam);
  drawCut(ctx);
  ribbon(ctx, ROAD_HALF + 13, '#e8ecf7');            // pale apron = clear edge
  ribbon(ctx, ROAD_HALF + 5, '#ff5d47');             // red kerb band
  ribbon(ctx, ROAD_HALF, '#2b3050');                 // asphalt
  edgeLine(ctx, ROAD_HALF - 3, 'rgba(244,246,255,0.9)', 3);
  edgeLine(ctx, -ROAD_HALF + 3, 'rgba(244,246,255,0.9)', 3);
  edgeLine(ctx, 0, 'rgba(255,207,63,0.5)', 4, [26, 30]); // centre dashes
  drawStart(ctx, state.time);
  drawCutSign(ctx);
  drawCratesAndPads(ctx, state, state.time);
  // slicks and seekers under the karts' labels but over the road
  for (const sl of state.slicks) {
    ctx.fillStyle = 'rgba(20,16,40,0.88)';
    ctx.beginPath(); ctx.ellipse(sl.x, sl.y, 24, 17, sl.age, 0, 7); ctx.fill();
    ctx.strokeStyle = 'rgba(176,107,255,0.8)'; ctx.lineWidth = 2; ctx.stroke();
  }
  const sorted = [...state.karts].sort((a, b) => a.y - b.y);
  for (const kart of sorted) {
    if (kart.drifting) {
      const tier = kart.driftCharge > 1.25 ? '#ffb03d' : kart.driftCharge > 0.55 ? '#3fa7ff' : '#e8ecf7';
      ctx.fillStyle = tier;
      for (let i = 0; i < 7; i++) {
        const a = kart.angle + Math.PI + (i - 3) * 0.22;
        ctx.beginPath();
        ctx.arc(kart.x + Math.cos(a) * (30 + i * 3), kart.y + Math.sin(a) * (30 + i * 3), 3.4 - i * 0.3, 0, 7);
        ctx.fill();
      }
    }
    drawKart(ctx, kart, state.time);
  }
  for (const s of state.seekers) {
    const pulse = 1 + Math.sin(state.time * 14) * 0.18;
    ctx.fillStyle = 'rgba(255,93,143,0.3)';
    ctx.beginPath(); ctx.arc(s.x, s.y, 21 * pulse, 0, 7); ctx.fill();
    ctx.fillStyle = '#ff5d8f';
    ctx.beginPath(); ctx.arc(s.x, s.y, 11 * pulse, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(s.x, s.y, 4.5, 0, 7); ctx.fill();
  }
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x - 3, p.y - 3, 6, 6);
  }
  ctx.globalAlpha = 1;
}
