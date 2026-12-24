// The ten fixed caves of "Way home" (docs/sim-wayhome.md). A cave is a seed and a length; generator and physics are the game's.
//   esbuild sim/wayhome.ts --bundle --platform=node --outfile=sim/.wayhome.cjs && node sim/.wayhome.cjs table
//   table             shape, best score (searched and flown) and simulated players for the caves in src/wayhome-caves.ts
//   pick <slot...>    choose a cave for these slots (1-10) from the candidates, one JSON line each
//   shape <seed> <m>  shape of one cave
// Options: --workers 3   --limit <seconds> (stop after this long)
// Nothing here reads the Daily pool. Candidate seeds are a fixed hash sequence, so every run repeats.
import { cacheCaves } from './cavecache';
import { ChildProcess, fork } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { PROFILES, makePerson, playRun, setSeed } from './players';
import { Cave, Seg } from '../src/cave';
import { CFG } from '../src/config';
import { speedAt } from '../src/fairness';
import { Game } from '../src/game';
import { Rng } from '../src/rng';
import { CAVES } from '../src/wayhome-caves';

const PX = 20;
const DT = 1 / 120;
const hash = (...n: number[]) => n.reduce((h, v) => Math.imul(h ^ (v + 0x9e3779b9), 0x01000193) >>> 0, 0x811c9dc5);

// --- shape -----------------------------------------------------------------------------------------------------------
export interface Shape {
  rocks: number; // rocks that start before the finish
  gap: number; // narrowest opening (walls, or beside a rock), units
  width: number; // mean wall-to-wall width after the flat start, units
  climb: number; // height change of the middle line per 100 m, units
  calm: number; // longest rock-free stretch after the flat start, m
  space: number; // shortest distance between two rock starts, m (0: fewer than two rocks)
  late: number; // share of rocks starting at 60-80% of the way
}
function segsOf(seed: number, m: number): Seg[] {
  cacheCaves(false); // generate only as far as needed
  const c = new Cave(new Rng(seed));
  c.ensure(m * PX + 400);
  cacheCaves(true);
  return c.segs;
}
function shape(seed: number, m: number): Shape {
  const segs = segsOf(seed, m);
  const L = m * PX;
  const x0 = CFG.safeStartX;
  const wall = (kind: string) => new Map(segs.filter((s) => s.kind === kind).map((s) => [s.x2, s.y2]));
  const top = wall('ceiling');
  const bot = wall('floor');
  let gap = 600, sum = 0, n = 0, climb = 0, prev: number | null = null;
  for (let x = x0; x <= L; x += 40) {
    const c = top.get(x)!, f = bot.get(x)!;
    gap = Math.min(gap, f - c);
    sum += f - c;
    n++;
    if (prev !== null) climb += Math.abs((c + f) / 2 - prev);
    prev = (c + f) / 2;
  }
  const feats = new Map<object, number>();
  for (const s of segs) if (s.feat && s.minX < L) feats.set(s.feat, Math.min(feats.get(s.feat) ?? Infinity, s.minX));
  for (const f of feats.keys()) gap = Math.min(gap, (f as NonNullable<Seg['feat']>).gap - (f as NonNullable<Seg['feat']>).h);
  const at = [...feats.values()].sort((a, b) => a - b);
  const width = CFG.rockCols * 40;
  let calm = 0, from = x0, space = Infinity;
  for (let i = 0; i < at.length; i++) {
    calm = Math.max(calm, at[i] - from);
    from = at[i] + width;
    if (i) space = Math.min(space, at[i] - at[i - 1]);
  }
  calm = Math.max(calm, L - from);
  return {
    rocks: at.length,
    gap: Math.round(gap),
    width: Math.round(sum / n),
    climb: Math.round((climb / (L - x0)) * 100 * PX),
    calm: Math.round(calm / PX),
    space: at.length > 1 ? Math.round(space / PX) : 0,
    late: at.length ? +(at.filter((x) => x >= 0.6 * L && x < 0.8 * L).length / at.length).toFixed(2) : 0,
  };
}

// --- best possible flight --------------------------------------------------------------------------------------------
const MARGIN = 20; // units kept from walls and rocks
const MIN_TAP = 40; // steps between taps

