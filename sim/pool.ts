// Makes the pool of Daily caves of about equal difficulty (docs/sim-pool.md).
//   npm run pool                 keep 60 caves that pass the band, write server/.pool/caves.sql (gitignored)
//   npm run pool -- check        fresh players on the kept caves and on unfiltered caves: the before/after table
//   npm run pool -- calibrate    measure the simulated players again, write sim/panels.json
// Options: --n 60   --workers 8
// THE REPO IS PUBLIC: cave seeds go only into server/.pool/, never to the screen and never into git.
import './cavecache';
import { ChildProcess, fork } from 'node:child_process';
import { randomBytes } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { PROFILES, Person, makePerson, playRun, setSeed } from './players';

const OUT = 'server/.pool/caves.sql';
const PANELS = 'sim/panels.json';
const PX = 20; // px per metre, as in src/places.ts
const STAR1 = 200;
const STAR2 = 350;
const FINISH = 500;
const TRIES = 10;

/** Share (%) of a panel that must / may get there within 10 tries. */
export const BAND = {
  out: [55, 80], // players whose usual best is about 450 m get out (500 m)
  star2: [60, 90], // players whose usual best is 300-350 m reach 350 m
  star1: [75, 100], // the weakest quarter (usual best under 260 m) reach 200 m
} as const;

const hash = (...n: number[]) => n.reduce((h, v) => Math.imul(h ^ (v + 0x9e3779b9), 0x01000193) >>> 0, 0x811c9dc5);

// --- simulated players -----------------------------------------------------------------------------------------------
type Id = [profile: number, n: number];
interface Panels {
  w: Id[]; // weak: usual best 170-260 m
  b: Id[]; // usual best 300-350 m
  a: Id[]; // usual best 410-490 m
  strong: Id[]; // for the quiet-flight score
  mix: Id[]; // matched to real players' quartiles: under 245 / 245-455 / 455-605 / over 605 m
}
type Sets = { pick: Panels; check: Panels };

function person([t, n]: Id, quiet = false): Person {
  setSeed(hash(t, n));
  const p = makePerson(PROFILES[t]);
  return quiet ? { ...p, scout: 0 } : p;
}
/** One try; how far it got in metres (stops at `to`). */
function attempt(who: Person, id: Id, k: number, cave: number, to: number) {
  setSeed(hash(id[0], id[1], k, cave));
  return playRun(who, k, { cave, stopPx: to * PX });
}
/** Best of up to 10 tries, stopping once `to` is reached. */
function best(id: Id, cave: number, to: number): number {
  const who = person(id);
  let b = 0;
  for (let k = 0; k < TRIES && b < to; k++) b = Math.max(b, attempt(who, id, k, cave, to).px / PX);
  return b;
}

// --- judging one cave ------------------------------------------------------------------------------------------------
interface Cave {
  out: number;
  star2: number;
  star1: number;
  quiet: number;
}
/** Share of the panel reaching `to`, or null as soon as the band can no longer be met. */
function share(panel: Id[], cave: number, to: number, [lo, hi]: readonly [number, number]): number | null {
  let yes = 0;
  for (let i = 0; i < panel.length; i++) {
    if (best(panel[i], cave, to) >= to) yes++;
    const left = panel.length - 1 - i;
    if ((100 * (yes + left)) / panel.length < lo || (100 * yes) / panel.length > hi) return null;
  }
  return Math.round((100 * yes) / panel.length);
}
function judge(p: Panels, cave: number): Cave | null {
  // Cheapest first (short flights), so hopeless caves stop early.
  const star1 = share(p.w, cave, STAR1, BAND.star1);
  if (star1 === null) return null;
  const out = share(p.a, cave, FINISH, BAND.out);
  if (out === null) return null;
  const star2 = share(p.b, cave, STAR2, BAND.star2);
  if (star2 === null) return null;
  let quiet = 0;
  for (const id of p.strong)
    for (const q of [false, true]) {
      const who = person(id, q);
      for (let k = 0; k < TRIES / 2; k++) {
        const r = attempt(who, id, k, cave, FINISH);
        if (r.px >= FINISH * PX) quiet = Math.max(quiet, r.score);
      }
    }
  return quiet ? { out, star2, star1, quiet } : null;
}

