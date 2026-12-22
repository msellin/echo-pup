// Simulated playtest: "human" bots with different reaction times, aim, attention and eyesight.
// They only act on walls they can actually see (lit, fading, or faint memory if their eyes/screen allow),
// and every decision reaches the game after a sampled reaction delay.
// This is a sanity check for tuning, NOT a substitute for real people.
//
//   npm run sim                 -> current config
//   npm run sim -- key=value    -> override any CFG number, e.g. difficultyDist=6000
import { CFG } from '../src/config';
import { Game } from '../src/game';
import { Seg, distPS } from '../src/cave';

// Deterministic: same people, same caves for every tuning run.
let seed = 12345;
Math.random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const gauss = () => Math.sqrt(-2 * Math.log(Math.random() || 1e-9)) * Math.cos(2 * Math.PI * Math.random());

let PEOPLE = 8;
let RUNS = 10;
for (const arg of process.argv.slice(2)) {
  const [k, v] = arg.split('=');
  if (k === 'people') { PEOPLE = Number(v); continue; }
  if (k === 'runs') { RUNS = Number(v); continue; }
  if (k in CFG) (CFG as Record<string, unknown>)[k] = v === 'true' ? true : v === 'false' ? false : Number(v);
}

interface Profile {
  name: string;
  reactMs: [number, number]; // mean, sd
  aim: number; // how far off (world units) their sense of position/margin is
  horizon: number; // seconds ahead they plan
  scout: number; // urge to ping just to see (0..1)
  lapsePerS: number; // chance per second of looking away
  lapseMs: number;
  minVisible: number; // faintest wall brightness they notice (screen glare, eyesight)
}

const PROFILES: Profile[] = [
  { name: 'Kid 8-11', reactMs: [330, 70], aim: 14, horizon: 0.45, scout: 0.8, lapsePerS: 0.03, lapseMs: 300, minVisible: 0.08 },
  { name: 'Teen gamer 14-18', reactMs: [230, 40], aim: 6, horizon: 0.8, scout: 0.3, lapsePerS: 0.005, lapseMs: 250, minVisible: 0.08 },
  { name: 'Adult casual 25-45', reactMs: [290, 60], aim: 10, horizon: 0.6, scout: 0.5, lapsePerS: 0.015, lapseMs: 300, minVisible: 0.1 },
  { name: 'Adult gamer 25-40', reactMs: [250, 45], aim: 7, horizon: 0.75, scout: 0.35, lapsePerS: 0.008, lapseMs: 250, minVisible: 0.1 },
  { name: 'Older 55-70', reactMs: [380, 80], aim: 12, horizon: 0.6, scout: 0.5, lapsePerS: 0.02, lapseMs: 350, minVisible: 0.18 },
  { name: 'Phone on a bus', reactMs: [320, 70], aim: 12, horizon: 0.5, scout: 0.5, lapsePerS: 0.05, lapseMs: 400, minVisible: 0.2 },
];
const CAP_S = 180;
const DT = 1 / 120;

interface Person extends Profile {
  react: number;
  sd: number;
  margin: number;
}

function makePerson(p: Profile): Person {
  const f = 1 + 0.15 * gauss();
  return { ...p, react: p.reactMs[0] * f, sd: p.reactMs[1], margin: 8 + Math.abs(gauss()) * p.aim };
}

function brightness(g: Game, s: Seg): number {
  if (s.revealedAt < 0) return 0;
  const age = g.time - s.revealedAt;
  const mem = s.kind === 'spike' ? CFG.spikeMemory : CFG.memory;
  return age < CFG.fullBrightS ? 1 : 1 - (1 - mem) * Math.min(1, (age - CFG.fullBrightS) / CFG.fadeS);
}

function seen(g: Game, who: Person, s: Seg): boolean {
  if (s.maxX > g.px - CFG.ambientR && s.minX < g.px + CFG.ambientR && distPS(g.px, g.py, s) < CFG.ambientR) return true;
  return brightness(g, s) >= who.minVisible;
}

function gapAt(g: Game, who: Person, x: number): [number, number, boolean] {
  let top = 0;
  let bot = CFG.worldH;
  let any = false;
  const spikes: number[] = [];
  for (const s of g.cave.segs) {
    if (s.minX > x || s.maxX < x || !seen(g, who, s)) continue;
    any = true;
    const y = s.x2 === s.x1 ? s.y1 : s.y1 + ((x - s.x1) / (s.x2 - s.x1)) * (s.y2 - s.y1);
    if (s.kind === 'ceiling') top = Math.max(top, y);
    else if (s.kind === 'floor') bot = Math.min(bot, y);
    else spikes.push(y);
  }
  for (const y of spikes) {
    if (Math.abs(y - top) < Math.abs(y - bot)) top = Math.max(top, y);
    else bot = Math.min(bot, y);
  }
  return [top, bot, any];
}

interface Result {
  dur: number;
  score: number;
  pps: number;
  maxMult: number;
  unseen: boolean;
  cause: string;
  killerFrac: number | null; // obstacle height / gap, if an obstacle killed them
  warnMs: number | null;
}

