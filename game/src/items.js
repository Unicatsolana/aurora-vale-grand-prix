// Comeback items. What you draw depends on where you run: leaders get
// defence, the back of the pack gets the race-changing tools. A hit spins
// its target exactly once, then grants brief immunity — never a chain.

export const ITEMS = {
  turbo:  { label: 'TURBO',  icon: '»', color: '#ffb03d' },
  seeker: { label: 'SEEKER', icon: '◎', color: '#ff5d8f' },
  shield: { label: 'SHIELD', icon: '⬢', color: '#7df9ff' },
  slick:  { label: 'SLICK',  icon: '●', color: '#b06bff' },
};

export function drawItemFor(position, rng) {
  const table = position <= 2
    ? ['shield', 'slick', 'turbo', 'shield']
    : position <= 5
      ? ['turbo', 'seeker', 'shield', 'slick']
      : ['turbo', 'turbo', 'seeker', 'seeker'];
  return table[Math.floor(rng() * table.length) % table.length];
}

// Apply one spin to a kart unless shielded or already spinning/immune.
export function spinOnce(kart, events) {
  if (kart.shieldT > 0) { kart.shieldT = 0; events.push({ type: 'shield-block', kart }); return false; }
  if (kart.spinT > 0 || kart.immuneT > 0) return false;
  kart.spinT = 1.05; kart.spinAngle = 0; kart.immuneT = 2.4;
  events.push({ type: 'spin', kart });
  return true;
}

export function useItem(state, kart, events) {
  const kind = kart.item;
  if (!kind) return;
  kart.item = null;
  if (kind === 'turbo') { kart.boostT = Math.max(kart.boostT, 1.5); events.push({ type: 'turbo', kart }); }
  if (kind === 'shield') { kart.shieldT = 7; events.push({ type: 'shield', kart }); }
  if (kind === 'slick') {
    state.slicks.push({
      x: kart.x - Math.cos(kart.angle) * 38,
      y: kart.y - Math.sin(kart.angle) * 38,
      owner: kart, age: 0,
    });
    events.push({ type: 'slick', kart });
  }
  if (kind === 'seeker') {
    const ahead = state.karts
      .filter((k) => k !== kart && k.progress > kart.progress)
      .sort((a, b) => a.progress - b.progress)[0]
      || state.karts.filter((k) => k !== kart).sort((a, b) => b.progress - a.progress)[0];
    state.seekers.push({
      x: kart.x + Math.cos(kart.angle) * 34, y: kart.y + Math.sin(kart.angle) * 34,
      vx: Math.cos(kart.angle) * 420, vy: Math.sin(kart.angle) * 420,
      target: ahead, owner: kart, age: 0,
    });
    events.push({ type: 'seeker', kart });
  }
}

export function stepProjectiles(state, dt, events) {
  for (const s of state.seekers) {
    s.age += dt;
    if (s.target && s.age > 0.25) {
      const dx = s.target.x - s.x, dy = s.target.y - s.y;
      const d = Math.hypot(dx, dy) || 1;
      s.vx += (dx / d) * 1500 * dt; s.vy += (dy / d) * 1500 * dt;
      const sp = Math.hypot(s.vx, s.vy), cap = 560;
      if (sp > cap) { s.vx *= cap / sp; s.vy *= cap / sp; }
      if (d < 30) { spinOnce(s.target, events); s.age = 99; }
    }
    s.x += s.vx * dt; s.y += s.vy * dt;
  }
  state.seekers = state.seekers.filter((s) => s.age < 6);
  for (const sl of state.slicks) {
    sl.age += dt;
    for (const kart of state.karts) {
      if (kart === sl.owner && sl.age < 1.2) continue;
      if (Math.hypot(kart.x - sl.x, kart.y - sl.y) < 26 && spinOnce(kart, events)) sl.age = 99;
    }
  }
  state.slicks = state.slicks.filter((s) => s.age < 25);
}
