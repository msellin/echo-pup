// The 30 caves of "Way home", a ladder in small steps (docs/sim-wayhome.md). A cave is a seed and a length; generator
// and physics are the game's.
//   esbuild sim/wayhome.ts --bundle --platform=node --outfile=sim/.wayhome.cjs && node sim/.wayhome.cjs table
//   table                      check the caves in src/wayhome-caves.ts: shape, best (searched and flown), all players
//   eval <part> <first> <n>    fly the choosing players on candidates first..first+n-1 of part 1-3 (--from, --to: players)
//   ladder                     choose 30 caves from what `eval` saved, with their best scores (ladder.json; --write 1
//                              also writes src/wayhome-caves.ts)
//   beginner [n]               24 beginner players: their first flights, and their tries on caves 1-n (10)
//   shape <seed> <m>           shape of one cave
// Options: --out <dir> (saved results, default /tmp/wayhome)   --workers 3   --limit <seconds>
// Every finished cave is saved at once, and a repeated command skips what is saved.
// Nothing here reads the Daily pool. Candidate seeds are a fixed hash sequence, so every run repeats.
import { ChildProcess, fork } from 'node:child_process';
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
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

// --- cave cache ------------------------------------------------------------------------------------------------------
// As sim/cavecache.ts (generate once, replay from a copy), but the template grows as far as anyone flies: these caves
// reach 1,200 m.
interface Template {
  cave: Cave;
  at: number[]; // at[i] = how many segments exist after ensure(-800 + i * 40)
}
const real = Cave.prototype.ensure;
const cache = new Map<number, Template>();
type Copy = Cave & { tpl?: Template; used: number; feats: Map<object, NonNullable<Seg['feat']>> };
let cached = true;
const cacheCaves = (v: boolean) => {
  cached = v;
};
Cave.prototype.ensure = function (this: Copy, toX: number) {
  if (!this.tpl) {
    if (!cached) return real.call(this, toX);
    const seed = (this as unknown as { rng: { a: number } }).rng.a; // untouched: still the seed
    let t = cache.get(seed);
    if (!t) {
      if (cache.size >= 8) cache.delete(cache.keys().next().value!);
      cache.set(seed, (t = { cave: new Cave(new Rng(seed)), at: [] }));
    }
    this.tpl = t;
    this.used = 0;
    this.feats = new Map();
  }
  const t = this.tpl;
  const i = Math.ceil((toX + 800) / 40);
  while (t.at.length <= i) {
    real.call(t.cave, -800 + t.at.length * 40);
    t.at.push(t.cave.segs.length);
  }
  while (this.used < t.at[i]) {
    const seg = { ...t.cave.segs[this.used++] };
    // A rock lights up as a whole (feat.parts), so the copy needs its own list of its own parts.
    if (seg.feat) {
      let f = this.feats.get(seg.feat);
      if (!f) this.feats.set(seg.feat, (f = { ...seg.feat, parts: [] }));
      f.parts.push(seg);
      seg.feat = f;
    }
    this.segs.push(seg);
  }
  // A real cave knows the first rock only once it has generated it.
  if (t.cave.firstRockX <= toX) this.firstRockX = t.cave.firstRockX;
};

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
const CAP = 40; // tries
/** Both player sets of sim/panels.json together: 48 weak, 48 middle, 24 strong. */
const panel = (who: keyof Panels) => [...sets().pick[who], ...sets().check[who]];
/** A player's record progression on a cave: [tries so far, furthest px], one entry each time they got further. */
type Flight = [number, number][];
function flights(panel: Id[], seed: number, m: number): Flight[] {
  return panel.map((id) => {
    setSeed(hash(id[0], id[1]));
    const who = makePerson(PROFILES[id[0]]);
    const got: Flight = [];
    let far = 0;
    for (let k = 0; k < CAP && far < m * PX; k++) {
      setSeed(hash(id[0], id[1], k, seed));
      const px = playRun(who, k, { cave: seed, stopPx: m * PX }).px;
      if (px > far) got.push([k + 1, Math.round((far = px))]);
    }
    return got;
  });
}
/** Tries each player needs to fly m metres of the cave (CAP + 1: did not). */
const need = (f: Flight[], m: number) => f.map((p) => p.find(([, px]) => px >= m * PX)?.[0] ?? CAP + 1);
const median = (v: number[]) => {
  const s = [...v].sort((x, y) => x - y);
  const h = s.length >> 1;
  return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
};
/** A finer measure than the median, for choosing: the geometric mean of the middle half. */
const middle = (v: number[]) => {
  const s = [...v].sort((x, y) => x - y).slice(v.length >> 2, v.length - (v.length >> 2));
  return Math.exp(s.reduce((a, x) => a + Math.log(x), 0) / s.length);
};