function playRun(who: Person, runIdx: number): Result {
  const g = new Game();
  // Learning over the session: better planning and aim, reaction barely changes.
  const horizon = who.horizon + 0.03 * runIdx;
  const aim = who.aim * Math.pow(0.93, runIdx);
  const hop = (CFG.impulse * CFG.impulse) / (2 * CFG.gravity);
  let pendingAt = -1;
  let lapseUntil = -1;
  let nextThink = 0;
  g.input(); // start (first tap pings)
  while (g.phase === 'run' && g.time < CAP_S) {
    if (pendingAt >= 0 && g.time >= pendingAt) {
      g.input();
      pendingAt = -1;
    }
    if (g.time >= nextThink && g.time >= lapseUntil && pendingAt < 0) {
      nextThink = g.time + 0.05;
      if (Math.random() < who.lapsePerS * 0.05) lapseUntil = g.time + who.lapseMs / 1000;
      else {
        let top = -1e9;
        let bot = 1e9;
        let knowsAhead = false;
        for (let a = 0; a <= g.speed * horizon; a += 6) {
          const [t, b, any] = gapAt(g, who, g.px + a);
          top = Math.max(top, t);
          bot = Math.min(bot, b);
          if (any && a > g.speed * 0.3) knowsAhead = true;
        }
        const est = g.py + gauss() * aim; // imperfect sense of where they are
        const low = Math.max(top + hop + who.margin, (top + bot) / 2);
        const falling = g.vy > 0;
        const needLift = est > low && falling;
        const sinceP = g.time - g.lastPingAt;
        const curious = !knowsAhead && sinceP > 0.5 && Math.random() < who.scout * 0.3 && est - hop > top + who.margin;
        if (needLift || curious) {
          const r = Math.max(120, who.react + gauss() * who.sd) / 1000;
          pendingAt = g.time + r;
        }
      }
    }
    g.update(DT);
  }
  const dur = g.time - g.runStart;
  const s = g.hitSeg;
  return {
    dur,
    score: Math.floor(g.score),
    pps: g.pings / Math.max(dur, 0.1),
    maxMult: g.maxMult,
    unseen: g.phase === 'dead' && (!s || s.firstRevealedAt < 0),
    killerFrac: s && s.feat ? s.feat.h / s.feat.gap : null,
    warnMs: s && s.kind === 'spike' && s.firstRevealedAt >= 0 ? (g.time - s.firstRevealedAt) * 1000 : null,
    cause: g.phase !== 'dead' ? 'alive' : !s ? 'out' : s.kind === 'spike' ? 'spike' : g.vy < 0 ? 'ceiling(rising)' : s.kind + (g.vy > 0 ? '(falling)' : ''),
  };
}

const med = (a: number[]) => {
  const s = [...a].sort((x, y) => x - y);
  return s.length ? s[Math.floor(s.length / 2)] : 0;
};
const pct = (n: number, d: number) => `${Math.round((100 * n) / Math.max(d, 1))}%`;

const topCause = (res: Result[]) => {
  const c: Record<string, number> = {};
  for (const r of res) c[r.cause] = (c[r.cause] || 0) + 1;
  return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([k, v]) => `${k} ${pct(v, res.length)}`).join(', ');
};
const rows: string[][] = [];
const all: Result[] = [];
for (const p of PROFILES) {
  const first: Result[] = [];
  const late: Result[] = [];
  const res: Result[] = [];
  for (let i = 0; i < PEOPLE; i++) {
    const who = makePerson(p);
    for (let r = 0; r < RUNS; r++) {
      const x = playRun(who, r);
      res.push(x);
      if (r < 3) first.push(x);
      if (r >= RUNS - 3) late.push(x);
    }
  }
  all.push(...res);
  rows.push([
    p.name,
    med(first.map((r) => r.dur)).toFixed(0) + 's',
    med(late.map((r) => r.dur)).toFixed(0) + 's',
    pct(first.filter((r) => r.dur < 8).length, first.length),
    pct(late.filter((r) => r.dur >= CAP_S).length, late.length),
    med(res.map((r) => r.pps)).toFixed(2),
    pct(res.filter((r) => r.maxMult >= 3).length, res.length),
    pct(res.filter((r) => r.unseen).length, res.length),
    topCause(res),
  ]);
}
const head = ['Player type', 'First 3 runs', 'Last 3 runs', 'Die <8s early', 'Hit 3-min cap', 'Pings/s', 'Reach x3', 'Unseen death', 'Main deaths'];
const w = head.map((h, i) => Math.max(h.length, ...rows.map((r) => r[i].length)));
const line = (r: string[]) => r.map((c, i) => c.padEnd(w[i])).join('  ');
console.log(line(head));
for (const r of rows) console.log(line(r));
console.log(`(${PEOPLE} people x ${RUNS} runs per type; survival = median seconds)`);
const obst = all.filter((r) => r.killerFrac !== null);
console.log(
  `ALL: first-run survival ${med(all.map((r) => r.dur)).toFixed(1)}s | obstacle deaths ${pct(obst.length, all.length)}` +
    ` | killer height/gap median ${med(obst.map((r) => r.killerFrac!)).toFixed(2)}` +
    ` | killers taller than half the gap ${pct(obst.filter((r) => r.killerFrac! > 0.5).length, obst.length)}` +
    ` | obstacle warning median ${med(obst.filter((r) => r.warnMs !== null).map((r) => r.warnMs!)).toFixed(0)}ms` +
    ` | unseen ${pct(all.filter((r) => r.unseen).length, all.length)} | reach x3 ${pct(all.filter((r) => r.maxMult >= 3).length, all.length)}`,
);
