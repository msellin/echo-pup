// Independent fairness check over many generated caves. It shares no fairness code with the generator
// (src/fairness.ts): it uses only the game's physics constants, speedAt (the game's scroll speed) and distPS
// (the game's collision test), against every segment of the cave, earlier rocks included.
//
// For every obstacle it measures:
//   1. Warning: the best ping from any free position before the rock (rocks block positions too) reveals it
//      >= CFG.reactionS before the player could first touch it. Must hold for every rock.
//   2. Escape: start CFG.escapeS before contact anywhere in the gap at 5 points of a ping cycle (30 states);
//      a brute-force search over tap/no-tap every 4 ticks (the game's own 120 Hz steps) finds which get past.
//      Share of the states that pass without the rock and still pass with it must be >= CFG.escapeMinShare
//      (a small tolerance allows for this search rounding heights differently from the generator's).
//   3. Turns: largest change of wall slope near the rock, on the real (jittered) wall segments. Reported.
//
//   npm run fairness                           -> 2,000 caves to x=20,000; escape search on the first 10 (about 0.6 s per rock)
//   npm run fairness -- seeds=10000 escapeSeeds=300
//   npm run fairness -- enforceFairness=false   -> what the raw generator would produce without the guard
import { CFG } from '../src/config';
import { Cave, Seg, distPS } from '../src/cave';
import { Rng } from '../src/rng';
import { speedAt } from '../src/fairness';

let SEEDS = 2000;
let ESCAPE_SEEDS = 10;
let LENGTH = 20000;
for (const arg of process.argv.slice(2)) {
  const [k, v] = arg.split('=');
  if (k === 'seeds') SEEDS = Number(v);
  else if (k === 'escapeSeeds') ESCAPE_SEEDS = Number(v);
  else if (k === 'length') LENGTH = Number(v);
  else if (k in CFG) (CFG as Record<string, unknown>)[k] = v === 'true' ? true : v === 'false' ? false : Number(v);
}
const TOLERANCE = 0.05;
const DT = 1 / 120;
const R = CFG.hitR - CFG.wallInset;

// The player's x at each physics tick, exactly as Game.update advances it.
const tickX: number[] = [0];
function tickAt(x: number): number {
  while (tickX[tickX.length - 1] < x) tickX.push(tickX[tickX.length - 1] + speedAt(tickX[tickX.length - 1]) * DT);
  let lo = 0;
  let hi = tickX.length - 1;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (tickX[m] < x) lo = m + 1;
    else hi = m;
  }
  return lo; // first tick at or past x
}

const hit = (x: number, y: number, list: Seg[]) => y < -40 || y > CFG.worldH + 40 || list.some((s) => distPS(x, y, s) < R);
const around = (segs: Seg[], a: number, b: number) => segs.filter((s) => s.maxX >= a - R && s.minX <= b + R);

/** Free heights at x (1-unit steps) for the given segments. */
function freeYs(x: number, list: Seg[]): number[] {
  const local = around(list, x, x);
  const ys: number[] = [];
  for (let y = 0; y <= CFG.worldH; y += 2) if (!hit(x, y, local)) ys.push(y);
  return ys;
}

function rockSpan(parts: Seg[]): [number, number] {
  let a = Infinity;
  let b = -Infinity;
  for (const p of parts) {
    a = Math.min(a, p.minX);
    b = Math.max(b, p.maxX);
  }
  return [a, b];
}

function warning(parts: Seg[], segs: Seg[]): number {
  const [minX] = rockSpan(parts);
  const contact = minX - R;
  const tContact = tickAt(contact) * DT;
  const others = segs.filter((s) => !parts.includes(s));
  let best = -Infinity;
  for (let xe = Math.max(0, minX - CFG.pingRadius - 20); xe <= contact; xe += 8) {
    const ys = freeYs(xe, others);
    for (let i = 0; i < ys.length; i += 4) {
      let d = Infinity;
      for (const p of parts) d = Math.min(d, distPS(xe, ys[i], p));
      if (d <= CFG.pingRadius) best = Math.max(best, tContact - (tickAt(xe) * DT + d / CFG.ringSpeed));
    }
  }
  return best;
}

function escapes(parts: Seg[], segs: Seg[], withRock: boolean): { mask: number; starts: number } {
  const [minX, maxX] = rockSpan(parts);
  const contactTick = tickAt(minX - R);
  let tick = Math.max(0, contactTick - Math.round(CFG.escapeS / DT));
  const endX = maxX + R;
  const list = around(segs, tickX[tick], endX).filter((s) => withRock || !parts.includes(s));
  const walls = list.filter((s) => s.kind !== 'spike');
  // Gap at the start column, from the walls (as a player hovering there would see it).
  const ys = freeYs(tickX[tick], walls);
  if (!ys.length) return { mask: 0, starts: 0 };
  const top = ys[0] - 1; // freeYs steps by 2
  const bot = ys[ys.length - 1] + 1;
  const vys = [-CFG.impulse, -CFG.impulse / 2, 0, CFG.maxFall / 2, CFG.maxFall];
  type St = { y: number; vy: number; m: number };
  let states = new Map<string, St>();
  const put = (map: Map<string, St>, y: number, vy: number, m: number) => {
    const k = `${Math.round(y * 4)}|${Math.round(vy * 8)}`;
    const o = map.get(k);
    if (o) o.m |= m;
    else map.set(k, { y, vy, m });
  };
  let starts = 0;
  const startList = around(list, tickX[tick], tickX[tick]);
  for (let h = 0; h < 6; h++) {
    const y = top + 1 + ((bot - top - 2) * (h + 0.5)) / 6;
    if (hit(tickX[tick], y, startList)) continue;
    for (let v = 0; v < 5; v++) {
      starts |= 1 << (h * 5 + v);
      put(states, y, vys[v], 1 << (h * 5 + v));
    }
  }
  let step = 0;
  while (tickX[tick] < endX && states.size) {
    if (step % 4 === 0) {
      const both = new Map<string, St>();
      for (const s of states.values()) {
        put(both, s.y, s.vy, s.m);
        put(both, s.y, -CFG.impulse, s.m);
      }
      states = both;
    }
    tickAt(tickX[tick] + 1); // grow the table one step ahead
    tick++;
    const x = tickX[tick];
    const local = around(list, x, x);
    const next = new Map<string, St>();
    for (const s of states.values()) {
      const vy = Math.min(s.vy + CFG.gravity * DT, CFG.maxFall);
      const y = s.y + vy * DT;
      if (!hit(x, y, local)) put(next, y, vy, s.m);
    }
    states = next;
    step++;
  }
  let mask = 0;
  for (const s of states.values()) mask |= s.m;
  return { mask, starts };
}
const bits = (m: number) => {
  let n = 0;
  for (; m; m &= m - 1) n++;
  return n;
};

