import { CFG, clamp, lerp } from './config';
import { isFair } from './fairness';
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
  feat?: { h: number; gap: number; parts: Seg[]; top: boolean }; // obstacle height, local gap, and all its segments
}

const DX = 40;

function mk(x1: number, y1: number, x2: number, y2: number, kind: SegKind): Seg {
  return { x1, y1, x2, y2, minX: Math.min(x1, x2), maxX: Math.max(x1, x2), kind, revealedAt: -1, firstRevealedAt: -1, ring: -1 };
}

/** cos() from + and * only, so every JS engine (browser, Cloudflare) builds bit-identical caves for replays. */
export function dcos(x: number): number {
  const TAU = 2 * Math.PI;
  x = x - TAU * Math.floor(x / TAU + 0.5); // to [-pi, pi]
  let sign = 1;
  if (x > Math.PI / 2) {
    x = Math.PI - x;
    sign = -1;
  } else if (x < -Math.PI / 2) {
    x = -Math.PI - x;
    sign = -1;
  }
  const x2 = x * x;
  let t = 1;
  let sum = 1;
  for (let k = 1; k <= 10; k++) {
    t *= -x2 / ((2 * k - 1) * (2 * k));
    sum += t;
  }
  return sign * sum;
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
  /** Where the first rock starts (known 2,400 units ahead; Infinity until then). The walls are soft before it. */
  firstRockX = Infinity;
  get firstRockEnd() {
    return this.firstRockX + CFG.rockCols * DX;
  }
  private wTop: number[] = []; // ceiling and floor lines before jitter, per column (for the turn rule)
  private wBot: number[] = [];
  private noTurnUntil = -Infinity; // after a rock, the cave keeps its course for a while (turn rule)
  /** Rocks refused by the turn rule (part of `refused`). */
  refusedTurn = 0;
  /** Obstacles the fairness rule refused to place (should stay 0 with current tuning). */
  refused = 0;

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
      this.wTop.splice(0, cut);
      this.wBot.splice(0, cut);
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
      const target = this.rng.range(half, H - half);
      // Turn rule (obstacle-review rule 5): just after a rock, the cave keeps its course instead of bending.
      if (x >= this.noTurnUntil) this.cT = target;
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
    this.wTop.push(this.c - this.g / 2);
    this.wBot.push(this.c + this.g / 2);
    this.maybeSpike(t);
    this.genX += DX;
  }

  /** Largest change of wall slope (per unit x) within 3 columns, over columns in [a, b]. */
  private maxBend(a: number, b: number): number {
    let worst = 0;
    for (const w of [this.wTop, this.wBot]) {
      const sl: number[] = [];
      for (let i = 1; i < this.xs.length; i++) {
        if (this.xs[i] < a || this.xs[i - 1] > b) continue;
        sl.push((w[i] - w[i - 1]) / (this.xs[i] - this.xs[i - 1]));
      }
      for (let i = 0; i < sl.length; i++) for (let k = 1; k <= 3 && i + k < sl.length; k++) worst = Math.max(worst, Math.abs(sl[i + k] - sl[i]));
    }
    return worst;
  }

  // An obstacle grows from the ceiling or floor across the last `cols` columns, peak in the middle.
  // spikeShape 0 = sharp triangle 80 wide (proto-2); 1 = rounded rock, rockCols*40 wide, smooth cosine profile.
  private maybeSpike(t: number) {
    const rounded = CFG.spikeShape === 1;
    const cols = rounded ? Math.max(2, Math.round(CFG.rockCols / 2) * 2) : 2;
    const n = this.xs.length - 1;
    if (n < cols) return;
    const x = this.xs[n];
    const x0 = this.xs[n - cols];
    if (x0 < CFG.safeStartX + 120) return;
    if (x0 - this.lastSpikeX < lerp(CFG.spikeSpacingEasy, CFG.spikeSpacingHard, t) - 2 * DX) return;
    if (this.rng.next() > lerp(CFG.spikeChanceEasy, CFG.spikeChanceHard, t)) return;
    // Turn rule: no rock where either wall bends sharply, from `near` before the rock to its end. (The stretch
    // after the rock is kept straight by noTurnUntil.) Measured on the real wall lines, not on targets.
    const near = CFG.turnClearFrac * CFG.pingRadius;
    if (this.maxBend(x0 - near, x) > CFG.bendMax) {
      this.refused++;
      this.refusedTurn++;
      return;
    }

    const j = n - cols / 2;
    const gap = this.floor[j] - this.ceil[j];
    const minClear = lerp(CFG.clearEasy, CFG.clearHard, t);
    const hMax = Math.min(gap - minClear, lerp(CFG.spikeMaxEasy, CFG.spikeMaxHard, t), CFG.spikeMaxFrac * gap);
    if (hMax < 40) return;
    const h = this.rng.range(40, hMax);
    const top = this.rng.next() < 0.5;
    const base = top ? this.ceil : this.floor;
    const dir = top ? 1 : -1;
    const steps = rounded ? cols * 3 : 2;
    const feat = { h, gap, parts: [] as Seg[], top };
    let px = x0;
    let py = base[n - cols];
    for (let i = 1; i <= steps; i++) {
      const u = i / steps;
      const X = x0 + u * (x - x0);
      const k = Math.min(n - 1, n - cols + Math.floor((X - x0) / DX));
      const f = (X - this.xs[k]) / DX;
      const b = base[k] + (base[k + 1] - base[k]) * f;
      const prof = rounded ? 0.5 - 0.5 * dcos(2 * Math.PI * u) : 1 - Math.abs(2 * u - 1);
      const Y = b + dir * h * prof;
      const sg = mk(px, py, X, Y, 'spike');
      sg.feat = feat;
      feat.parts.push(sg);
      px = X;
      py = Y;
    }
    if (CFG.enforceFairness && !isFair(feat.parts, this.segs)) {
      this.refused++;
      return;
    }
    for (const p of feat.parts) this.segs.push(p);
    this.lastSpikeX = x;
    if (this.firstRockX === Infinity) this.firstRockX = x0;
    this.noTurnUntil = x + near;
  }
}
