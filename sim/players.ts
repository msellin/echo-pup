// The "human" bots behind sim/humans.ts and sim/opening.ts: reaction delay, aim, attention and eyesight.
// They only act on walls they can actually see (lit, fading, or faint memory if their eyes/screen allow).
import { CFG } from '../src/config';
import { Game } from '../src/game';
import { Seg, distPS } from '../src/cave';

// Deterministic: same people, same caves for every tuning run.
let seed = 12345;
export const setSeed = (s: number) => {
  seed = s | 0;
};
Math.random = () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const gauss = () => Math.sqrt(-2 * Math.log(Math.random() || 1e-9)) * Math.cos(2 * Math.PI * Math.random());

export interface Profile {
  name: string;
  reactMs: [number, number]; // mean, sd
  aim: number; // how far off (world units) their sense of position/margin is
  horizon: number; // seconds ahead they plan
  scout: number; // urge to ping just to see (0..1)
  lapsePerS: number; // chance per second of looking away
  lapseMs: number;
  minVisible: number; // faintest wall brightness they notice (screen glare, eyesight)
}

export const PROFILES: Profile[] = [
  { name: 'Kid 8-11', reactMs: [330, 70], aim: 14, horizon: 0.45, scout: 0.8, lapsePerS: 0.03, lapseMs: 300, minVisible: 0.08 },
  { name: 'Teen gamer 14-18', reactMs: [230, 40], aim: 6, horizon: 0.8, scout: 0.3, lapsePerS: 0.005, lapseMs: 250, minVisible: 0.08 },
  { name: 'Adult casual 25-45', reactMs: [290, 60], aim: 10, horizon: 0.6, scout: 0.5, lapsePerS: 0.015, lapseMs: 300, minVisible: 0.1 },
  { name: 'Adult gamer 25-40', reactMs: [250, 45], aim: 7, horizon: 0.75, scout: 0.35, lapsePerS: 0.008, lapseMs: 250, minVisible: 0.1 },
  { name: 'Older 55-70', reactMs: [380, 80], aim: 12, horizon: 0.6, scout: 0.5, lapsePerS: 0.02, lapseMs: 350, minVisible: 0.18 },
  { name: 'Phone on a bus', reactMs: [320, 70], aim: 12, horizon: 0.5, scout: 0.5, lapsePerS: 0.05, lapseMs: 400, minVisible: 0.2 },
];
export const CAP_S = 180;
const DT = 1 / 120;

export interface Person extends Profile {
  react: number;
  sd: number;
  margin: number;
}