// --- beginners -------------------------------------------------------------------------------------------------------
// The panels have no real beginners: none of them crashes before 80 m on a first flight, 12 of 49 real players did
// (docs/idea-workshop.md). These 24 are sim/players.ts people made slower and rougher; on the very first flight some do
// not tap at all and some tap far too often.
export const BEGINNER = { react: 350, aim: 12, horizon: 0.45, idle: 3, mash: 2, mashGap: 0.25, mashFor: 3 };
function beginner(i: number, k: number, seed: number, to: number) {
  setSeed(hash(i, 555));
  const b = BEGINNER;
  const who = makePerson({ ...PROFILES[0], reactMs: [b.react, 80], aim: b.aim, horizon: b.horizon, lapsePerS: 0.04, lapseMs: 400 });
  setSeed(hash(i, k, seed, 555));
  const kind = (i * 7) % 24; // spreads the kinds over the group
  const first = k > 0 ? {} : kind < b.idle ? { newcomer: { discoverS: Infinity, promptS: () => 1, learns: true } } : kind < b.idle + b.mash ? { masher: { gapS: b.mashGap, forS: b.mashFor } } : {};
  return playRun(who, k, { cave: seed, stopPx: to * PX, ...first }).px / PX;
}
/** First flights on 240 random caves: the distance below which 10, 25 and 50% stay, and the share under 80 m. With
 *  `soft` off the walls are those of the first day of the real data, before they bounced in the opening. */
function firstFlights(soft: boolean) {
  const was = CFG.softWalls;
  CFG.softWalls = soft;
  const d: number[] = [];
  for (let i = 0; i < 24; i++) for (let c = 0; c < 10; c++) d.push(beginner(i, 0, hash(c, i, 8080), 600));
  CFG.softWalls = was;
  d.sort((x, y) => x - y);
  return { p10: Math.round(d[24]), p25: Math.round(d[60]), p50: Math.round(d[120]), under80: Math.round((100 * d.filter((x) => x < 80).length) / d.length) };
}
/** Tries each beginner needs for a cave, as the game is now (31: not within 30). */
function beginnerNeed(seed: number, m: number) {
  return Array.from({ length: 24 }, (_, i) => {
    let k = 0;
    while (k < 30 && beginner(i, k, seed, m) < m) k++;
    return k + 1;
  });
}

