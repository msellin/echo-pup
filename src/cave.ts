import { CFG, clamp, lerp } from './config';
import { Rng } from './rng';

export type SegKind = 'ceiling' | 'floor' | 'spike';

// Everything solid is a line segment: ceiling/floor polylines and spike edges.
export interface Seg {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  minX: number;
  maxX: number;
  kind: SegKind;
  revealedAt: number; // sim time the last ring front touched it, -1 = never
  firstRevealedAt: number;
  ring: number; // id of the last ring that touched it
}

const DX = 40;

function mk(x1: number, y1: number, x2: number, y2: number, kind: SegKind): Seg {
  return { x1, y1, x2, y2, minX: Math.min(x1, x2), maxX: Math.max(x1, x2), kind, revealedAt: -1, firstRevealedAt: -1, ring: -1 };
}

export function distPS(px: number, py: number, s: Seg): number {
  const dx = s.x2 - s.x1;
  const dy = s.y2 - s.y1;
  const l2 = dx * dx + dy * dy;
  const t = l2 > 0 ? clamp(((px - s.x1) * dx + (py - s.y1) * dy) / l2, 0, 1) : 0;
  const ex = s.x1 + t * dx - px;
  const ey = s.y1 + t * dy - py;
  return Math.sqrt(ex * ex + ey * ey);
}

export class Cave {
  segs: Seg[] = [];
  private xs: number[] = [];
  private ceil: number[] = [];
  private floor: number[] = [];
  private genX = -800;
  private c = CFG.worldH / 2;
  private g = 380;
  private cT = CFG.worldH / 2;
  private gT = 380;
  private hold = 0;
  private lastSpikeX = 0;

  constructor(private rng: Rng) {}

  ensure(toX: number) {
    while (this.genX <= toX) this.step();
  }

  prune(minX: number) {
    this.segs = this.segs.filter((s) => s.maxX >= minX);
    let cut = 0;
    while (cut < this.xs.length - 3 && this.xs[cut + 1] < minX) cut++;
    if (cut > 0) {
      this.xs.splice(0, cut);
      this.ceil.splice(0, cut);
      this.floor.splice(0, cut);
    }
  }

  /** Nearest wall in a ±30° forward cone, for the echo sound. */
  nearestAhead(px: number, py: number, maxD: number): number | null {
    let best = Infinity;
    for (const s of this.segs) {
      if (s.maxX < px || s.minX > px + maxD) continue;
      const mx = (s.x1 + s.x2) / 2 - px;
      const my = (s.y1 + s.y2) / 2 - py;
      if (mx <= 0 || Math.abs(my) > mx * 0.577) continue;
      const d = distPS(px, py, s);
      if (d < best) best = d;
    }
    return best <= maxD ? best : null;
  }

  private step() {
    const H = CFG.worldH;
    const x = this.genX;
    const t = clamp((x - CFG.safeStartX) / CFG.difficultyDist, 0, 1);

    if (x < CFG.safeStartX) {
      this.cT = H / 2;
      this.gT = 380;
    } else if (--this.hold <= 0) {
      this.hold = this.rng.int(4, 12);
      this.gT = lerp(CFG.gapEasy, CFG.gapHard, t) + this.rng.range(-25, 25);
      const half = this.gT / 2 + 20;
      this.cT = this.rng.range(half, H - half);
    }
    this.g += clamp(this.gT - this.g, -10, 10);
    const m = CFG.maxSlope * DX;
    this.c += clamp(this.cT - this.c, -m, m);
    this.c = clamp(this.c, this.g / 2 + 10, H - this.g / 2 - 10);

    const jit = x < CFG.safeStartX ? 2 : 6;
    const cy = this.c - this.g / 2 + this.rng.range(-jit, jit);
    const fy = this.c + this.g / 2 + this.rng.range(-jit, jit);

    const n = this.xs.length;
    if (n > 0) {
      this.segs.push(mk(this.xs[n - 1], this.ceil[n - 1], x, cy, 'ceiling'));
      this.segs.push(mk(this.xs[n - 1], this.floor[n - 1], x, fy, 'floor'));
    }
    this.xs.push(x);
    this.ceil.push(cy);
    this.floor.push(fy);
    this.maybeSpike(t);
    this.genX += DX;
  }

  // A spike spans the last three columns, tip on the middle one.
  private maybeSpike(t: number) {
    const n = this.xs.length - 1;
    if (n < 2) return;
    const x = this.xs[n];
    if (x < CFG.safeStartX + 200) return;
    if (x - this.lastSpikeX < lerp(CFG.spikeSpacingEasy, CFG.spikeSpacingHard, t)) return;
    if (this.rng.next() > lerp(CFG.spikeChanceEasy, CFG.spikeChanceHard, t)) return;

    const j = n - 1;
    const minClear = lerp(CFG.clearEasy, CFG.clearHard, t);
    const avail = this.floor[j] - this.ceil[j] - minClear;
    if (avail < 40) return;
    const h = this.rng.range(40, Math.min(avail, lerp(CFG.spikeMaxEasy, CFG.spikeMaxHard, t)));
    const tipX = this.xs[j] + this.rng.range(-10, 10);

    if (this.rng.next() < 0.5) {
      const ty = this.ceil[j] + h;
      this.segs.push(mk(this.xs[n - 2], this.ceil[n - 2], tipX, ty, 'spike'));
      this.segs.push(mk(tipX, ty, x, this.ceil[n], 'spike'));
    } else {
      const ty = this.floor[j] - h;
      this.segs.push(mk(this.xs[n - 2], this.floor[n - 2], tipX, ty, 'spike'));
      this.segs.push(mk(tipX, ty, x, this.floor[n], 'spike'));
    }
    this.lastSpikeX = x;
  }
}