/** Largest change of wall slope near [a, b], on the real walls. Slopes are 3-column chords (so the per-point
 *  jitter mostly cancels), compared with the next chord: a bend inside 6 columns. */
function bend(segs: Seg[], a: number, b: number): number {
  let worst = 0;
  for (const kind of ['ceiling', 'floor'] as const) {
    const ws = segs.filter((s) => s.kind === kind && s.maxX >= a && s.minX <= b).sort((p, q) => p.minX - q.minX);
    const px = [ws[0]?.x1, ...ws.map((s) => s.x2)];
    const py = [ws[0]?.y1, ...ws.map((s) => s.y2)];
    const chord = (i: number) => (py[i + 3] - py[i]) / (px[i + 3] - px[i]);
    for (let i = 0; i + 6 < px.length; i++) worst = Math.max(worst, Math.abs(chord(i + 3) - chord(i)));
  }
  return worst;
}

let obstacles = 0;
let ceilings = 0;
let refused = 0;
let warnFails = 0;
let worstWarn = Infinity;
let worstWarnSeed = -1;
let escChecked = 0;
let escFails = 0;
let escBelowRule = 0;
let worstShare = 1;
let worstShareSeed = -1;
const warnings: number[] = [];
const bends: number[] = [];
const t0 = Date.now();
const near = CFG.turnClearFrac * CFG.pingRadius;

for (let seed = 1; seed <= SEEDS; seed++) {
  const cave = new Cave(new Rng(seed));
  cave.ensure(LENGTH);
  refused += cave.refused;
  const feats = new Set<NonNullable<Seg['feat']>>();
  for (const s of cave.segs) if (s.feat && s.minX < LENGTH - CFG.pingRadius) feats.add(s.feat);
  for (const f of feats) {
    obstacles++;
    if (f.top) ceilings++;
    const w = warning(f.parts, cave.segs);
    warnings.push(w);
    if (w < CFG.reactionS) warnFails++;
    if (w < worstWarn) {
      worstWarn = w;
      worstWarnSeed = seed;
    }
    const [a, b] = rockSpan(f.parts);
    bends.push(bend(cave.segs, a - near, b + near));
    if (seed <= ESCAPE_SEEDS) {
      escChecked++;
      const withRock = escapes(f.parts, cave.segs, true);
      let share = 1;
      if (withRock.mask !== withRock.starts) {
        const without = escapes(f.parts, cave.segs, false).mask;
        if (without) share = bits(withRock.mask & without) / bits(without);
      }
      if (share < CFG.escapeMinShare) escBelowRule++;
      if (share < CFG.escapeMinShare - TOLERANCE) escFails++;
      if (share < worstShare) {
        worstShare = share;
        worstShareSeed = seed;
      }
    }
  }
}

const q = (a: number[], p: number) => a[Math.floor(p * (a.length - 1))];
warnings.sort((x, y) => x - y);
bends.sort((x, y) => x - y);
console.log(`caves ${SEEDS} x ${LENGTH} units, obstacles ${obstacles} (${ceilings} ceiling / ${obstacles - ceilings} floor), generator refused ${refused} (enforced: ${CFG.enforceFairness})`);
console.log(`warning >= ${CFG.reactionS}s: fails ${warnFails} | worst ${worstWarn.toFixed(3)}s (seed ${worstWarnSeed}) | p1 ${q(warnings, 0.01).toFixed(2)}s | median ${q(warnings, 0.5).toFixed(2)}s`);
console.log(`escape (${escChecked} rocks in the first ${ESCAPE_SEEDS} caves): share < ${CFG.escapeMinShare}: ${escBelowRule}, < ${(CFG.escapeMinShare - TOLERANCE).toFixed(2)} (fail): ${escFails} | worst ${worstShare.toFixed(2)} (seed ${worstShareSeed})`);
console.log(`wall bend near rocks (real walls, with jitter): median ${q(bends, 0.5).toFixed(2)} | p99 ${q(bends, 0.99).toFixed(2)} | max ${bends[bends.length - 1].toFixed(2)} (generator rule on smooth walls: ${CFG.bendMax} over 3 columns) | ${((Date.now() - t0) / 1000).toFixed(0)}s`);
process.exit(warnFails + escFails > 0 ? 1 : 0);