// --- the ladder ------------------------------------------------------------------------------------------------------
interface Part {
  who: keyof Panels;
  players: number; // flown on every candidate
  lengths: number[]; // wanted length of each of the ten caves, m
  tries: number[]; // wanted tries of the middle player
  bounds: (j: number) => [number, number]; // lengths allowed for the j-th cave of the part (from 0), m
}
const PARTS: Part[] = [
  { who: 'w', players: 12, bounds: () => [120, 310], lengths: [120, 135, 150, 165, 180, 200, 220, 240, 265, 290], tries: [1, 1, 1.6, 2.3, 3.2, 4.3, 6, 8, 11, 15] },
  { who: 'a', players: 12, bounds: () => [300, 500], lengths: [300, 320, 340, 360, 380, 400, 420, 445, 470, 495], tries: [2, 2.3, 2.8, 3.5, 4.5, 5.5, 7, 9, 11.5, 15] },
  { who: 'strong', players: 12, bounds: (j) => (j < 7 ? [500, 800] : j < 9 ? [900, 1100] : [1150, 1200]), lengths: [500, 550, 600, 650, 700, 750, 800, 900, 1050, 1200], tries: [2, 2.7, 3.5, 4.5, 6, 7.5, 9.5, 12, 15.5, 20] },
];
const seedOf = (part: number, i: number) => hash(part, i, 3030);
interface Saved {
  seed: number;
  from: number;
  f: Flight[];
}
interface Rung {
  seed: number;
  m: number;
  best: number;
  part: number;
  tries: number;
}
const lines = <T>(file: string): T[] => (existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l) as T) : []);
/** Saved flights of a part: seed -> players 0.. in order. */
function saved(out: string, part: number): Map<number, Flight[]> {
  const all = new Map<number, Flight[]>();
  for (const s of lines<Saved>(`${out}/pick-${part}.jsonl`).sort((x, y) => x.from - y.from)) {
    const have = all.get(s.seed) ?? [];
    if (s.from === have.length) all.set(s.seed, have.concat(s.f));
  }
  return all;
}

/** Share of a cave's difficulty that comes from its single hardest 50 m (1: all of it from one spot). */
function oneSpot(f: Flight[], m: number) {
  const hard = (x: number) => need(f, x).reduce((a, n) => a + Math.log(n), 0);
  const all = hard(m);
  let worst = 0;
  for (let x = 130; x <= m; x += 10) worst = Math.max(worst, hard(x) - hard(x - 50));
  return all ? worst / all : 0;
}

/** Thirty caves: for each rung the candidate and length nearest the wanted tries and length, unlike its neighbour.
 *  A cave whose best score cannot be found is left out. */
function ladder(out: string): Rung[] {
  mkdirSync(out, { recursive: true });
  const bests = new Map(lines<[number, number, number]>(`${out}/best.jsonl`).map(([s, m, b]) => [`${s}/${m}`, b]));
  const used = new Set<number>();
  const rungs: Rung[] = [];
  const shapes = new Map<string, Shape>();
  const shapeAt = (seed: number, m: number) => {
    let s = shapes.get(`${seed}/${m}`);
    if (!s) shapes.set(`${seed}/${m}`, (s = shape(seed, m)));
    return s;
  };
  let prev: Shape | null = null;
  const short = PARTS.map(() => new Set<number>());
  PARTS.forEach((p, part) => {
    const found = saved(out, part + 1);
    for (let j = 0; j < 10; j++) {
      const [lo, hi] = p.bounds(j);
      const options: { seed: number; m: number; t: number; off: number; bare: number }[] = [];
      for (const [seed, f] of found) {
        if (used.has(seed)) continue;
        for (let m = lo; m <= hi; m += 10) {
          const v = need(f, m);
          const t = Math.sqrt(median(v) * middle(v));
          // A measurement by more players is worth more than a lucky small one.
          let off = Math.abs(Math.log(t / p.tries[j])) + (0.8 * Math.abs(m - p.lengths[j])) / p.lengths[j];
          // Few players misjudge a cave badly, mostly towards "as hard as wanted".
          const doubt = f.length >= panel(p.who).length ? 0 : f.length > p.players ? 0.4 : 0.6;
          if (part === 2) off += 0.5 * Math.max(0, oneSpot(f, m) - 0.35);
          options.push({ seed, m, t, off: off + doubt, bare: off });
        }
      }
      options.sort((x, y) => x.off - y.off);
      const near = new Set<number>();
      for (const o of [...options].sort((x, y) => x.bare - y.bare)) if (near.add(o.seed).size >= 6) break;
      near.forEach((seed) => short[part].add(seed));
      let top: { o: (typeof options)[0]; off: number; s: Shape } | null = null;
      for (const o of options.slice(0, 40)) {
        if (top && o.off >= top.off) break;
        const s = shapeAt(o.seed, o.m);
        const alike = prev && Math.abs(s.rocks - prev.rocks) <= 1 && Math.abs(s.climb - prev.climb) < 80 && Math.abs(s.calm - prev.calm) < 16;
        // Longer caves should be hard all the way: a long rock-free stretch counts against them.
        const off = o.off + (alike ? 0.15 : 0) + (part === 2 ? Math.max(0, s.calm - 50) / 150 : 0);
        if (!top || off < top.off) top = { o, off, s };
      }
      if (!top) throw new Error(`no candidate for cave ${part * 10 + j + 1}: run eval ${part + 1}`);
      const { seed, m, t } = top.o;
      let best = bests.get(`${seed}/${m}`);
      if (best === undefined) {
        best = bestScore(seed, m);
        appendFileSync(`${out}/best.jsonl`, JSON.stringify([seed, m, best]) + '\n');
      }
      used.add(seed);
      if (!best) {
        j--;
        continue;
      }
      prev = top.s;
      rungs.push({ seed, m, best, part: part + 1, tries: +t.toFixed(1) });
    }
  });
  writeFileSync(`${out}/shortlist.json`, JSON.stringify(short.map((v) => [...v])));
  return rungs;
}

