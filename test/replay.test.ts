// npm test: recorded runs must replay to the exact same death step and score; tampered runs must fail.
import { replay } from '../src/replay';
import { play } from './bot';
import { Game, type RunRecord } from '../src/game';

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
import { CAVES } from '../src/wayhome-caves';
import { BUILD_ID, ESCAPE } from '../src/config';
import { gatesFor, starsFor, starsOut } from '../src/escape';
import { homeMarks, homeTargets } from '../src/wayhome';
import { loadBest, loadRuns, resultsText } from '../src/stats';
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

// The finishable Daily cave (src/escape.ts). Seed 3 at skill 3 flies far past 500 m in a cave without the rule.
const OFF = ESCAPE.from;
const M = ESCAPE.m;
const DAY = '2099-01-05';
ESCAPE.from = DAY;
let events: string[] = [];
let at499 = { ticks: 0, score: 0 };
const fly = (mode: 'daily' | 'endless', day: string, seed = 3, skill = 3, stopAt = Infinity) => {
  events = [];
  return play(seed, skill, -1, stopAt, (g) => {
    g.mode = mode;
    g.day = day;
    g.onGate = (n) => events.push(`star ${n}`);
    g.onDaylight = () => events.push(`daylight ${Math.floor(g.px / 20)}`);
    g.onEscaped = () => events.push('escaped');
    g.onDeath = () => events.push('over');
    const update = g.update.bind(g);
    g.update = (dt) => {
      update(dt);
      if (g.phase === 'run' && g.px < 499 * 20) at499 = { ticks: g.tick, score: Math.floor(g.score) };
    };
  });
};

// The walls before the first rock bounce the bat: nobody may sink through a steep floor there (it happened to real players).
for (let seed = 1; seed <= 200; seed++)
  for (const every of [1e9, 240]) {
    const g = new Game(seed);
    g.best = { score: 0, silence: 0 };
    g.input();
    while (g.phase === 'run' && g.px < 2600) {
      if (g.tick && g.tick % every === 0) g.input();
      g.update(1 / 120);
    }
    check(g.phase !== 'dead' || !!g.hitSeg, `seed ${seed}: the bat left the cave at ${Math.round(g.px / 20)} m`);
  }

// Stand-in browser storage, to read back what an escaped run saves.
const kept = new Map<string, string>();
(globalThis as { localStorage?: unknown }).localStorage = { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v) };
const out = fly('daily', DAY);
const rec = out.lastRecord!;
check(out.escaped && out.phase === 'dead' && out.gates === 3 && out.stars === starsFor(DAY, 500, true, Math.floor(out.score)), 'daily run did not get out');
check(out.px >= 10000 && out.prevPx < 10000, `got out on the wrong step: ${out.prevPx} -> ${out.px}`);
check(events.join() === 'star 1,star 2,daylight 420,star 3,escaped,over', `events: ${events.join()}`);
const flown = rec.score - ESCAPE.bonus;
check(flown > 0 && flown < ESCAPE.bonus, `flying score to the way out: ${flown}`);
const log = loadRuns().slice(-1)[0];
check(log?.deathCause === 'escaped' && log.score === rec.score && log.dist >= 10000, `play log of an escaped run: ${log?.deathCause}`);
check(loadBest('daily', DAY).score === rec.score && out.lastRunNewBest, 'saved best of an escaped run');
check(/got out: 1\/1\n/.test(resultsText()) && /never-revealed walls: 0\/0/.test(resultsText()), 'copied results count the way out as a death');
const good = replay(rec);
check(good.ok && good.score === rec.score && good.ticks === rec.ticks, `escaped run refused: ${good.reason}`);
// Claims the replay must refuse.
check(!replay({ ...rec, score: flown }).ok, 'escaped run without the bonus accepted');
check(!replay({ ...rec, ticks: rec.ticks - 1, taps: rec.taps.filter((t) => t < rec.ticks) }).ok, 'escape claimed one step early');
const early = at499;
check(!replay({ ...rec, ticks: early.ticks, score: early.score + ESCAPE.bonus, taps: rec.taps.filter((t) => t <= early.ticks) }).ok, 'escape claimed at 499 m');
check(!replay({ ...rec, ticks: early.ticks, score: early.score, taps: rec.taps.filter((t) => t <= early.ticks) }).ok, 'a run that just stops accepted');
// After the ending: a tap on the winning step is ignored (as after a crash), later ones are refused.
check(replay({ ...rec, taps: [...rec.taps, rec.ticks] }).score === rec.score, 'a tap on the winning step changed the run');
check(!replay({ ...rec, taps: [...rec.taps, rec.ticks + 1] }).ok, 'a tap after the ending accepted');
check(!replay({ ...rec, ticks: rec.ticks + 60, taps: [...rec.taps, rec.ticks + 30] }).ok, 'a run flying on after the ending accepted');
out.time = out.deadAt + ESCAPE.showS - 0.1;
out.input();
check(out.phase === 'dead' && out.escaped, 'a tap during the flight out skipped the win');
out.time = out.deadAt + ESCAPE.showS + 0.1;
out.input();
check(out.phase === 'run' && !out.escaped && out.stars === 0 && out.score === 0 && rec.ticks > 1000, 'a tap after getting out starts a fresh run');

