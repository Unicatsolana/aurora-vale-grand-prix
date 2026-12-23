// Drawing one kart, top-down, at a sane proportion: four wheels with hubs, a
// tapered body, cockpit, driver with helmet and visor, rear wing, exhausts
// and a number roundel. Rivals use the exact same drawing as the player,
// only the livery changes — no stick figures anywhere on the grid.

export const ROSTER = [
  { name: 'YOU',   body: '#ffcf3f', trim: '#20264a', helmet: '#ff5d47', skill: 1 },
  { name: 'VEGA',  body: '#ff5d8f', trim: '#3a1030', helmet: '#ffffff', skill: 0.985 },
  { name: 'ORION', body: '#3fa7ff', trim: '#0d2a4a', helmet: '#ffd23f', skill: 0.975 },
  { name: 'LYRA',  body: '#37e0a0', trim: '#08382a', helmet: '#20264a', skill: 0.965 },
  { name: 'COMET', body: '#b06bff', trim: '#2a1050', helmet: '#7df9ff', skill: 0.955 },
  { name: 'NOVA',  body: '#ff8a3d', trim: '#4a2008', helmet: '#20264a', skill: 0.945 },
  { name: 'ASTRA', body: '#f2f4ff', trim: '#8a2be2', helmet: '#ff5d8f', skill: 0.935 },
  { name: 'PICO',  body: '#4dd0e1', trim: '#083a44', helmet: '#ffcf3f', skill: 0.92 },
];

function wheel(ctx, x, y, steer) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(steer);
  ctx.fillStyle = '#14161f';
  ctx.beginPath(); ctx.roundRect(-7, -4.5, 14, 9, 3); ctx.fill();
  ctx.fillStyle = '#cfd6e4';
  ctx.beginPath(); ctx.arc(0, 0, 2.6, 0, 7); ctx.fill();
  ctx.restore();
}

export function drawKart(ctx, kart, time) {
  const { body, trim, helmet } = kart.livery;
  ctx.save();
  ctx.translate(kart.x, kart.y);
  // soft shadow, offset so the kart sits on the road, not in it
  ctx.fillStyle = 'rgba(6,8,24,0.35)';
  ctx.beginPath(); ctx.ellipse(3, 6, 30, 17, kart.angle, 0, 7); ctx.fill();
  ctx.rotate(kart.angle + (kart.spinT > 0 ? kart.spinAngle : 0));
  const steer = kart.steerVis * 0.45;
  wheel(ctx, 17, -16, steer); wheel(ctx, 17, 16, steer);
  wheel(ctx, -17, -17, 0); wheel(ctx, -17, 17, 0);
  // rear wing on two struts
  ctx.fillStyle = trim;
  ctx.fillRect(-27, -19, 6, 38);
  ctx.fillRect(-22, -12, 5, 4); ctx.fillRect(-22, 8, 5, 4);
  // tapered body: wide hips, narrow nose
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(30, 0); ctx.quadraticCurveTo(26, -11, 12, -13);
  ctx.lineTo(-14, -16); ctx.quadraticCurveTo(-24, -15, -24, -7);
  ctx.lineTo(-24, 7); ctx.quadraticCurveTo(-24, 15, -14, 16);
  ctx.lineTo(12, 13); ctx.quadraticCurveTo(26, 11, 30, 0);
  ctx.fill();
  ctx.strokeStyle = 'rgba(10,12,30,0.55)'; ctx.lineWidth = 1.6; ctx.stroke();
  // nose stripe + side pods
  ctx.fillStyle = trim;
  ctx.beginPath(); ctx.moveTo(30, 0); ctx.lineTo(8, -4.5); ctx.lineTo(8, 4.5); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.roundRect(-16, -17, 20, 6, 3); ctx.roundRect(-16, 11, 20, 6, 3); ctx.fill();
  // cockpit tub and seat back
  ctx.fillStyle = '#1b1f33';
  ctx.beginPath(); ctx.roundRect(-14, -9, 22, 18, 6); ctx.fill();
  ctx.fillStyle = trim;
  ctx.beginPath(); ctx.roundRect(-15, -8, 6, 16, 3); ctx.fill();
  // driver: shoulders, arms to the wheel, helmet with visor
  ctx.fillStyle = trim;
  ctx.beginPath(); ctx.ellipse(-4, 0, 7, 9.5, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = trim; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-2, -7); ctx.lineTo(6, -4); ctx.moveTo(-2, 7); ctx.lineTo(6, 4); ctx.stroke();
  ctx.strokeStyle = '#14161f'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.ellipse(7, 0, 3.2, 5.5, 0, 0, 7); ctx.stroke();
  ctx.fillStyle = helmet;
  ctx.beginPath(); ctx.arc(-4, 0, 6.4, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(10,12,30,0.5)'; ctx.lineWidth = 1.2; ctx.stroke();
  ctx.fillStyle = '#20264a';
  ctx.beginPath(); ctx.ellipse(-0.5, 0, 3.4, 5, 0, -1.2, 1.2); ctx.fill();
  // number roundel on the nose
  ctx.fillStyle = '#ffffff';
  ctx.beginPath(); ctx.arc(17, 0, 6, 0, 7); ctx.fill();
  ctx.fillStyle = '#20264a'; ctx.font = 'bold 9px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(String(kart.number), 17, 0.5);
  // exhausts; boost flame when boosting
  ctx.fillStyle = '#9aa3b8';
  ctx.fillRect(-27, -8, 5, 3.4); ctx.fillRect(-27, 4.6, 5, 3.4);
  if (kart.boostT > 0) {
    const flick = 1 + Math.sin(time * 40 + kart.number) * 0.25;
    for (const ey of [-6.3, 6.3]) {
      const g = ctx.createLinearGradient(-27, ey, -27 - 34 * flick, ey);
      g.addColorStop(0, '#fff6c9'); g.addColorStop(0.35, '#ffb03d'); g.addColorStop(1, 'rgba(255,93,71,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-27, ey - 3.4); ctx.lineTo(-27 - 34 * flick, ey); ctx.lineTo(-27, ey + 3.4);
      ctx.closePath(); ctx.fill();
    }
  }
  ctx.restore();
  // shield bubble and name tag stay upright, above the kart
  if (kart.shieldT > 0) {
    ctx.strokeStyle = 'rgba(125,249,255,0.9)'; ctx.lineWidth = 2.5;
    ctx.fillStyle = 'rgba(125,249,255,0.14)';
    ctx.beginPath(); ctx.arc(kart.x, kart.y, 36, 0, 7); ctx.fill(); ctx.stroke();
  }
  ctx.font = 'bold 11px system-ui, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const label = kart.livery.name;
  const w = ctx.measureText(label).width + 12;
  ctx.fillStyle = kart.isPlayer ? 'rgba(255,207,63,0.92)' : 'rgba(13,17,40,0.72)';
  ctx.beginPath(); ctx.roundRect(kart.x - w / 2, kart.y - 46, w, 16, 8); ctx.fill();
  ctx.fillStyle = kart.isPlayer ? '#20264a' : '#eef1ff';
  ctx.fillText(label, kart.x, kart.y - 37.5);
}