/** Dynamic search over (time of last tap, multiplier, height): taps of the highest flying score found, or null. */
function search(seed: number, m: number): { taps: number[]; n: number } | null {
  const segs = segsOf(seed, m);
  const L = m * PX;
  const xs = [0];
  while (xs[xs.length - 1] < L) xs.push(xs[xs.length - 1] + speedAt(xs[xs.length - 1]) * DT);
  const N = xs.length - 1;
  const lo = new Float64Array(N + 1);
  const hi = new Float64Array(N + 1);
  const r = CFG.hitR - CFG.wallInset + MARGIN;
  const dist = (x: number, y: number, s: Seg) => {
    const a = s.x2 - s.x1, b = s.y2 - s.y1;
    const u = Math.max(0, Math.min(1, ((x - s.x1) * a + (y - s.y1) * b) / (a * a + b * b || 1)));
    return Math.hypot(x - s.x1 - u * a, y - s.y1 - u * b);
  };
  for (let t = 0; t <= N; t++) {
    const x = xs[t];
    const near = segs.filter((s) => s.maxX >= x - r && s.minX <= x + r);
    let c = 0, f = CFG.worldH;
    for (const q of near) {
      const fromTop = q.kind === 'ceiling' || (q.kind === 'spike' && q.feat!.top);
      const at = (X: number) => (q.x2 === q.x1 ? q.y1 : q.y1 + ((q.y2 - q.y1) * (X - q.x1)) / (q.x2 - q.x1));
      const a = at(Math.max(q.minX, x - r)), b = at(Math.min(q.maxX, x + r));
      if (fromTop) c = Math.max(c, a, b);
      else f = Math.min(f, a, b);
    }
    const mid = (c + f) / 2;
    const ok = (y: number) => near.every((q) => dist(x, y, q) >= r);
    if (!ok(mid)) return null;
    let u = mid, w = mid;
    while (u > 0 && ok(u - 0.5)) u -= 0.5;
    while (w < CFG.worldH && ok(w + 0.5)) w += 0.5;
    lo[t] = u;
    hi[t] = w;
  }
  const Q = 4, H = CFG.worldH + 1, K = CFG.maxMult * H, T = Math.floor(N / Q) + 1;
  const val = new Float64Array(T * K).fill(-1);
  const yy = new Float64Array(T * K);
  const par = new Int32Array(T * K).fill(-1);
  const k0 = Math.round(CFG.worldH / 2);
  val[k0] = 0;
  yy[k0] = CFG.worldH / 2;
  let bestV = -1, bestS = -1;
  for (let i = 0; i < T; i++)
    for (let k = 0; k < K; k++) {
      const id = i * K + k;
      if (val[id] < 0) continue;
      let mult = Math.floor(k / H) + 1, y = yy[id], v = val[id], vy = -CFG.impulse, acc = 0;
      for (let t = i * Q; t < N; ) {
        vy = Math.min(vy + CFG.gravity * DT, CFG.maxFall);
        y += vy * DT;
        v += speedAt(xs[t]) * DT * CFG.pointsPerUnit * mult;
        acc += DT;
        if (acc >= CFG.silenceStepS) {
          acc -= CFG.silenceStepS;
          if (mult < CFG.maxMult) mult++;
        }
        t++;
        if (y < lo[t] || y > hi[t]) break;
        if (t === N) {
          if (v > bestV) (bestV = v), (bestS = id);
          break;
        }
        if (t % Q === 0 && t - i * Q >= MIN_TAP) {
          const to = (t / Q) * K + (Math.max(1, mult - 1) - 1) * H + Math.round(y);
          if (v > val[to]) (val[to] = v), (yy[to] = y), (par[to] = id);
        }
      }
    }
  if (bestS < 0) return null;
  const taps: number[] = [];
  for (let s = bestS; s >= 0; s = par[s]) taps.unshift(Math.floor(s / K) * Q);
  return { taps, n: N };
}

/** Flies the taps through the real Game (endless: no finish bonus); the score on reaching the length, or null. */
function fly(seed: number, m: number, taps: number[]): number | null {
  cacheCaves(false);
  const g = new Game(seed);
  g.mode = 'endless';
  g.best = { score: 0, silence: 0 };
  let i = 0;
  while (g.px < m * PX && g.phase !== 'dead') {
    while (i < taps.length && taps[i] === g.tick) {
      g.input();
      i++;
    }
    g.update(DT);
  }
  cacheCaves(true);
  return g.phase === 'run' && g.bumps === 0 ? Math.floor(g.score) : null;
}
function bestScore(seed: number, m: number): number {
  const found = search(seed, m);
  return (found && fly(seed, m, found.taps)) ?? 0;
}

