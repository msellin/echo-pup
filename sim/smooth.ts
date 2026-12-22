// How far do the drawn curves (src/smooth.ts) stray from the collision line? Must stay under CFG.wallInset.
import { CFG } from '../src/config';
import { Cave, distPS } from '../src/cave';
import { Rng } from '../src/rng';
import { controls, linkSegs } from '../src/smooth';
const worst = { ceiling: 0, floor: 0, spike: 0 };
let n = 0;
for (let seed = 1; seed <= 500; seed++) {
  const cave = new Cave(new Rng(seed));
  cave.ensure(20000);
  linkSegs(cave.segs);
  for (const s of cave.segs) {
    const c = controls(s);
    n++;
    for (let i = 1; i < 12; i++) {
      const u = i / 12;
      const v = 1 - u;
      const x = v * v * v * s.x1 + 3 * v * v * u * c[0] + 3 * v * u * u * c[2] + u * u * u * s.x2;
      const y = v * v * v * s.y1 + 3 * v * v * u * c[1] + 3 * v * u * u * c[3] + u * u * u * s.y2;
      worst[s.kind] = Math.max(worst[s.kind], distPS(x, y, s));
    }
  }
}
const max = Math.max(...Object.values(worst));
console.log(`smooth: ${n} segments, farthest from the collision line: ceiling ${worst.ceiling.toFixed(2)}, floor ${worst.floor.toFixed(2)}, rock ${worst.spike.toFixed(2)} (limit ${CFG.wallInset})`);
if (max >= CFG.wallInset) throw new Error('drawn line strays past the wall leeway');
