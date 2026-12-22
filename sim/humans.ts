// Simulated playtest: "human" bots with different reaction times, aim, attention and eyesight.
// They only act on walls they can actually see (lit, fading, or faint memory if their eyes/screen allow),
// and every decision reaches the game after a sampled reaction delay.
// This is a sanity check for tuning, NOT a substitute for real people.
//
//   npm run sim                 -> current config
//   npm run sim -- key=value    -> override any CFG number, e.g. difficultyDist=6000
import { CFG } from '../src/config';
import { CAP_S, PROFILES, Result, makePerson, playRun } from './players';

let PEOPLE = 8;
let RUNS = 10;
for (const arg of process.argv.slice(2)) {
  const [k, v] = arg.split('=');
  if (k === 'people') { PEOPLE = Number(v); continue; }
  if (k === 'runs') { RUNS = Number(v); continue; }
  if (k in CFG) (CFG as Record<string, unknown>)[k] = v === 'true' ? true : v === 'false' ? false : Number(v);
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
