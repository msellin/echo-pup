// Fairness rules, enforced while the cave is generated (and re-checked independently by sim/fairness.ts):
// 1. Warning: some ping, from a position the player can occupy earlier, reveals the obstacle at least
//    CFG.reactionS before the player could first touch it.
// 2. Escape: a player who only reacts CFG.escapeS before the rock can still get past it from most of the
//    hover states that could pass without it (escapeMask). Obstacles that fail either rule are not placed.
import { CFG } from './config';
import { Seg, distPS } from './cave';

/** Global scroll-speed ceiling (closed form, straight-ahead case). Kept as an upper bound; the per-obstacle check below is the real rule. */
export function fairSpeedCap(): number {
  const R = CFG.pingRadius;
  const vs = CFG.ringSpeed;
  const k = CFG.reactionS;
  if (CFG.worldAnchored) return 1 / (k / R + 1 / vs);
  return (-k * vs + Math.sqrt(k * k * vs * vs + 4 * k * R * vs)) / (2 * k);
}

/** Scroll speed at world x: the same rule Game.update uses. */
export const speedAt = (x: number) =>
  Math.min(fairSpeedCap(), CFG.speedStart + (CFG.speedMax - CFG.speedStart) * Math.min(1, Math.max(0, x) / CFG.speedRampDist));

// Time at which the player reaches world x, from a lazily grown 10-unit table.
const STEP = 10;
let table: number[] = [0];
let tableKey = '';
export function timeAt(x: number): number {
  const key = `${CFG.speedStart}|${CFG.speedMax}|${CFG.speedRampDist}|${CFG.pingRadius}|${CFG.ringSpeed}|${CFG.reactionS}|${CFG.worldAnchored}`;
  if (key !== tableKey) {
    table = [0];
    tableKey = key;
  }
  const i = Math.max(0, Math.floor(x / STEP));
  while (table.length < i + 2) {
    const n = table.length - 1;
    table.push(table[n] + STEP / speedAt(n * STEP + STEP / 2));
  }
  return table[i] + ((table[i + 1] - table[i]) * (Math.max(0, x) - i * STEP)) / STEP;
}

/** Open gap (ceiling y, floor y) at x, from wall segments only. */
function gapAt(walls: Seg[], x: number): [number, number] {
  let top = -Infinity;
  let bot = Infinity;
  for (const s of walls) {
    if (s.kind === 'spike' || s.minX > x || s.maxX < x) continue;
    const y = s.x2 === s.x1 ? s.y1 : s.y1 + ((x - s.x1) / (s.x2 - s.x1)) * (s.y2 - s.y1);
    if (s.kind === 'ceiling') top = Math.max(top, y);
    else bot = Math.min(bot, y);
  }
  return [top, bot];
}

const TICK = 1 / 120; // the game's physics step
const DECIDE = 4; // the search may tap every 4 ticks (30 times a second)
const VY_PHASES = [-CFG.impulse, -CFG.impulse / 2, 0, CFG.maxFall / 2, CFG.maxFall]; // points in a hover cycle
const HEIGHTS = 6;
const ALL = 2 ** (HEIGHTS * VY_PHASES.length) - 1;
type Iv = [number, number];