interface Measured {
  mix: number[]; // share of the mixed players reaching 200, 350, 500 m
  out: number;
  star2: number;
  star1: number;
}
function measure(p: Panels, cave: number): Measured {
  const pct = (panel: Id[], to: number, at: number[] = [to]) => {
    const b = panel.map((id) => best(id, cave, to));
    return at.map((d) => Math.round((100 * b.filter((x) => x >= d).length) / b.length));
  };
  return { mix: pct(p.mix, FINISH, [STAR1, STAR2, FINISH]), out: pct(p.a, FINISH)[0], star2: pct(p.b, STAR2)[0], star1: pct(p.w, STAR1)[0] };
}

// --- calibration -----------------------------------------------------------------------------------------------------
const PER_PROFILE = 60;
const CAL_CAVES = 24;
const CAL_CAP = 650;
const popId = (set: number, j: number): Id => [Math.floor(j / PER_PROFILE), set * 1000 + (j % PER_PROFILE)];
/** Best of 5 tries on one cave, for every player of the population. */
function calCave(set: number, c: number): number[] {
  return Array.from({ length: PROFILES.length * PER_PROFILE }, (_, j) => {
    const id = popId(set, j);
    const who = person(id);
    let b = 0;
    for (let k = 0; k < 5 && b < CAL_CAP; k++) b = Math.max(b, attempt(who, id, k, hash(set, c, 4242), CAL_CAP).px / PX);
    return Math.round(b);
  });
}
function panelsFrom(set: number, caves: number[][]): Panels {
  const usual = caves[0].map((_, j) => {
    const v = caves.map((c) => c[j]).sort((x, y) => x - y);
    return { id: popId(set, j), m: v[v.length >> 1], tie: hash(set, j) };
  });
  usual.sort((x, y) => x.tie - y.tie); // a fixed shuffle, so panels mix the profiles
  const take = (n: number, lo: number, hi: number) => {
    const v = usual.filter((u) => u.m >= lo && u.m < hi).slice(0, n);
    console.log(`  usual best ${lo}-${hi} m: ${v.length} of ${n} players, median ${v.map((u) => u.m).sort((x, y) => x - y)[v.length >> 1]} m`);
    if (v.length < n) throw new Error('not enough simulated players in that range');
    return v.map((u) => u.id);
  };
  const all = usual.map((u) => u.m).sort((x, y) => x - y);
  console.log(`set ${set}: all ${all.length} players, quartiles ${[0.25, 0.5, 0.75].map((q) => all[Math.floor((all.length - 1) * q)]).join(' / ')} m`);
  return {
    w: take(24, 170, 260),
    b: take(24, 300, 351),
    a: take(24, 410, 491),
    strong: take(12, 600, 1e9),
    mix: [...take(15, 0, 245), ...take(15, 245, 455), ...take(15, 455, 605), ...take(15, 605, 1e9)],
  };
}

// --- workers ---------------------------------------------------------------------------------------------------------
type Job = { kind: 'judge'; seed: number } | { kind: 'measure'; seed: number } | { kind: 'cal'; set: number; c: number };
const loadPanels = () => JSON.parse(readFileSync(PANELS, 'utf8')) as Sets;

if (process.env.POOL_WORKER) {
  let sets: Sets | null = null;
  process.on('message', (j: Job) => {
    if (j.kind === 'cal') return process.send!({ r: calCave(j.set, j.c) });
    sets ??= loadPanels();
    process.send!({ r: j.kind === 'judge' ? judge(sets.pick, j.seed) : measure(sets.check, j.seed) });
  });
}

/** Runs jobs on the workers until `next` returns null or `done` returns true. */
async function farm(workers: number, next: () => Job | null, done: (job: Job, r: unknown) => boolean) {
  const kids: ChildProcess[] = Array.from({ length: workers }, () => fork(process.argv[1], [], { env: { ...process.env, POOL_WORKER: '1' } }));
  let stop = false;
  await Promise.all(
    kids.map(
      (kid) =>
        new Promise<void>((ok, fail) => {
          let job: Job | null = null;
          const send = () => {
            job = stop ? null : next();
            if (job) kid.send(job);
            else ok();
          };
          kid.on('message', (m: { r: unknown }) => {
            if (!stop && done(job!, m.r)) stop = true;
            send();
          });
          kid.on('exit', (code) => (stop || !job ? ok() : fail(new Error(`worker stopped (${code})`))));
          send();
        }),
    ),
  );
  kids.forEach((k) => k.kill());
}

