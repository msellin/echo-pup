// Fairness rule, enforced while the cave is generated (and re-checked over 10,000 caves by sim/fairness.ts):
// for every obstacle there must be a ping, emitted from some position the player can occupy earlier
// (any x before it, any y inside the open gap there), whose world-anchored ring reaches the obstacle
// at least CFG.reactionS before the player could first touch it. Obstacles that fail are not placed.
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
  const key = `${CFG.speedStart}|${CFG.speedMax}|${CFG.speedRampDist}|${CFG.pingRadius}|${CFG.ringSpeed}|${CFG.reactionS}`;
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

/**
 * Does the no-more-ping arc after a ping at (xe, ye) get past a ceiling rock? A ping kicks you up by about
 * impulse²/2g; if even the lowest path you can take afterwards (not pinging again) hits the rock or the ceiling,
 * that ping's warning is worthless. Floor contact before the rock means the player must ping again there,
 * which is a different (later) emission, so it does not count for this one.
 */
function arcClears(xe: number, ye: number, parts: Seg[], walls: Seg[], minX: number, maxX: number, r: number): boolean {
  const dt = 1 / 60;
  let x = xe;
  let y = ye;
  let vy = -CFG.impulse;
  while (x < maxX) { // walls past the rock may not be generated yet
    x += speedAt(x) * dt;
    if (x > maxX) break;
    vy = Math.min(vy + CFG.gravity * dt, CFG.maxFall);
    y += vy * dt;
    const [top, bot] = gapAt(walls, x);
    if (y - r < top) return false;
    if (y + r > bot) return false;
    if (x > minX - 2 * r) for (const p of parts) if (distPS(x, y, p) < r) return false;
  }
  return true;
}

/** The generator's rule: some reachable ping reveals the obstacle reactionS before contact, and (ceiling rocks) its kick still lets you pass. */
export function isFair(parts: Seg[], segs: Seg[], top: boolean): boolean {
  const r = CFG.hitR - CFG.wallInset;
  let minX = Infinity;
  let maxX = -Infinity;
  for (const p of parts) {
    minX = Math.min(minX, p.minX);
    maxX = Math.max(maxX, p.maxX);
  }
  const contactX = minX - r;
  const tContact = timeAt(contactX);
  const lo = Math.max(0, minX - CFG.pingRadius - 20);
  const walls = segs.filter((s) => s.kind !== 'spike' && s.maxX >= lo && s.minX <= maxX + r + 40);
  for (let xe = contactX; xe >= lo; xe -= 8) {
    const [tp, bt] = gapAt(walls, xe);
    if (!(bt - tp > 2 * r)) continue;
    for (let k = 8; k >= 0; k--) {
      const ye = tp + r + ((bt - tp - 2 * r) * k) / 8;
      let d = Infinity;
      for (const p of parts) d = Math.min(d, distPS(xe, ye, p));
      if (d > CFG.pingRadius) continue;
      if (tContact - (timeAt(xe) + d / CFG.ringSpeed) < CFG.reactionS) continue;
      if (!top || arcClears(xe, ye, parts, walls, minX, maxX, r)) return true;
    }
  }
  return false;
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