/** Heights y at column x where the player circle (radius r) would touch segment s: one interval (capsule ∩ line). */
function blockedBy(x: number, s: Seg, r: number): Iv | null {
  let lo = Infinity;
  let hi = -Infinity;
  for (const [px, py] of [[s.x1, s.y1], [s.x2, s.y2]]) {
    const dx = x - px;
    if (Math.abs(dx) < r) {
      const h = Math.sqrt(r * r - dx * dx);
      lo = Math.min(lo, py - h);
      hi = Math.max(hi, py + h);
    }
  }
  const L = Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
  const ux = (s.x2 - s.x1) / L;
  const uy = (s.y2 - s.y1) / L;
  if (L > 0 && Math.abs(ux) > 1e-9) {
    // Band around the segment: |perpendicular distance| < r and the foot of the perpendicular on the segment.
    const ax = x - s.x1;
    let a = s.y1 + (ax * uy - r) / ux;
    let b = s.y1 + (ax * uy + r) / ux;
    if (a > b) [a, b] = [b, a];
    if (Math.abs(uy) > 1e-9) {
      let c = s.y1 + (0 - ax * ux) / uy;
      let d = s.y1 + (L - ax * ux) / uy;
      if (c > d) [c, d] = [d, c];
      a = Math.max(a, c);
      b = Math.min(b, d);
    } else if (ax * ux < 0 || ax * ux > L) a = b; // foot outside the segment
    if (a < b) {
      lo = Math.min(lo, a);
      hi = Math.max(hi, b);
    }
  }
  return lo < hi ? [lo, hi] : null;
}
/** Free heights at column x: [-40, worldH + 40] minus everything blocked. */
function freeAt(x: number, list: Seg[], r: number): Iv[] {
  const bl: Iv[] = [];
  for (const s of list) {
    if (s.maxX < x - r || s.minX > x + r) continue;
    const b = blockedBy(x, s, r);
    if (b) bl.push(b);
  }
  bl.sort((p, q) => p[0] - q[0]);
  const out: Iv[] = [];
  let y = -40;
  for (const [a, b] of bl) {
    if (a > y) out.push([y, Math.min(a, CFG.worldH + 40)]);
    y = Math.max(y, b);
    if (y >= CFG.worldH + 40) break;
  }
  if (y < CFG.worldH + 40) out.push([y, CFG.worldH + 40]);
  return out;
}
/**
 * Escape search. A player who only starts reacting CFG.escapeS before reaching the rock may be anywhere in the gap,
 * at any point of a ping cycle (6 heights x 5 vertical speeds = 30 start states). From each, try every tap/no-tap
 * choice (30 per second) with the game's physics and collision (earlier rocks are solid). Returns a bitmask of the
 * start states that can get past x = maxX + r.
 * How it stays fast: every state that last tapped at the same tick moves by the same offset, so such a "group" is an
 * array of 1-unit height buckets (by height at the tap), each holding the bitmask of start states that can be there.
 * Collision is the exact free height range of each column (capsule test against every segment, as the game does).
 */
export function escapeMask(parts: Seg[], segs: Seg[], withRock: boolean): number {
  const r = CFG.hitR - CFG.wallInset;
  let minX = Infinity;
  let maxX = -Infinity;
  for (const p of parts) {
    minX = Math.min(minX, p.minX);
    maxX = Math.max(maxX, p.maxX);
  }
  const contactX = minX - r;
  const tStart = timeAt(contactX) - CFG.escapeS;
  let x0 = contactX;
  while (x0 > 0 && timeAt(x0) > tStart) x0 -= 2;
  const endX = maxX + r;
  const near = segs.filter((s) => s.maxX >= x0 - r && s.minX <= endX + r && !parts.includes(s));
  if (withRock) near.push(...parts);
  const [top, bot] = gapAt(near.filter((s) => s.kind !== 'spike'), x0);
  if (!(bot - top > 2 * r + 2)) return 0;

  const Y0 = -40;
  const NB = CFG.worldH + 81; // buckets cover [-40, worldH + 40]
  type Group = { vy: number; off: number; b: Int32Array; lo: number; hi: number };
  const alive = (y: number, free: Iv[]) => free.some(([a, b]) => y > a && y < b);
  const groups: Group[] = [];
  const free0 = freeAt(x0, near, r);
  for (let v = 0; v < VY_PHASES.length; v++) {
    const g: Group = { vy: VY_PHASES[v], off: 0, b: new Int32Array(NB), lo: NB, hi: -1 };
    for (let h = 0; h < HEIGHTS; h++) {
      const y = top + r + 1 + ((bot - top - 2 * r - 2) * (h + 0.5)) / HEIGHTS;
      if (!alive(y, free0)) continue;
      const k = Math.round(y - Y0);
      g.b[k] |= 1 << (h * VY_PHASES.length + v);
      g.lo = Math.min(g.lo, k);
      g.hi = Math.max(g.hi, k);
    }
    if (g.hi >= 0) groups.push(g);
  }
  let x = x0;
  let tick = 0;
  let live = groups.slice();
  while (x < endX && live.length) {
    if (tick % DECIDE === 0) {
      // Tap from anywhere reachable: a new group starting at today's heights with vy = -impulse.
      const t: Group = { vy: -CFG.impulse, off: 0, b: new Int32Array(NB), lo: NB, hi: -1 };
      for (const g of live)
        for (let k = g.lo; k <= g.hi; k++) {
          if (!g.b[k]) continue;
          const j = Math.round(k + g.off);
          if (j < 0 || j >= NB) continue;
          t.b[j] |= g.b[k];
          if (j < t.lo) t.lo = j;
          if (j > t.hi) t.hi = j;
        }
      if (t.hi >= 0) live.push(t);
    }
    x += speedAt(x) * TICK;
    const free = freeAt(x, near, r);
    const next: Group[] = [];
    for (const g of live) {
      g.vy = Math.min(g.vy + CFG.gravity * TICK, CFG.maxFall);
      g.off += g.vy * TICK;
      // Clear the buckets outside the free ranges (free is sorted): only the blocked stretches are touched.
      const base = Y0 + g.off;
      let from = g.lo;
      for (const [a, b] of free) {
        const kA = Math.min(g.hi + 1, Math.max(from, Math.floor(a - base) + 1)); // first k with base + k > a
        for (let k = from; k < kA; k++) g.b[k] = 0;
        from = Math.max(from, Math.ceil(b - base)); // first k with base + k >= b
        if (from > g.hi) break;
      }
      for (let k = from; k <= g.hi; k++) g.b[k] = 0;
      while (g.lo <= g.hi && !g.b[g.lo]) g.lo++;
      while (g.hi >= g.lo && !g.b[g.hi]) g.hi--;
      if (g.lo <= g.hi) next.push(g);
    }
    live = next;
    tick++;
  }
  let mask = 0;
  for (const g of live) for (let k = g.lo; k <= g.hi; k++) mask |= g.b[k];
  return mask;
}

