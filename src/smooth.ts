// Smooth cave lines, drawing only. The bat collides with the straight segments (src/cave.ts); the renderer draws a curve
// through the same vertices. Corners share one tangent, and the curve's handles are capped so it never strays more than
// about 1.7 units from the collision line: less than CFG.wallInset (2), the leeway a wall already gives
// (checked over 500 caves by sim/smooth.ts).
import type { Seg } from './cave';

const HANDLE_DEV = 1; // most one handle may pull the curve off its segment, world units
const slope = (s: Seg) => (s.y2 - s.y1) / (s.x2 - s.x1);
const start = new WeakMap<Seg, number>(); // tangent at x1, once the neighbour before is known
const end = new WeakMap<Seg, number>(); // tangent at x2, once the neighbour after is known

function join(a: Seg, b: Seg) {
  if (end.has(a)) return;
  const t = (slope(a) + slope(b)) / 2;
  end.set(a, t);
  start.set(b, t);
}

/** Call once per frame before drawing: links each new segment to its neighbour of the same wall or rock. */
export function linkSegs(segs: Seg[]) {
  let ceil: Seg | null = null;
  let floor: Seg | null = null;
  for (const s of segs) {
    if (s.kind === 'ceiling') {
      if (ceil) join(ceil, s);
      ceil = s;
    } else if (s.kind === 'floor') {
      if (floor) join(floor, s);
      floor = s;
    } else if (s.feat && s === s.feat.parts[0] && s.feat.parts.length > 2) {
      for (let i = 1; i < s.feat.parts.length; i++) join(s.feat.parts[i - 1], s.feat.parts[i]);
    }
  }
}

/** Bezier control points [x, y, x, y] of the drawn curve from (x1, y1) to (x2, y2). */
export function controls(s: Seg): [number, number, number, number] {
  const m = slope(s);
  const third = (s.x2 - s.x1) / 3;
  const len = (t: number) => Math.min(third, (HANDLE_DEV * 2.25) / (Math.abs(t - m) || 1e-9)); // 4/9 · len · |t − m| ≤ HANDLE_DEV
  const t1 = start.get(s) ?? m;
  const t2 = end.get(s) ?? m;
  const a = len(t1);
  const b = len(t2);
  return [s.x1 + a, s.y1 + a * t1, s.x2 - b, s.y2 - b * t2];
}

/** Continue the current path along the drawn curve, from (x1, y1) to (x2, y2). */
export function curveTo(ctx: CanvasRenderingContext2D, s: Seg) {
  const c = controls(s);
  ctx.bezierCurveTo(c[0], c[1], c[2], c[3], s.x2, s.y2);
}
/** The same curve backwards, from (x2, y2) to (x1, y1). */
export function curveBack(ctx: CanvasRenderingContext2D, s: Seg) {
  const c = controls(s);
  ctx.bezierCurveTo(c[2], c[3], c[0], c[1], s.x1, s.y1);
}
