// Geometric fairness check over many generated caves (no bots, no heuristics).
//
// For every obstacle: find the best possible ping, emitted from any point the player could occupy
// earlier on the course (any x before the obstacle, any y inside the open gap there), and compute
//   warning = (time the player could first touch the obstacle) - (time that ping's ring reaches it).
// The obstacle is fair if its best warning >= CFG.reactionS. Scroll speed comes from the real
// ramp + fairSpeedCap, the ring is world-anchored, the hit radius is the real one.
//
//   npm run fairness                      -> 10,000 caves to x=20,000 (about 4 minutes of play each)
//   npm run fairness -- seeds=2000 key=value
import { CFG } from '../src/config';
import { Cave, Seg, distPS } from '../src/cave';
import { Rng } from '../src/rng';
import { fairSpeedCap } from '../src/game';

let SEEDS = 10000;
let LENGTH = 20000;
for (const arg of process.argv.slice(2)) {
  const [k, v] = arg.split('=');
  if (k === 'seeds') SEEDS = Number(v);
  else if (k === 'length') LENGTH = Number(v);
  else if (k in CFG) (CFG as Record<string, unknown>)[k] = v === 'true' ? true : v === 'false' ? false : Number(v);
}

// Time (s) at which the player's x reaches each 10-unit step, using the game's own speed rule.
const STEP = 10;
const tAt: number[] = [0];
for (let x = 0; x < LENGTH + 1000; x += STEP) {
  const ramp = Math.min(1, x / CFG.speedRampDist);
  const v = Math.min(fairSpeedCap(), CFG.speedStart + (CFG.speedMax - CFG.speedStart) * ramp);
  tAt.push(tAt[tAt.length - 1] + STEP / v);
}
const timeAt = (x: number) => {
  const i = Math.max(0, Math.min(tAt.length - 2, Math.floor(x / STEP)));
  return tAt[i] + ((tAt[i + 1] - tAt[i]) * (x - i * STEP)) / STEP;
};

function wallsAt(segs: Seg[], x: number): [number, number] {
  let top = -Infinity;
  let bot = Infinity;
  for (const s of segs) {
    if (s.kind === 'spike' || s.minX > x || s.maxX < x) continue;
    const y = s.x2 === s.x1 ? s.y1 : s.y1 + ((x - s.x1) / (s.x2 - s.x1)) * (s.y2 - s.y1);
    if (s.kind === 'ceiling') top = Math.max(top, y);
    else bot = Math.min(bot, y);
  }
  return [top, bot];
}

const r = CFG.hitR - CFG.wallInset;
let obstacles = 0;
let violations = 0;
let worst = Infinity;
let worstSeed = -1;
const warnings: number[] = [];
const t0 = Date.now();

for (let seed = 1; seed <= SEEDS; seed++) {
  const cave = new Cave(new Rng(seed));
  cave.ensure(LENGTH);
  const feats = new Set<NonNullable<Seg['feat']>>();
  for (const s of cave.segs) if (s.feat && s.minX < LENGTH - CFG.pingRadius) feats.add(s.feat);
  const walls = cave.segs.filter((s) => s.kind !== 'spike');

  for (const f of feats) {
    obstacles++;
    const minX = Math.min(...f.parts.map((p) => p.minX));
    const contactX = minX - r;
    const tContact = timeAt(contactX);
    let best = -Infinity;
    for (let xe = Math.max(0, minX - CFG.pingRadius - 20); xe <= contactX; xe += 8) {
      const [top, bot] = wallsAt(walls, xe);
      if (!(bot - top > 2 * r)) continue;
      for (let k = 0; k <= 8; k++) {
        const ye = top + r + ((bot - top - 2 * r) * k) / 8;
        let d = Infinity;
        for (const p of f.parts) d = Math.min(d, distPS(xe, ye, p));
        if (d > CFG.pingRadius) continue;
        const reveal = timeAt(xe) + d / CFG.ringSpeed;
        best = Math.max(best, tContact - reveal);
      }
    }
    warnings.push(best);
    if (best < CFG.reactionS) violations++;
    if (best < worst) {
      worst = best;
      worstSeed = seed;
    }
  }
}

warnings.sort((a, b) => a - b);
const q = (p: number) => warnings[Math.floor(p * (warnings.length - 1))];
console.log(`caves ${SEEDS} x ${LENGTH} units, obstacles ${obstacles}, rule: best possible warning >= ${CFG.reactionS}s`);
console.log(`violations ${violations} | worst ${worst.toFixed(3)}s (seed ${worstSeed}) | p1 ${q(0.01).toFixed(2)}s | median ${q(0.5).toFixed(2)}s | ${((Date.now() - t0) / 1000).toFixed(0)}s`);
process.exit(violations > 0 ? 1 : 0);
