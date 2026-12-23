// Aurora Vale circuit: one closed spline, sampled once. Every other module
// asks this file where the road is; nobody keeps a second copy of the shape.

const CONTROL = [
  [0, -620], [520, -600], [900, -380], [980, 60], [760, 330],
  [860, 700], [520, 940], [60, 860], [-260, 1010], [-700, 820],
  [-920, 420], [-760, 40], [-980, -320], [-640, -580], [-300, -430],
];
export const SAMPLES = 720;
export const ROAD_HALF = 86;

function catmull(p0, p1, p2, p3, t) {
  const t2 = t * t, t3 = t2 * t;
  return [
    0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
    0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
  ];
}

export const CENTER = [];
for (let i = 0; i < SAMPLES; i++) {
  const u = (i / SAMPLES) * CONTROL.length;
  const seg = Math.floor(u) % CONTROL.length;
  const at = (k) => CONTROL[(seg + k + CONTROL.length) % CONTROL.length];
  const [x, y] = catmull(at(-1), at(0), at(1), at(2), u - Math.floor(u));
  CENTER.push({ x, y });
}
for (let i = 0; i < SAMPLES; i++) {
  const a = CENTER[(i - 1 + SAMPLES) % SAMPLES], b = CENTER[(i + 1) % SAMPLES];
  const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1;
  CENTER[i].tx = dx / len; CENTER[i].ty = dy / len;
  CENTER[i].nx = -dy / len; CENTER[i].ny = dx / len;
}
export const atFrac = (f) => CENTER[((Math.round(f * SAMPLES) % SAMPLES) + SAMPLES) % SAMPLES];
export const pointAt = (f, lane = 0) => {
  const c = atFrac(f);
  return { x: c.x + c.nx * lane, y: c.y + c.ny * lane, angle: Math.atan2(c.ty, c.tx) };
};

// The Vale Cut: a dirt chord that skips the long southern loop. Slower
// surface, much shorter line — finding it is the track's depth.
export const CUT = { from: 0.545, to: 0.685, half: 46 };
export const cutEnds = () => ({ a: atFrac(CUT.from), b: atFrac(CUT.to) });

function distToSegment(px, py, a, b) {
  const vx = b.x - a.x, vy = b.y - a.y;
  const t = Math.max(0, Math.min(1, ((px - a.x) * vx + (py - a.y) * vy) / (vx * vx + vy * vy)));
  return Math.hypot(px - (a.x + vx * t), py - (a.y + vy * t));
}

// Nearest centerline sample near a hint index, plus signed lateral offset.
export function roadInfo(x, y, hint) {
  let best = hint, bestD = Infinity;
  for (let k = -70; k <= 90; k++) {
    const i = ((hint + k) % SAMPLES + SAMPLES) % SAMPLES;
    const d = (CENTER[i].x - x) ** 2 + (CENTER[i].y - y) ** 2;
    if (d < bestD) { bestD = d; best = i; }
  }
  const c = CENTER[best];
  const lateral = (x - c.x) * c.nx + (y - c.y) * c.ny;
  const { a, b } = cutEnds();
  const cutDist = distToSegment(x, y, a, b);
  return { index: best, lateral, onRoad: Math.abs(lateral) <= ROAD_HALF, onCut: cutDist <= CUT.half, cutDist };
}

// Item crate rows and boost pads, placed by lap fraction.
export const CRATE_ROWS = [0.045, 0.30, 0.52, 0.80];
export const BOOST_PADS = [0.17, 0.42, 0.74, 0.93];
export const LAPS = 3;
export const TRACK_LENGTH = CENTER.reduce((sum, c, i) => {
  const n = CENTER[(i + 1) % SAMPLES];
  return sum + Math.hypot(n.x - c.x, n.y - c.y);
}, 0);