function writeCaves(rungs: Rung[]) {
  writeFileSync(
    'src/wayhome-caves.ts',
    `// The 30 caves of "Way home", a ladder: 1-10 for weak players to climb, 11-20 for middle ones, 21-30 for strong ones.
// Chosen by sim/wayhome.ts (docs/sim-wayhome.md); these seeds are public. \`m\` is the length in metres, \`best\` the
// highest flying score found (no finish bonus). Change the generator or physics and every cave has to be chosen again.
export const CAVES: { seed: number; m: number; best: number }[] = [
${rungs.map((r, i) => `  { seed: ${r.seed}, m: ${r.m}, best: ${r.best} }, // ${i + 1}\n`).join('')}];
`,
  );
}

// --- the check -------------------------------------------------------------------------------------------------------
interface Row {
  seed: number;
  m: number;
  flown: number;
  shape: Shape;
  need: number[][]; // weak, middle, strong: tries of each fresh player
}
function check(seed: number, m: number): Row {
  const who = ['w', 'a', 'strong'] as const;
  return { seed, m, shape: shape(seed, m), flown: bestScore(seed, m), need: who.map((w) => need(flights(panel(w), seed, m), m)) };
}
function markdown(rows: Map<string, Row>): string {
  const out = [
    '| cave | m | rocks | narrowest | climb/100 m | calm m | best | weak: tries (in 10) | middle | strong | beginner |',
    '|---|---|---|---|---|---|---|---|---|---|---|',
  ];
  CAVES.forEach(({ seed, m, best }, i) => {
    const r = rows.get(`${seed}/${m}`);
    if (!r) return out.push(`| ${i + 1} | ${m} | (not checked) |`);
    const [w, a, s] = r.need.map((v) => {
      const t = median(v);
      return `${t > CAP ? `>${CAP}` : t} (${Math.round((100 * v.filter((x) => x <= 10).length) / v.length)}%)`;
    });
    const h = r.shape;
    out.push(`| ${i + 1} | ${m} | ${h.rocks} | ${h.gap} | ${h.climb} | ${h.calm} | ${best}${r.flown === best ? '' : ` (now ${r.flown})`} | ${w} | ${a} | ${s} | ${i < 10 ? median(beginnerNeed(seed, m)) : ''} |`);
  });
  return out.join('\n');
}

// --- workers ---------------------------------------------------------------------------------------------------------
type Job = { kind: 'check'; seed: number; m: number } | { kind: 'eval'; part: number; seed: number; from: number; to: number };
function work(j: Job): unknown {
  if (j.kind === 'check') return check(j.seed, j.m);
  const p = PARTS[j.part - 1];
  return { seed: j.seed, from: j.from, f: flights(panel(p.who).slice(j.from, j.to), j.seed, p.bounds(9)[1]) } satisfies Saved;
}
/** Runs the jobs on the workers, handing each result to `done` as it comes; no new job after the time limit. */
async function farm(jobs: Job[], workers: number, limit: number, done: (r: unknown) => void) {
  const until = Date.now() + limit * 1000;
  let next = 0;
  let count = 0;
  const kids: ChildProcess[] = Array.from({ length: Math.min(workers, jobs.length) }, () => fork(process.argv[1], ['worker']));
  await Promise.all(
    kids.map(
      (kid) =>
        new Promise<void>((ok, fail) => {
          let busy = false;
          const send = () => {
            busy = next < jobs.length && Date.now() < until;
            if (busy) kid.send(jobs[next++]);
            else ok();
          };
          kid.on('message', (r) => {
            count++;
            done(r);
            send();
          });
          kid.on('exit', (code) => (busy ? fail(new Error(`worker stopped (${code})`)) : ok()));
          send();
        }),
    ),
  );
  kids.forEach((k) => k.kill());
  console.log(`${count} of ${jobs.length} done`);
}

async function main() {
  const [cmd, ...rest] = process.argv.slice(2);
  const opt = (name: string, d: string) => {
    const i = rest.indexOf(name);
    return i < 0 ? d : rest.splice(i, 2)[1];
  };
  const workers = Math.min(3, Number(opt('--workers', '3')));
  const limit = Number(opt('--limit', '3600'));
  const out = opt('--out', '/tmp/wayhome');
  const from = Number(opt('--from', '0'));
  const to = Number(opt('--to', '12'));
  mkdirSync(out, { recursive: true });
  const write = opt('--write', '');
  const [a, b, c] = rest.map(Number);
  if (cmd === 'shape') return console.log(shape(a, b));
  if (cmd === 'beginner') {
    console.log('first flights, walls hard in the opening (as early in the real data):', firstFlights(false));
    console.log('first flights, walls as now:', firstFlights(true));
    CAVES.slice(0, rest.length ? a : 10).forEach((v, i) => {
      const n = beginnerNeed(v.seed, v.m);
      console.log(`cave ${i + 1}: median tries ${median(n)}, within 10: ${n.filter((x) => x <= 10).length} of 24`);
    });
    return;
  }
  if (cmd === 'ladder') {
    const r = ladder(out);
    writeFileSync(`${out}/ladder.json`, JSON.stringify(r));
    if (write) writeCaves(r);
    return console.log(r.map((x, i) => `${i + 1}: seed ${x.seed}, ${x.m} m, best ${x.best}, tries ${x.tries}`).join('\n'));
  }
  if (cmd === 'eval') {
    const have = saved(out, a);
    const jobs: Job[] = [];
    // `eval part 0 0` adds players to the candidates `ladder` had close to each cave.
    const seeds = c ? Array.from({ length: c }, (_, i) => seedOf(a, b + i)) : (JSON.parse(readFileSync(`${out}/shortlist.json`, 'utf8')) as number[][])[a - 1];
    for (const seed of seeds) if ((have.get(seed)?.length ?? 0) === from) jobs.push({ kind: 'eval', part: a, seed, from, to });
    return farm(jobs, workers, limit, (r) => appendFileSync(`${out}/pick-${a}.jsonl`, JSON.stringify(r) + '\n'));
  }
  if (cmd !== 'table') return console.log('commands: table, eval, ladder, beginner, shape');
  const file = `${out}/table.jsonl`;
  const rows = new Map(lines<Row>(file).map((r) => [`${r.seed}/${r.m}`, r]));
  const jobs: Job[] = CAVES.filter((v) => !rows.has(`${v.seed}/${v.m}`)).map((v) => ({ kind: 'check', seed: v.seed, m: v.m }));
  await farm(jobs, workers, limit, (r) => {
    const row = r as Row;
    rows.set(`${row.seed}/${row.m}`, row);
    appendFileSync(file, JSON.stringify(row) + '\n');
  });
  console.log(markdown(rows));
}

if (process.argv[2] === 'worker') process.on('message', (j: Job) => process.send!(work(j)));
else void main();
