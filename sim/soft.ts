// Soft walls in the opening, and a shorter opening with them. Results: docs/sim-soft-walls.md.
//   npm run soft                       -> all variants in parallel (about a minute)
//   npm run soft -- soft=1 x=1600      -> one variant
import { spawn } from 'node:child_process';
import { CFG } from '../src/config';
import { Game } from '../src/game';
import { Opts, PROFILES, Result, gauss, makePerson, playRun, setSeed } from './players';

const args = Object.fromEntries(process.argv.slice(2).map((a) => a.split('=')));
const N = Number(args.n ?? 250);
const hash = (...n: number[]) => n.reduce((h, v) => Math.imul(h ^ (v + 0x9e3779b9), 0x01000193) >>> 0, 0x811c9dc5);
const med = (a: number[]) => [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] ?? 0;
const pct = (r: Result[], f: (x: Result) => boolean) => ((100 * r.filter(f).length) / r.length).toFixed(0).padStart(4);
const wait = (m: number) => m * Math.exp(0.5 * gauss());

function group(name: string, types: number[], opt: () => Opts) {
  const all: Result[] = [];
  for (const t of types)
    for (let i = 0; i < N; i++) {
      setSeed(hash(t, i));
      const who = makePerson(PROFILES[t]);
      setSeed(hash(t, i, 5));
      all.push(playRun(who, 0, { cave: hash(t, i, 7), ...opt() }));
    }
  const s = all.map((x) => x.score).sort((a, b) => a - b);
  console.log(
    `${name.padEnd(34)} past rock ${pct(all, (x) => x.passed)}%  <5s ${pct(all, (x) => x.dur < 5)}%  median ${med(all.map((x) => x.dur)).toFixed(1).padStart(5)} s  ` +
      `score med ${String(med(s)).padStart(4)} p90 ${String(s[Math.floor(s.length * 0.9)]).padStart(5)}  100+ ${pct(all, (x) => x.score >= 100)}%  touches ${(all.reduce((a, x) => a + x.bumps, 0) / all.length).toFixed(1)}`,
  );
}
/** Not a player at all: taps every `gap` seconds, or never. */
function machine(name: string, gap: number) {
  const s: number[] = [];
  for (let i = 0; i < N; i++) {
    const g = new Game(hash(77, i));
    g.input();
    let next = gap;
    while (g.phase === 'run' && g.time < 120) {
      if (g.time - g.runStart >= next) {
        g.input();
        next += gap;
      }
      g.update(1 / 120);
    }
    s.push(Math.floor(g.score));
  }
  s.sort((a, b) => a - b);
  console.log(`${name.padEnd(34)} score med ${med(s)} max ${s[N - 1]}  100+ ${((100 * s.filter((x) => x >= 100).length) / N).toFixed(0)}%`);
}

if (args.x) {
  CFG.safeStartX = Number(args.x);
  CFG.softWalls = args.soft !== '0';
  CFG.softNoScore = args.noscore !== '0';
  const casual = [0, 2, 4];
  group('knows the game, skilled', [1, 3], () => ({}));
  group('knows the game, casual/kid/older', casual, () => ({}));
  group('taps too much, learns after ~3 s', casual, () => ({ masher: { gapS: 0.28, forS: wait(3) } }));
  group('taps too much, learns after ~6 s', casual, () => ({ masher: { gapS: 0.28, forS: wait(6) } }));
  group('waits, works it out after ~2 s', casual, () => ({ newcomer: { discoverS: wait(2), promptS: () => 0, learns: true } }));
  group('waits, works it out after ~5 s', casual, () => ({ newcomer: { discoverS: wait(5), promptS: () => 0, learns: true } }));
  machine('never taps', Infinity);
  for (const g of [0.15, 0.3, 0.6, 1]) machine(`taps every ${g} s, blind`, g);
} else {
  const jobs = [['x=1600', 'soft=0'], ['x=1600', 'soft=1', 'noscore=0'], ['x=1600', 'soft=1'], ['x=1100', 'soft=0'], ['x=1100', 'soft=1'], ['x=700', 'soft=1']];
  void Promise.all(
    jobs.map(
      (j) =>
        new Promise<string>((ok, fail) => {
          const c = spawn(process.execPath, [process.argv[1], ...j, `n=${N}`], { stdio: ['ignore', 'pipe', 'inherit'] });
          let s = '';
          c.stdout.on('data', (d) => (s += d));
          c.on('close', (code) => (code ? fail(new Error(j.join(' '))) : ok(s)));
        }),
    ),
  ).then((out) => jobs.forEach((j, i) => console.log(`\n### ${j.join(' ')}\n${out[i]}`)));
}