export function makePerson(p: Profile): Person {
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

function gapAt(segs: Seg[], x: number): [number, number, boolean] {
  let top = 0;
  let bot = CFG.worldH;
  let any = false;
  const spikes: number[] = [];
  for (const s of segs) {
    if (s.minX > x || s.maxX < x) continue;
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

/** First-run rescue: when the floor is `lead` game-seconds away, the clock runs at `scale` until the next tap. */
export interface Rescue {
  lead: number;
  scale: number;
  once: boolean; // only the first time in the run
  untilSecondTap?: boolean; // only while the start tap is the only tap so far
}

/** Would an untouched bat hit the floor within `lead` seconds? (The game knows the whole cave.) */
function floorWithin(g: Game, lead: number): boolean {
  const r = CFG.hitR - CFG.wallInset;
  let x = g.px;
  let y = g.py;
  let vy = g.vy;
  const floor = g.cave.segs.filter((s) => s.kind === 'floor' && s.maxX >= x - r && s.minX <= x + g.speed * lead + 40);
  for (let t = 0; t < lead; t += DT) {
    x += g.speed * DT;
    vy = Math.min(vy + CFG.gravity * DT, CFG.maxFall);
    y += vy * DT;
    for (const s of floor) if (s.minX <= x + r && s.maxX >= x - r && distPS(x, y, s) < r) return true;
  }
  return false;
}

export interface Opts {
  cave?: number; // fixed cave seed
  stopPx?: number; // the run ends here (a finish line), alive
  rescue?: Rescue;
  /** A newcomer who does not know yet that tapping lifts: after the start tap they do nothing until
   *  `discoverS` (real seconds; Infinity = never) or until they answer the prompt. Then they play as their profile. */
  /** A beginner who taps far too often (median gap `gapS`) for the first `forS` seconds, then plays as their profile. */
  masher?: { gapS: number; forS: number };
  newcomer?: { discoverS: number; promptS: () => number; learns: boolean };
}

export interface Result {
  dur: number;
  px: number; // how far they got, world units
  score: number;
  pps: number;
  pings: number;
  maxMult: number;
  unseen: boolean;
  cause: string;
  kind: string; // floor | ceiling | spike | out | alive
  rescues: number;
  passed: boolean; // got past the first rock
  bumps: number;
  killerFrac: number | null; // obstacle height / gap, if an obstacle killed them
  warnMs: number | null;
}

export function playRun(who: Person, runIdx: number, o: Opts = {}): Result {
  const g = new Game(o.cave ?? null);
  // Learning over the session: better planning and aim, reaction barely changes.
  const horizon = who.horizon + 0.03 * runIdx;
  const aim = who.aim * Math.pow(0.93, runIdx);
  const hop = (CFG.impulse * CFG.impulse) / (2 * CFG.gravity);
  let pendingAt = -1; // real time
  let lapseUntil = -1;
  let nextThink = 0;
  let rt = 0; // real time; equals game time unless the rescue slows the clock
  let acc = 0;
  let slow = false;
  let rescues = 0;
  let knows = !o.newcomer;
  let mashAt = o.masher ? o.masher.gapS : Infinity;
  let passed = false;
  g.input(); // start (first tap pings)
  while (g.phase === 'run' && g.time < CAP_S && g.px < (o.stopPx ?? Infinity)) {
    if (o.newcomer && !knows && rt >= o.newcomer.discoverS) knows = true;
    if (o.rescue && !slow && !(o.rescue.once && rescues) && !(o.rescue.untilSecondTap && g.pings >= 2) && floorWithin(g, o.rescue.lead)) {
      slow = true;
      rescues++;
      // The prompt wakes an inattentive player and tells a newcomer what to do.
      const wait = knows ? Math.max(120, who.react + gauss() * who.sd) / 1000 : o.newcomer!.promptS();
      if (pendingAt < 0 || pendingAt > rt + wait) pendingAt = rt + wait;
      lapseUntil = -1;
    }
    if (pendingAt >= 0 && rt >= pendingAt) {
      g.input();
      pendingAt = -1;
      slow = false;
      if (o.newcomer?.learns) knows = true;
    }
    if (o.masher && rt >= mashAt) {
      g.input();
      mashAt = rt < o.masher.forS ? rt + o.masher.gapS * Math.exp(0.5 * gauss()) : Infinity;
    }
    if (g.px > g.cave.firstRockX + 40 * CFG.rockCols) passed = true;
    if (knows && !(o.masher && rt < o.masher.forS) && rt >= nextThink && rt >= lapseUntil && pendingAt < 0) {
      nextThink = rt + 0.05;
      if (Math.random() < who.lapsePerS * 0.05) lapseUntil = rt + who.lapseMs / 1000;
      else {
        let top = -1e9;
        let bot = 1e9;
        let knowsAhead = false;
        const reach = g.speed * horizon;
        const segs = g.cave.segs.filter((s) => s.maxX >= g.px && s.minX <= g.px + reach && seen(g, who, s));
        for (let a = 0; a <= reach; a += 6) {
          const [t, b, any] = gapAt(segs, g.px + a);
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
          pendingAt = rt + r;
        }
      }
    }
    rt += DT;
    acc += slow ? o.rescue!.scale : 1;
    if (acc >= 1 - 1e-9) {
      acc -= 1;
      g.update(DT);
    }
  }
  const dur = g.time - g.runStart;
  const s = g.hitSeg;
  return {
    dur,
    px: g.px,
    score: Math.floor(g.score),
    pps: g.pings / Math.max(dur, 0.1),
    pings: g.pings,
    maxMult: g.maxMult,
    unseen: g.phase === 'dead' && (!s || s.firstRevealedAt < 0),
    kind: g.phase !== 'dead' ? 'alive' : s ? s.kind : 'out',
    rescues,
    passed,
    bumps: g.bumps,
    killerFrac: s && s.feat ? s.feat.h / s.feat.gap : null,
    warnMs: s && s.kind === 'spike' && s.firstRevealedAt >= 0 ? (g.time - s.firstRevealedAt) * 1000 : null,
    cause: g.phase !== 'dead' ? 'alive' : !s ? 'out' : s.kind === 'spike' ? 'spike' : g.vy < 0 ? 'ceiling(rising)' : s.kind + (g.vy > 0 ? '(falling)' : ''),
  };
}