const randomSeed = () => randomBytes(4).readUInt32LE(0);
const readPool = () =>
  existsSync(OUT) ? [...readFileSync(OUT, 'utf8').matchAll(/VALUES \((\d+), (\d+), (\d+), (\d+), (\d+)\);/g)].map((m) => m.slice(1).map(Number)) : [];
const arg = (name: string, d: number) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? d : Number(process.argv[i + 1]);
};

async function main() {
  const workers = Math.min(8, arg('--workers', 8));
  const cmd = ['check', 'calibrate'].find((c) => process.argv.includes(c)) ?? 'make';

  if (cmd === 'calibrate') {
    const res: number[][][] = [[], []];
    let i = 0;
    await farm(
      workers,
      () => (i < 2 * CAL_CAVES ? { kind: 'cal', set: i % 2, c: i++ >> 1 } : null),
      (j, r) => {
        if (j.kind === 'cal') res[j.set][j.c] = r as number[];
        return false;
      },
    );
    const sets: Sets = { pick: panelsFrom(0, res[0]), check: panelsFrom(1, res[1]) };
    writeFileSync(PANELS, JSON.stringify(sets) + '\n');
    return;
  }

  if (cmd === 'make') {
    const want = arg('--n', 60);
    const kept: [number, Cave][] = [];
    let tried = 0;
    const t0 = Date.now();
    mkdirSync('server/.pool', { recursive: true });
    if (existsSync(OUT)) throw new Error(`${OUT} exists already (it may be loaded in the database): move it away first`);
    await farm(
      workers,
      () => ({ kind: 'judge', seed: randomSeed() }),
      (j, r) => {
        tried++;
        if (r && j.kind === 'judge' && kept.length < want) {
          kept.push([j.seed, r as Cave]);
          writeFileSync(OUT, kept.map(([s, c]) => `INSERT OR IGNORE INTO caves (seed, out_pct, star2_pct, star1_pct, quiet) VALUES (${s}, ${c.out}, ${c.star2}, ${c.star1}, ${c.quiet});\n`).join(''));
          if (kept.length % 10 === 0) console.log(`kept ${kept.length} of ${tried} tried, ${Math.round((Date.now() - t0) / 1000)} s`);
        }
        return kept.length >= want;
      },
    );
    console.log(`${kept.length} caves in ${OUT}, ${tried} tried, ${Math.round((Date.now() - t0) / 1000)} s`);
    return;
  }

  const run = async (seeds: number[]) => {
    const out: Measured[] = [];
    let i = 0;
    await farm(
      workers,
      () => (i < seeds.length ? { kind: 'measure', seed: seeds[i++] } : null),
      (_, r) => (out.push(r as Measured), false),
    );
    return out;
  };
  const kept = readPool().map((r) => r[0]);
  if (!kept.length) throw new Error(`no caves in ${OUT}: run npm run pool first`);
  const before = await run(Array.from({ length: kept.length }, randomSeed));
  const after = await run(kept);
  const rows: [string, (m: Measured) => number][] = [
    [`mixed players reach ${STAR1} m`, (m) => m.mix[0]],
    [`mixed players reach ${STAR2} m`, (m) => m.mix[1]],
    [`mixed players reach ${FINISH} m`, (m) => m.mix[2]],
    ['~450 m players get out', (m) => m.out],
    ['300-350 m players reach 350 m', (m) => m.star2],
    ['weakest players reach 200 m', (m) => m.star1],
  ];
  console.log(`${kept.length} unfiltered caves (before) and ${kept.length} pool caves (after), %, within ${TRIES} tries, fresh players`);
  console.log('| | before: hardest / middle / easiest | after: hardest / middle / easiest |\n|---|---|---|');
  for (const [name, f] of rows) {
    const s = (v: Measured[]) => {
      const x = v.map(f).sort((a, b) => a - b);
      return `${x[0]} / ${x[(x.length - 1) >> 1]} / ${x[x.length - 1]}`;
    };
    console.log(`| ${name} | ${s(before)} | ${s(after)} |`);
  }
}

if (!process.env.POOL_WORKER && process.argv[1].endsWith('.pool.cjs')) void main();
