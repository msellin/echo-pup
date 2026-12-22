// npm test: recorded runs must replay to the exact same death step and score; tampered runs must fail.
import { replay } from '../src/replay';
import { play } from './bot';
import type { RunRecord } from '../src/game';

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
    check(!replay({ ...rec, taps }).ok, `seed ${seed}: run with a tap removed accepted`);
    // (A slightly shifted tap can be a different, genuinely survivable run: fine, the server scores it itself.)
  }
  check(!replay({ ...rec, seed: rec.seed + 1 }).ok, `seed ${seed}: other seed accepted`);
  check(replay({ ...rec, unpauses: [5, 50, 200].filter((t) => t < rec.ticks) }).score === r.score, `seed ${seed}: forged unpauses changed the outcome`);
}
check(!replay({ v: 1, build: 'x', mode: 'endless', day: null, seed: 1, taps: [5], unpauses: [], ticks: 10, score: 0, silence: 0 }).ok, 'first tap not at 0');
check(!replay({ v: 1, build: 'x', mode: 'endless', day: null, seed: 1, taps: [0], unpauses: [], ticks: 1e9, score: 0, silence: 0 }).ok, 'huge ticks');
check(
  !replay({ v: 1, build: 'x', mode: 'endless', day: null, seed: 1, taps: Array.from({ length: 500 }, () => 0), unpauses: [], ticks: 1200, score: 0, silence: 0 }).ok,
  '500 taps in one step accepted',
);

// Golden replays: saved runs must keep their exact scores. If physics or generation changes on purpose,
// bump BUILD_ID (old clients' runs become invalid anyway) and refresh with: UPDATE_GOLDEN=1 npm test
import fs from 'node:fs';
import { BUILD_ID } from '../src/config';
const GOLD = 'test/golden.json';
if (process.env.UPDATE_GOLDEN) {
  const runs = [11, 23, 37, 41, 59, 73].map((s, i) => play(s, 1 + (i % 4), i === 2 ? 400 : -1).lastRecord!);
  fs.writeFileSync(GOLD, JSON.stringify({ build: BUILD_ID, runs }, null, 0));
  console.log(`golden: wrote ${runs.length} runs for ${BUILD_ID}`);
} else {
  const gold = JSON.parse(fs.readFileSync(GOLD, 'utf8')) as { build: string; runs: RunRecord[] };
  for (const g of gold.runs) {
    const r = replay(g);
    check(
      r.ok && r.score === g.score && r.ticks === g.ticks,
      gold.build === BUILD_ID
        ? `golden run seed ${g.seed} changed (${r.reason ?? r.score}): physics changed without a BUILD_ID bump`
        : `golden runs are from ${gold.build}; after bumping BUILD_ID refresh them: UPDATE_GOLDEN=1 npm test`,
    );
  }
}

console.log(`replay: 60 runs, longest ${(longest.ticks / 120).toFixed(0)} s of play replayed in ${longest.ms.toFixed(1)} ms, ${fails} failures`);
process.exit(fails ? 1 : 0);
