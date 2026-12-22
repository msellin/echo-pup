// Simulation only: each cave is generated once per process and replayed from a copy, because generation (the fairness
// search) costs far more than flying it. Import before the first Game is made. test/pool.test.ts checks it changes nothing.
import { Cave, Seg } from '../src/cave';
import { Rng } from '../src/rng';

const STEP = 40; // one generator column
const END = 16000; // the 500 m finish (10,000) plus the game's 2,400 lookahead and margin
interface Template {
  segs: Seg[];
  at: number[]; // at[i] = how many segments exist after ensure(-800 + i * STEP)
  firstRockX: number;
}
const real = Cave.prototype.ensure;
const cache = new Map<number, Template>();
type Copy = Cave & { tpl?: Template; used: number; feats: Map<object, NonNullable<Seg['feat']>> };

function build(seed: number): Template {
  const c = new Cave(new Rng(seed));
  const at: number[] = [];
  for (let x = -800; x <= END; x += STEP) {
    real.call(c, x);
    at.push(c.segs.length);
  }
  return { segs: c.segs, at, firstRockX: c.firstRockX };
}

let on = true;
export const cacheCaves = (v: boolean) => {
  on = v;
};

Cave.prototype.ensure = function (this: Copy, toX: number) {
  if (!this.tpl) {
    if (!on) return real.call(this, toX);
    const seed = (this as unknown as { rng: { a: number } }).rng.a; // untouched: still the seed
    let t = cache.get(seed);
    if (!t) {
      if (cache.size >= 64) cache.delete(cache.keys().next().value!);
      cache.set(seed, (t = build(seed)));
    }
    this.tpl = t;
    this.used = 0;
    this.feats = new Map();
  }
  const t = this.tpl;
  const i = Math.ceil((toX + 800) / STEP);
  if (i >= t.at.length) throw new Error('cave cache too short');
  while (this.used < t.at[i]) {
    const seg = { ...t.segs[this.used++] };
    // A rock lights up as a whole (feat.parts), so the copy needs its own list of its own parts.
    if (seg.feat) {
      let f = this.feats.get(seg.feat);
      if (!f) this.feats.set(seg.feat, (f = { ...seg.feat, parts: [] }));
      f.parts.push(seg);
      seg.feat = f;
    }
    this.segs.push(seg);
  }
  // A real cave knows the first rock only once it has generated it.
  if (t.firstRockX <= toX) this.firstRockX = t.firstRockX;
};
