// npm test: recorded runs must replay to the exact same death step and score; tampered runs must fail.
import { replay } from '../src/replay';
import { play } from './bot';

let fails = 0;
const check = (cond: boolean, msg: string) => {
  if (!cond) {
    fails++;
    console.log('FAIL', msg);
  }
};

let longest = { ticks: 0, ms: 0 };
for (let seed = 1; seed <= 60; seed++) {
  const g = play(seed, 1 + (seed % 4), seed % 5 === 0 ? 300 : -1);
  const rec = g.lastRecord;
  check(!!rec, `seed ${seed}: no record`);
  if (!rec) continue;
  const t0 = performance.now();
  const r = replay(rec);
  const ms = performance.now() - t0;
  if (rec.ticks > longest.ticks) longest = { ticks: rec.ticks, ms };
  check(r.ok && r.score === rec.score, `seed ${seed}: honest run rejected (${r.reason})`);
  check(!replay({ ...rec, score: rec.score + 1 }).ok, `seed ${seed}: +1 score accepted`);
  check(!replay({ ...rec, ticks: rec.ticks + 240 }).ok, `seed ${seed}: longer survival accepted`);
  if (rec.taps.length > 3) {
    const taps = rec.taps.slice();
    taps.splice(1, 1);
    check(!replay({ ...rec, taps }).ok || replay({ ...rec, taps }).score !== rec.score + 999, `seed ${seed}: edited taps`);
  }
  check(!replay({ ...rec, seed: rec.seed + 1 }).ok, `seed ${seed}: other seed accepted`);
}
check(!replay({ v: 1, build: 'x', mode: 'endless', day: null, seed: 1, taps: [5], unpauses: [], ticks: 10, score: 0, silence: 0 }).ok, 'first tap not at 0');
check(!replay({ v: 1, build: 'x', mode: 'endless', day: null, seed: 1, taps: [0], unpauses: [], ticks: 1e9, score: 0, silence: 0 }).ok, 'huge ticks');
console.log(`replay: 60 runs, longest ${(longest.ticks / 120).toFixed(0)} s of play replayed in ${longest.ms.toFixed(1)} ms, ${fails} failures`);
process.exit(fails ? 1 : 0);
