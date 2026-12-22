// Experiments for the opening: safeStartX and the first-run "slow clock" rescue. Changes CFG in this process
// only. Results and limits: docs/sim-opening-rescue.md.
//
//   npm run opening                      -> everything (parallel, a few minutes)
//   npm run opening -- exp=rock          -> one part: rock | session | first | newcomer
//   npm run opening -- exp=first safeStartX=700 rescue=every|once|first2
import { spawn } from 'node:child_process';
import { cpus } from 'node:os';
import { CFG } from '../src/config';
import { Cave } from '../src/cave';
import { Rng } from '../src/rng';
import { speedAt } from '../src/fairness';
import { Opts, PROFILES, Profile, Rescue, Result, gauss, makePerson, playRun, setSeed } from './players';

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
if (args.safeStartX) CFG.safeStartX = Number(args.safeStartX);
const RESCUE: Rescue = { lead: 0.5, scale: 0.3, once: args.rescue === 'once', untilSecondTap: args.rescue === 'first2' };

const med = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] ?? 0;
const pct = (r: Result[], f: (x: Result) => boolean) => ((100 * r.filter(f).length) / r.length).toFixed(1);
const hash = (...n: number[]) => n.reduce((h, v) => Math.imul(h ^ (v + 0x9e3779b9), 0x01000193) >>> 0, 0x811c9dc5);
const table = (head: string[], rows: string[][]) =>
  [head, head.map(() => '---'), ...rows].map((r) => `| ${r.join(' | ')} |`).join('\n');

const HEAD = ['players', 'runs', 'median s', '<8s %', '<2 taps %', 'floor %', 'ceiling %', 'rock %', 'unseen %', 'x3 %', 'rescued %', 'rescues/run'];
const row = (name: string, r: Result[]) => [
  name,
  String(r.length),
  med(r.map((x) => x.dur)).toFixed(1),
  pct(r, (x) => x.dur < 8),
  pct(r, (x) => x.pings < 2),
  pct(r, (x) => x.kind === 'floor'),
  pct(r, (x) => x.kind === 'ceiling'),
  pct(r, (x) => x.kind === 'spike'),
  pct(r, (x) => x.unseen),
  pct(r, (x) => x.maxMult >= 3),
  pct(r, (x) => x.rescues > 0),
  (r.reduce((a, x) => a + x.rescues, 0) / r.length).toFixed(2),
];

/** Same person and same cave seed for a given (type, person, run), whatever the variant. */
function run(p: Profile, type: number, person: number, runIdx: number, o: Opts = {}): Result {
  setSeed(hash(type, person));
  const who = makePerson(p);
  setSeed(hash(type, person, runIdx));
  return playRun(who, runIdx, { cave: hash(type, person, runIdx, 7), ...o });
}

function players(people: number, runs: number) {
  const all: Result[] = [];
  const rows = PROFILES.map((p, t) => {
    const res: Result[] = [];
    for (let i = 0; i < people; i++)
      for (let r = 0; r < runs; r++) res.push(run(p, t, i, r, r === 0 && args.rescue ? { rescue: RESCUE } : {}));
    all.push(...res);
    return row(p.name, res);
  });
  rows.push(row('ALL', all));
  console.log(table(HEAD, rows));
}

/** Time until the bat reaches the first rock, over `n` caves. */
function firstRock(n: number) {
  const times: number[] = [];
  for (let seed = 1; seed <= n; seed++) {
    const cave = new Cave(new Rng(seed));
    cave.ensure(20000);
    const minX = Math.min(...cave.segs.filter((s) => s.kind === 'spike').map((s) => s.minX));
    let x = 0;
    let t = 0;
    while (x < minX) {
      x += speedAt(x) / 120;
      t += 1 / 120;
    }
    times.push(t);
  }
  times.sort((a, b) => a - b);
  console.log(`first rock (${n} caves): median ${med(times).toFixed(1)} s, p10 ${times[n / 10].toFixed(1)} s, p90 ${times[(n * 9) / 10].toFixed(1)} s`);
}

// Log-normal waiting time with the given median (sigma 0.5): an assumption, not a measurement.
const wait = (median: number) => () => median * Math.exp(0.5 * gauss());

function newcomers(n: number) {
  const casual = 2; // Adult casual, once they know what a tap does
  const cases: [string, number, number | null, boolean, Rescue | null][] = [];
  // [label, median own discovery time (s), median prompt answer time (s), learns, rescue]
  cases.push(['never taps again, no rescue', Infinity, null, false, null]);
  for (const m of [0.7, 1.2, 2.0]) cases.push([`never on own; answers prompt ~${m}s; learns`, Infinity, m, true, RESCUE]);
  cases.push(['~1.2s; does NOT learn; rescue every time', Infinity, 1.2, false, { ...RESCUE, once: false }]);
  cases.push(['~1.2s; does NOT learn; rescue once', Infinity, 1.2, false, { ...RESCUE, once: true }]);
  for (const d of [1.0, 2.0, 3.0]) {
    cases.push([`works it out alone ~${d}s, no rescue`, d, null, true, null]);
    cases.push([`works it out alone ~${d}s; prompt ~1.2s`, d, 1.2, true, RESCUE]);
  }
  const rows = cases.map(([label, d, m, learns, rescue]) => {
    const res: Result[] = [];
    for (let i = 0; i < n; i++) {
      setSeed(hash(99, i));
      const discoverS = d === Infinity ? Infinity : wait(d)();
      const answer = m === null ? Infinity : wait(m)();
      res.push(run(PROFILES[casual], casual, i, 0, { newcomer: { discoverS, promptS: () => answer, learns }, rescue: rescue ?? undefined }));
    }
    return row(label, res);
  });
  console.log(table(HEAD, rows));
}

const X = [1600, 1100, 700];
if (args.exp === 'rock') firstRock(500);
else if (args.exp === 'session') players(Number(args.people ?? 20), 10);
else if (args.exp === 'first') players(Number(args.people ?? 600), 1);
else if (args.exp === 'newcomer') newcomers(Number(args.n ?? 1000));
else {
  const jobs: string[][] = [];
  for (const x of X) for (const exp of ['rock', 'session', 'first']) jobs.push([`exp=${exp}`, `safeStartX=${x}`]);
  for (const x of [1600, 700]) for (const rescue of ['every', 'once', 'first2']) jobs.push(['exp=first', `safeStartX=${x}`, `rescue=${rescue}`]);
  for (const rescue of ['every', 'once', 'first2']) jobs.push(['exp=session', 'safeStartX=1600', `rescue=${rescue}`]);
  for (const x of [1600, 700]) jobs.push(['exp=newcomer', `safeStartX=${x}`], ['exp=newcomer', `safeStartX=${x}`, 'rescue=first2']);
  const out: string[] = [];
  let next = 0;
  const worker = async () => {
    while (next < jobs.length) {
      const i = next++;
      out[i] = await new Promise<string>((ok, fail) => {
        const c = spawn(process.execPath, [process.argv[1], ...jobs[i]], { stdio: ['ignore', 'pipe', 'inherit'] });
        let s = '';
        c.stdout.on('data', (d) => (s += d));
        c.on('close', (code) => (code ? fail(new Error(jobs[i].join(' '))) : ok(s)));
      });
    }
  };
  Promise.all(Array.from({ length: Math.max(1, cpus().length - 4) }, worker)).then(() => {
    jobs.forEach((j, i) => console.log(`\n### ${j.join(' ')}\n${out[i]}`));
  });
}