const bits = (m: number) => {
  let n = 0;
  for (; m; m &= m - 1) n++;
  return n;
};
/** Share of start states that could pass without the rock and still can with it (1 = the rock costs nothing). */
export function escapeShare(parts: Seg[], segs: Seg[]): number {
  const withRock = escapeMask(parts, segs, true);
  if (withRock === ALL) return 1; // every start state gets past: no need to search without the rock
  const without = escapeMask(parts, segs, false);
  if (!without) return 1; // the cave itself is impassable here from these states; not this rock's doing
  return bits(withRock & without) / bits(without);
}

/** The generator's rule: some reachable ping reveals the obstacle reactionS before contact, and a player who reacts
 *  late (CFG.escapeS before contact) can still get past it from most states that could pass without it. */
export function isFair(parts: Seg[], segs: Seg[]): boolean {
  return bestWarning(parts, segs) >= CFG.reactionS && escapeShare(parts, segs) >= CFG.escapeMinShare;
}

/** Best possible warning (seconds) for an obstacle made of `parts`, given the walls generated so far. */
export function bestWarning(parts: Seg[], segs: Seg[]): number {
  const r = CFG.hitR - CFG.wallInset;
  let minX = Infinity;
  for (const p of parts) minX = Math.min(minX, p.minX);
  const contactX = minX - r;
  const tContact = timeAt(contactX);
  const lo = Math.max(0, minX - CFG.pingRadius - 20);
  const walls = segs.filter((s) => s.kind !== 'spike' && s.maxX >= lo && s.minX <= contactX);
  let best = -Infinity;
  for (let xe = lo; xe <= contactX; xe += 8) {
    const [top, bot] = gapAt(walls, xe);
    if (!(bot - top > 2 * r)) continue;
    for (let k = 0; k <= 8; k++) {
      const ye = top + r + ((bot - top - 2 * r) * k) / 8;
      let d = Infinity;
      for (const p of parts) d = Math.min(d, distPS(xe, ye, p));
      if (d > CFG.pingRadius) continue;
      best = Math.max(best, tContact - (timeAt(xe) + d / CFG.ringSpeed));
    }
  }
  return best;
}