// --- simulated players -----------------------------------------------------------------------------------------------
type Id = [profile: number, n: number];
type Panels = { w: Id[]; a: Id[]; strong: Id[] };
const sets = () => JSON.parse(readFileSync('sim/panels.json', 'utf8')) as { pick: Panels; check: Panels };
export interface Tries {
  mid: number; // tries the middle player needed (cap + 1: did not finish)
  in: number; // share (%) finishing within `within` tries
  late: number; // share (%) of crashes at 60-80% of the way
}
function tries(panel: Id[], seed: number, m: number, cap: number, within: number): Tries {
  const need: number[] = [];
  let crashes = 0, late = 0;
  for (const id of panel) {
    setSeed(hash(id[0], id[1]));
    const who = makePerson(PROFILES[id[0]]);
    let k = 0;
    for (; k < cap; k++) {
      setSeed(hash(id[0], id[1], k, seed));
      const at = playRun(who, k, { cave: seed, stopPx: m * PX }).px / (m * PX);
      if (at >= 1) break;
      crashes++;
      if (at >= 0.6 && at < 0.8) late++;
    }
    need.push(k + 1);
  }
  need.sort((x, y) => x - y);
  const h = need.length >> 1;
  return {
    mid: need.length % 2 ? need[h] : (need[h - 1] + need[h]) / 2,
    in: Math.round((100 * need.filter((x) => x <= Math.min(within, cap)).length) / need.length),
    late: crashes ? Math.round((100 * late) / crashes) : 0,
  };
}

// --- the ten slots ---------------------------------------------------------------------------------------------------
interface Slot {
  m: number;
  fits: (s: Shape) => boolean; // shape the cave must have
  pref: (s: Shape) => number; // among fitting candidates, higher is nearer the description
  tries: number; // wanted tries of the ~450 m player
  weak?: number; // ...and at most this many for the weak one
  n?: number; // players of each kind used to choose (default 9; more where 9 misjudged the cave)
}
const SLOTS: Slot[] = [
  { m: 250, fits: (s) => s.rocks <= 3, pref: (s) => -s.rocks * 100 + s.width, tries: 1, weak: 5 },
  { m: 270, fits: (s) => s.rocks <= 4 && s.climb >= 250 && s.climb <= 450, pref: (s) => -s.rocks * 100 - Math.abs(s.climb - 350), tries: 1, weak: 5 },
  { m: 300, fits: (s) => s.rocks <= 4 && s.space >= 25, pref: (s) => -s.rocks * 100 + s.space, tries: 1.5, weak: 2.5, n: 24 },
  { m: 300, fits: (s) => s.rocks >= 7 && s.climb <= 340, pref: (s) => s.rocks * 100 - s.climb, tries: 3 },
  { m: 330, fits: (s) => s.rocks <= 6 && s.width <= 314, pref: (s) => -s.width - s.rocks * 5, tries: 3 },
  { m: 370, fits: (s) => s.rocks >= 9 && s.width <= 307, pref: (s) => s.rocks * 10 - s.width, tries: 5, n: 24 },
  { m: 380, fits: (s) => s.rocks <= 8 && s.space >= 30, pref: (s) => s.space + s.calm / 2, tries: 5.5, n: 18 },
  { m: 420, fits: (s) => s.climb >= 520, pref: (s) => s.climb, tries: 5.5 },
  { m: 460, fits: (s) => s.rocks >= 12 && s.calm <= 36, pref: (s) => s.rocks * 10 - s.calm, tries: 12 },
  { m: 500, fits: (s) => s.rocks >= 14 && s.late >= 0.28 && s.width <= 300, pref: (s) => s.late * 100 + s.rocks * 5 + s.climb / 20, tries: 12 },
];
const CAP = 30;
const SCAN = 6000; // candidates per slot whose shape is looked at, at most (60 fitting ones are enough)
const TRY = 24; // fitting candidates that get simulated players, at most