// No ending in Endless, nor in a daily cave from before the date: the same taps fly on, silently.
for (const [mode, day] of [['endless', DAY], ['daily', '2099-01-04']] as const) {
  const g = fly(mode, day);
  check(g.px > 11000 && !g.escaped && g.stars === 0 && events.join() === 'over', `${mode} ${day} past 500 m: ${events.join()}`);
  const r = replay(g.lastRecord!);
  check(r.ok && r.score === g.lastRecord!.score, `${mode} ${day} run refused: ${r.reason}`);
  // What an older page would send on a day with the rule.
  check(!replay({ ...g.lastRecord!, mode: 'daily', day: DAY }).ok, `${mode} ${day}: a run that flew past the way out accepted`);
}

// A crash one physics step before the way out: put the way out just beyond where a crashing run ends.
ESCAPE.from = '2000-01-01';
const crash = fly('daily', DAY, 3, 3, 1200);
const crashRec = crash.lastRecord!;
check(!crash.escaped && crash.px < 10000, 'the crashing run got out');
ESCAPE.m = (crash.px + 0.5) / 20;
const short = fly('daily', DAY, 3, 3, 1200);
check(!short.escaped && short.lastRecord!.ticks === crashRec.ticks && short.lastRecord!.score === crashRec.score, 'crash one step short of the way out');
check(replay(crashRec).ok, 'crash one step short refused');
// ...and on the step that reaches it, the way out wins over the wall.
ESCAPE.m = crash.px / 20;
const just = fly('daily', DAY, 3, 3, 1200);
check(just.escaped && just.lastRecord!.ticks === crashRec.ticks && just.lastRecord!.score === crashRec.score + ESCAPE.bonus, 'reaching the way out into a wall');
check(!replay(crashRec).ok, 'a crash claimed on the step that gets out');
ESCAPE.m = M;

// The saved runs are untouched by the switch.
for (const g of (JSON.parse(fs.readFileSync(GOLD, 'utf8')) as { runs: RunRecord[] }).runs) {
  const r = replay(g);
  check(r.ok && r.score === g.score && r.ticks === g.ticks, `golden run seed ${g.seed} changed with the finish switched on`);
}
ESCAPE.from = OFF;
check(gatesFor(199, false) === 0 && gatesFor(200, false) === 1 && gatesFor(350, false) === 2 && gatesFor(499, false) === 2 && gatesFor(500, true) === 3, 'gate distances');
const D = '2026-12-25';
check([[499, false, 4000], [500, true, 2500], [500, true, 3199], [500, true, 3200], [500, true, 3399], [500, true, 3400], [500, true, 3799], [500, true, 3800]].map(([m, o, s]) => starsFor(D, m as number, o as boolean, s as number)).join() === '0,0,0,1,1,2,2,3', 'stars by score');
check(starsFor('2026-12-24', 350, false, 900) === 2 && starsFor('2026-12-24', 500, true, 3000) === 3, 'stars before 25 December');

// Way home: a crash one step before the way out is a crash, the step that reaches it is a win; no bonus, no record to send.
CAVES.splice(0, CAVES.length, { seed: 3, m: 5000, best: 9000 });
const home = () => play(3, 3, -1, 1200, (g) => g.setMode('home'));
const miss = home();
check(!miss.escaped && miss.phase === 'dead' && miss.finishM === 5000, 'way home: the crashing run got out');
CAVES[0].m = (miss.px + 0.5) / 20;
const near = home();
check(!near.escaped && near.tick === miss.tick && near.stars === 0 && !near.lastRunNewBest, 'way home: crash one step short');
CAVES[0].m = miss.px / 20;
const won = home();
check(won.escaped && won.tick === miss.tick && Math.floor(won.score) === Math.floor(miss.score) && won.stars === starsOut(true, Math.floor(won.score), homeTargets(CAVES[0]).slice(0, 3)) && won.lastRunNewBest, 'way home: reaching the way out wins, without a bonus');
check(miss.lastRecord === null && won.lastRecord === null, 'way home: nothing to send');
// A long cave has its checkpoints on the way; a very short one lights up 40 m before its end, not 80.
CAVES[0].m = 5000;
check(home().gates === homeMarks(5000).filter((x) => x <= miss.px / 20).length, 'way home: checkpoints of a long cave');
const far = Math.floor(miss.px / 20);
const lit = (ahead: number) => ((CAVES[0].m = far + ahead), home().daylight);
check(far + 60 >= 200 || (lit(30) && !lit(60)), 'way home: daylight of a short cave');

console.log(`replay: 60 runs, longest ${(longest.ticks / 120).toFixed(0)} s of play replayed in ${longest.ms.toFixed(1)} ms, ${fails} failures`);
process.exit(fails ? 1 : 0);
