// Fairness check over many generated caves, using the same rule the generator enforces (src/fairness.ts).
// For every obstacle: the best possible ping from any reachable position (any x before it, any y in the open gap)
// must reveal it >= CFG.reactionS before the player could first touch it.
//
//   npm run fairness                         -> 10,000 caves to x=20,000 (about 4 minutes of play each)
//   npm run fairness -- enforceFairness=false -> what the raw generator would produce without the guard
//   npm run fairness -- seeds=2000 key=value
import { CFG } from '../src/config';
import { Cave, Seg } from '../src/cave';
import { Rng } from '../src/rng';
import { bestWarning, isFair } from '../src/fairness';

let SEEDS = 10000;
let LENGTH = 20000;
for (const arg of process.argv.slice(2)) {
  const [k, v] = arg.split('=');
  if (k === 'seeds') SEEDS = Number(v);
  else if (k === 'length') LENGTH = Number(v);
  else if (k in CFG) (CFG as Record<string, unknown>)[k] = v === 'true' ? true : v === 'false' ? false : Number(v);
}

let obstacles = 0;
let violations = 0;
let refused = 0;
let kickFails = 0;
let worst = Infinity;
let worstSeed = -1;
const warnings: number[] = [];
const t0 = Date.now();

for (let seed = 1; seed <= SEEDS; seed++) {
  const cave = new Cave(new Rng(seed));
  cave.ensure(LENGTH);
  refused += cave.refused;
  const feats = new Set<NonNullable<Seg['feat']>>();
  for (const s of cave.segs) if (s.feat && s.minX < LENGTH - CFG.pingRadius) feats.add(s.feat);
  for (const f of feats) {
    obstacles++;
    const best = bestWarning(f.parts, cave.segs);
    warnings.push(best);
    if (best < CFG.reactionS) violations++;
    else if (!isFair(f.parts, cave.segs, f.top)) kickFails++;
    if (best < worst) {
      worst = best;
      worstSeed = seed;
    }
  }
}

warnings.sort((a, b) => a - b);
const q = (p: number) => warnings[Math.floor(p * (warnings.length - 1))];
console.log(`caves ${SEEDS} x ${LENGTH} units, obstacles ${obstacles}, generator refused ${refused}, rule: best possible warning >= ${CFG.reactionS}s (enforced: ${CFG.enforceFairness})`);
console.log(`violations ${violations} (+${kickFails} where the ping's kick makes the rock unavoidable) | worst ${worst.toFixed(3)}s (seed ${worstSeed}) | p1 ${q(0.01).toFixed(2)}s | median ${q(0.5).toFixed(2)}s | ${((Date.now() - t0) / 1000).toFixed(0)}s`);
process.exit(violations + kickFails > 0 ? 1 : 0);