interface Choice {
  slot: number;
  seed: number;
  m: number;
  best: number;
  shape: Shape;
  mid: Tries;
  weak: Tries;
  off: number;
  played: number;
}
/** Deterministic: candidates that fit, nearest the description first; the one whose measured difficulty is closest wins. */
function pick(slot: number, deadline: number): Choice | null {
  const t = SLOTS[slot - 1];
  const p = sets().pick;
  const found: { seed: number; shape: Shape }[] = [];
  for (let i = 0; i < SCAN && found.length < 60; i++) {
    const seed = hash(slot, i, 2026);
    const s = shape(seed, t.m);
    if (t.fits(s)) found.push({ seed, shape: s });
  }
  found.sort((x, y) => t.pref(y.shape) - t.pref(x.shape));
  let top: Choice | null = null;
  let played = 0;
  for (const c of found.slice(0, TRY)) {
    if (top && Date.now() > deadline) break;
    played++;
    const mid = tries(p.a.slice(0, t.n ?? 9), c.seed, t.m, CAP, 10);
    // Distance in "times as many tries"; a weak player who cannot do an early cave counts heavily.
    let off = Math.abs(Math.log(mid.mid / t.tries));
    if (top && off >= top.off && slot !== 10) continue;
    const weak = tries(p.w.slice(0, t.n ?? 9), c.seed, t.m, t.weak ? CAP : 10, t.weak ?? 10);
    if (t.weak) off += Math.max(0, Math.log(weak.mid / t.weak));
    if (slot === 10) off += Math.max(0, 25 - mid.late) / 50;
    if (top && off >= top.off) continue;
    const best = bestScore(c.seed, t.m);
    if (!best) continue;
    top = { slot, seed: c.seed, m: t.m, best, shape: c.shape, mid, weak, off: +off.toFixed(2), played: 0 };
    if (off < 0.1) break;
  }
  if (top) top.played = played;
  return top;
}

// --- the table -------------------------------------------------------------------------------------------------------
function row(i: number): string {
  const { seed, m, best } = CAVES[i];
  const p = sets().check; // fresh players, not the ones that chose the caves
  const s = shape(seed, m);
  const flown = bestScore(seed, m);
  const show = (t: Tries) => `${t.mid > CAP ? `>${CAP}` : t.mid} (${t.in}%)`;
  const w = tries(p.w, seed, m, CAP, 5);
  const a = tries(p.a, seed, m, CAP, 5);
  const x = tries(p.strong, seed, m, CAP, 5);
  return `| ${i + 1} | ${m} | ${s.rocks} | ${s.gap} | ${s.width} | ${s.climb} | ${s.calm} | ${best}${flown === best ? '' : ` (now ${flown})`} | ${show(w)} | ${show(a)} | ${show(x)} | ${a.late}% |`;
}

// --- workers ---------------------------------------------------------------------------------------------------------
type Job = { kind: 'row' | 'pick'; i: number; deadline: number };
async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const opt = (name: string, d: number) => {
    const i = rest.indexOf(name);
    return i < 0 ? d : Number(rest.splice(i, 2)[1]);
  };
  const workers = Math.min(3, opt('--workers', 3));
  const limit = opt('--limit', 3600);
  const deadline = Date.now() + limit * 1000;
  if (cmd === 'shape') return console.log(shape(Number(rest[0]), Number(rest[1])));
  const jobs: Job[] =
    cmd === 'pick'
      ? rest.map((n) => ({ kind: 'pick', i: Number(n), deadline }))
      : CAVES.map((_, i) => ({ kind: 'row', i, deadline }));
  if (cmd === 'table')
    console.log('| cave | m | rocks | narrowest | mean width | climb/100 m | calm m | best | weak: tries (in 5) | middle | strong | middle crashes at 60-80% |\n|---|---|---|---|---|---|---|---|---|---|---|---|');
  const out: string[] = [];
  let next = 0;
  const kids: ChildProcess[] = Array.from({ length: Math.min(workers, jobs.length) }, () => fork(process.argv[1], ['worker']));
  const timer = setTimeout(() => {
    console.log('time limit reached');
    kids.forEach((k) => k.kill());
    process.exit(1);
  }, limit * 1000 + 30000);
  await Promise.all(
    kids.map(
      (kid) =>
        new Promise<void>((ok, fail) => {
          let job: Job | undefined;
          const send = () => {
            job = jobs[next++];
            if (job) kid.send(job);
            else ok();
          };
          kid.on('message', (r: string) => {
            if (job!.kind === 'pick') console.log(r); // one JSON line per slot
            else out[job!.i] = r;
            send();
          });
          kid.on('exit', (code) => (job ? fail(new Error(`worker stopped (${code})`)) : ok()));
          send();
        }),
    ),
  );
  clearTimeout(timer);
  kids.forEach((k) => k.kill());
  if (out.length) console.log(out.join('\n'));
}

if (process.argv[2] === 'worker') process.on('message', (j: Job) => process.send!(j.kind === 'row' ? row(j.i) : JSON.stringify(pick(j.i, j.deadline))));
else void main();
