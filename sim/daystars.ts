// Is every day's cave about equally hard? The same simulated players fly 42 caves; share whose best of 5 tries passes each distance.
//   npx esbuild sim/daystars.ts --bundle --platform=node --outfile=sim/.daystars.cjs --log-level=warning && node sim/.daystars.cjs
import { spawn } from 'node:child_process';
import { Game } from '../src/game';
import { PROFILES, makePerson, playRun, setSeed } from './players';
const hash = (...n: number[]) => n.reduce((h, v) => Math.imul(h ^ (v + 0x9e3779b9), 0x01000193) >>> 0, 0x811c9dc5);
const g = new Game(1); g.input(); const x0 = g.px; for (let i = 0; i < 24; i++) g.update(1 / 120);
const MPS = (g.px - x0) / 0.2 / 20; // metres a second
const D = [150, 250, 350, 400, 500, 600, 800];
const PER = 5, TRIES = 5, WORKERS = 6, CAVES = 42;
if (process.argv[2]) {
  for (let c = Number(process.argv[2]) - 1; c < CAVES; c += WORKERS) {
    const best: number[] = [];
    for (let t = 0; t < PROFILES.length; t++) for (let i = 0; i < PER; i++) {
      setSeed(hash(t, i)); const who = makePerson(PROFILES[t]); let b = 0;
      for (let k = 0; k < TRIES; k++) { setSeed(hash(t, i, k, c, 5)); b = Math.max(b, playRun(who, k, { cave: hash(c, 99) }).dur * MPS); }
      best.push(b);
    }
    console.log(JSON.stringify([...D.map((d) => (100 * best.filter((b) => b >= d).length) / best.length), best.sort((a, b) => a - b)[Math.floor(best.length / 2)]]));
  }
} else {
  void Promise.all(Array.from({ length: WORKERS }, (_, w) => new Promise<string>((ok) => { const p = spawn(process.execPath, [process.argv[1], String(w + 1)]); let o = ''; p.stdout.on('data', (d) => (o += d)); p.on('close', () => ok(o)); }))).then((o) => {
    const days: number[][] = o.join('').trim().split('\n').map((l) => JSON.parse(l));
    console.log(`${days.length} caves, ${PROFILES.length * PER} simulated players, best of ${TRIES}, ${MPS.toFixed(1)} m/s`);
    [...D.map((d) => `reach ${d} m, %`), 'median best, m'].forEach((n, j) => { const v = days.map((r) => r[j]).sort((a, b) => a - b); const q = (p: number) => v[Math.floor((v.length - 1) * p)].toFixed(0).padStart(4); console.log(`${n.padEnd(16)} hardest ${q(0)}  hard ${q(0.1)}  middle ${q(0.5)}  easy ${q(0.9)}  easiest ${q(1)}`); });
  });
}
