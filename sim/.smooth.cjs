"use strict";

// src/config.ts
var CFG = {
  worldH: 600,
  minViewW: 520,
  // narrowest world width shown (landscape)
  minViewWPortrait: 400,
  // portrait shows a narrower slice so the cave fills more of a tall screen
  playerScreenFrac: 0.24,
  playerScreenFracPortrait: 0.18,
  hitR: 7,
  // player hitbox radius (design.md)
  wallInset: 2,
  // walls collide this far inside their drawn line
  gravity: 500,
  impulse: 250,
  // a ping sets vy = -impulse
  maxFall: 220,
  speedStart: 190,
  speedMax: 270,
  // also capped by the fairness rule, see fairSpeedCap()
  speedRampDist: 7e3,
  ringSpeed: 900,
  pingRadius: 400,
  worldAnchored: true,
  // false = ring follows the player
  fullBrightS: 0.4,
  fadeS: 1.5,
  memory: 0.16,
  // wall memory brightness (visual-review V3)
  spikeMemory: 0.22,
  // hazards are remembered brighter (visual-review V2; A/B in playtest)
  ambientR: 40,
  reactionS: 0.7,
  enforceFairness: true,
  escapeS: 0.45,
  // escape rule: the player starts reacting this long before reaching a rock (src/fairness.ts)
  escapeMinShare: 0.8,
  // ...and must still get past from this share of the states that could pass without the rock
  bendMax: 0.65,
  // turn rule: no rock where a wall slope changes by more than this within 3 columns (max slope is 0.4)
  turnClearFrac: 0.35,
  // turn rule window: this × pingRadius before a rock's start, and after its end
  silenceStepS: 0.7,
  maxMult: 5,
  deathLockS: 0.4,
  // input ignored after death, so the player sees what hit them; then one tap retries
  pointsPerUnit: 0.05,
  maxSlope: 0.4,
  safeStartX: 1600,
  // flat, spike-free opening (~8 s)
  // Cave difficulty: each pair goes from easy (start) to hard over difficultyDist after the safe opening.
  difficultyDist: 9e3,
  gapEasy: 340,
  gapHard: 240,
  clearEasy: 205,
  // narrowest opening left at a spike tip
  clearHard: 170,
  spikeChanceEasy: 0.2,
  spikeChanceHard: 0.6,
  spikeSpacingEasy: 460,
  spikeSpacingHard: 320,
  revealWholeObstacle: true,
  // lighting any part of an obstacle lights all of it
  spikeShape: 1,
  // 0 = sharp triangle, 1 = rounded rock
  rockCols: 4,
  // rounded rock width in 40-unit columns
  spikeMaxFrac: 1,
  // cap obstacle height to this fraction of the local gap
  spikeMaxEasy: 110,
  spikeMaxHard: 210
};
var clamp = (v, a, b) => v < a ? a : v > b ? b : v;
var lerp = (a, b, t) => a + (b - a) * t;

// src/fairness.ts
function fairSpeedCap() {
  const R = CFG.pingRadius;
  const vs = CFG.ringSpeed;
  const k = CFG.reactionS;
  if (CFG.worldAnchored) return 1 / (k / R + 1 / vs);
  return (-k * vs + Math.sqrt(k * k * vs * vs + 4 * k * R * vs)) / (2 * k);
}
var speedAt = (x) => Math.min(fairSpeedCap(), CFG.speedStart + (CFG.speedMax - CFG.speedStart) * Math.min(1, Math.max(0, x) / CFG.speedRampDist));
var STEP = 10;
var table = [0];
var tableKey = "";
function timeAt(x) {
  const key = `${CFG.speedStart}|${CFG.speedMax}|${CFG.speedRampDist}|${CFG.pingRadius}|${CFG.ringSpeed}|${CFG.reactionS}|${CFG.worldAnchored}`;
  if (key !== tableKey) {
    table = [0];
    tableKey = key;
  }
  const i = Math.max(0, Math.floor(x / STEP));
  while (table.length < i + 2) {
    const n2 = table.length - 1;
    table.push(table[n2] + STEP / speedAt(n2 * STEP + STEP / 2));
  }
  return table[i] + (table[i + 1] - table[i]) * (Math.max(0, x) - i * STEP) / STEP;
}
function gapAt(walls, x) {
  let top = -Infinity;
  let bot = Infinity;
  for (const s of walls) {
    if (s.kind === "spike" || s.minX > x || s.maxX < x) continue;
    const y = s.x2 === s.x1 ? s.y1 : s.y1 + (x - s.x1) / (s.x2 - s.x1) * (s.y2 - s.y1);
    if (s.kind === "ceiling") top = Math.max(top, y);
    else bot = Math.min(bot, y);
  }
  return [top, bot];
}
var TICK = 1 / 120;
var DECIDE = 4;
var VY_PHASES = [-CFG.impulse, -CFG.impulse / 2, 0, CFG.maxFall / 2, CFG.maxFall];
var HEIGHTS = 6;
var ALL = 2 ** (HEIGHTS * VY_PHASES.length) - 1;
function blockedBy(x, s, r) {
  let lo = Infinity;
  let hi = -Infinity;
  for (const [px, py] of [[s.x1, s.y1], [s.x2, s.y2]]) {
    const dx = x - px;
    if (Math.abs(dx) < r) {
      const h = Math.sqrt(r * r - dx * dx);
      lo = Math.min(lo, py - h);
      hi = Math.max(hi, py + h);
    }
  }
  const L = Math.hypot(s.x2 - s.x1, s.y2 - s.y1);
  const ux = (s.x2 - s.x1) / L;
  const uy = (s.y2 - s.y1) / L;
  if (L > 0 && Math.abs(ux) > 1e-9) {
    const ax = x - s.x1;
    let a = s.y1 + (ax * uy - r) / ux;
    let b = s.y1 + (ax * uy + r) / ux;
    if (a > b) [a, b] = [b, a];
    if (Math.abs(uy) > 1e-9) {
      let c = s.y1 + (0 - ax * ux) / uy;
      let d = s.y1 + (L - ax * ux) / uy;
      if (c > d) [c, d] = [d, c];
      a = Math.max(a, c);
      b = Math.min(b, d);
    } else if (ax * ux < 0 || ax * ux > L) a = b;
    if (a < b) {
      lo = Math.min(lo, a);
      hi = Math.max(hi, b);
    }
  }
  return lo < hi ? [lo, hi] : null;
}
function freeAt(x, list, r) {
  const bl = [];
  for (const s of list) {
    if (s.maxX < x - r || s.minX > x + r) continue;
    const b = blockedBy(x, s, r);
    if (b) bl.push(b);
  }
  bl.sort((p, q) => p[0] - q[0]);
  const out = [];
  let y = -40;
  for (const [a, b] of bl) {
    if (a > y) out.push([y, Math.min(a, CFG.worldH + 40)]);
    y = Math.max(y, b);
    if (y >= CFG.worldH + 40) break;
  }
  if (y < CFG.worldH + 40) out.push([y, CFG.worldH + 40]);
  return out;
}
function escapeMask(parts, segs, withRock) {
  const r = CFG.hitR - CFG.wallInset;
  let minX = Infinity;
  let maxX = -Infinity;
  for (const p of parts) {
    minX = Math.min(minX, p.minX);
    maxX = Math.max(maxX, p.maxX);
  }
  const contactX = minX - r;
  const tStart = timeAt(contactX) - CFG.escapeS;
  let x0 = contactX;
  while (x0 > 0 && timeAt(x0) > tStart) x0 -= 2;
  const endX = maxX + r;
  const near = segs.filter((s) => s.maxX >= x0 - r && s.minX <= endX + r && !parts.includes(s));
  if (withRock) near.push(...parts);
  const [top, bot] = gapAt(near.filter((s) => s.kind !== "spike"), x0);
  if (!(bot - top > 2 * r + 2)) return 0;
  const Y0 = -40;
  const NB = CFG.worldH + 81;
  const alive = (y, free) => free.some(([a, b]) => y > a && y < b);
  const groups = [];
  const free0 = freeAt(x0, near, r);
  for (let v = 0; v < VY_PHASES.length; v++) {
    const g = { vy: VY_PHASES[v], off: 0, b: new Int32Array(NB), lo: NB, hi: -1 };
    for (let h = 0; h < HEIGHTS; h++) {
      const y = top + r + 1 + (bot - top - 2 * r - 2) * (h + 0.5) / HEIGHTS;
      if (!alive(y, free0)) continue;
      const k = Math.round(y - Y0);
      g.b[k] |= 1 << h * VY_PHASES.length + v;
      g.lo = Math.min(g.lo, k);
      g.hi = Math.max(g.hi, k);
    }
    if (g.hi >= 0) groups.push(g);
  }
  let x = x0;
  let tick = 0;
  let live = groups.slice();
  while (x < endX && live.length) {
    if (tick % DECIDE === 0) {
      const t = { vy: -CFG.impulse, off: 0, b: new Int32Array(NB), lo: NB, hi: -1 };
      for (const g of live)
        for (let k = g.lo; k <= g.hi; k++) {
          if (!g.b[k]) continue;
          const j = Math.round(k + g.off);
          if (j < 0 || j >= NB) continue;
          t.b[j] |= g.b[k];
          if (j < t.lo) t.lo = j;
          if (j > t.hi) t.hi = j;
        }
      if (t.hi >= 0) live.push(t);
    }
    x += speedAt(x) * TICK;
    const free = freeAt(x, near, r);
    const next = [];
    for (const g of live) {
      g.vy = Math.min(g.vy + CFG.gravity * TICK, CFG.maxFall);
      g.off += g.vy * TICK;
      const base = Y0 + g.off;
      let from = g.lo;
      for (const [a, b] of free) {
        const kA = Math.min(g.hi + 1, Math.max(from, Math.floor(a - base) + 1));
        for (let k = from; k < kA; k++) g.b[k] = 0;
        from = Math.max(from, Math.ceil(b - base));
        if (from > g.hi) break;
      }
      for (let k = from; k <= g.hi; k++) g.b[k] = 0;
      while (g.lo <= g.hi && !g.b[g.lo]) g.lo++;
      while (g.hi >= g.lo && !g.b[g.hi]) g.hi--;
      if (g.lo <= g.hi) next.push(g);
    }
    live = next;
    tick++;
  }
  let mask = 0;
  for (const g of live) for (let k = g.lo; k <= g.hi; k++) mask |= g.b[k];
  return mask;
}
var bits = (m) => {
  let n2 = 0;
  for (; m; m &= m - 1) n2++;
  return n2;
};
function escapeShare(parts, segs) {
  const withRock = escapeMask(parts, segs, true);
  if (withRock === ALL) return 1;
  const without = escapeMask(parts, segs, false);
  if (!without) return 1;
  return bits(withRock & without) / bits(without);
}
function isFair(parts, segs) {
  return bestWarning(parts, segs) >= CFG.reactionS && escapeShare(parts, segs) >= CFG.escapeMinShare;
}
function bestWarning(parts, segs) {
  const r = CFG.hitR - CFG.wallInset;
  let minX = Infinity;
  for (const p of parts) minX = Math.min(minX, p.minX);
  const contactX = minX - r;
  const tContact = timeAt(contactX);
  const lo = Math.max(0, minX - CFG.pingRadius - 20);
  const walls = segs.filter((s) => s.kind !== "spike" && s.maxX >= lo && s.minX <= contactX);
  let best = -Infinity;
  for (let xe = lo; xe <= contactX; xe += 8) {
    const [top, bot] = gapAt(walls, xe);
    if (!(bot - top > 2 * r)) continue;
    for (let k = 0; k <= 8; k++) {
      const ye = top + r + (bot - top - 2 * r) * k / 8;
      let d = Infinity;
      for (const p of parts) d = Math.min(d, distPS(xe, ye, p));
      if (d > CFG.pingRadius) continue;
      best = Math.max(best, tContact - (timeAt(xe) + d / CFG.ringSpeed));
    }
  }
  return best;
}

// src/cave.ts
var DX = 40;
function mk(x1, y1, x2, y2, kind) {
  return { x1, y1, x2, y2, minX: Math.min(x1, x2), maxX: Math.max(x1, x2), kind, revealedAt: -1, firstRevealedAt: -1, ring: -1 };
}
function dcos(x) {
  const TAU = 2 * Math.PI;
  x = x - TAU * Math.floor(x / TAU + 0.5);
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
function distPS(px, py, s) {
  const dx = s.x2 - s.x1;
  const dy = s.y2 - s.y1;
  const l2 = dx * dx + dy * dy;
  const t = l2 > 0 ? clamp(((px - s.x1) * dx + (py - s.y1) * dy) / l2, 0, 1) : 0;
  const ex = s.x1 + t * dx - px;
  const ey = s.y1 + t * dy - py;
  return Math.sqrt(ex * ex + ey * ey);
}
var Cave = class {
  constructor(rng) {
    this.rng = rng;
    this.segs = [];
    this.xs = [];
    this.ceil = [];
    this.floor = [];
    this.genX = -800;
    this.c = CFG.worldH / 2;
    this.g = 380;
    this.cT = CFG.worldH / 2;
    this.gT = 380;
    this.hold = 0;
    this.lastSpikeX = 0;
    this.wTop = [];
    // ceiling and floor lines before jitter, per column (for the turn rule)
    this.wBot = [];
    this.noTurnUntil = -Infinity;
    // after a rock, the cave keeps its course for a while (turn rule)
    /** Rocks refused by the turn rule (part of `refused`). */
    this.refusedTurn = 0;
    /** Obstacles the fairness rule refused to place (should stay 0 with current tuning). */
    this.refused = 0;
  }
  ensure(toX) {
    while (this.genX <= toX) this.step();
  }
  prune(minX) {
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
  nearestAhead(px, py, maxD) {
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
  step() {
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
      if (x >= this.noTurnUntil) this.cT = target;
    }
    this.g += clamp(this.gT - this.g, -10, 10);
    const m = CFG.maxSlope * DX;
    this.c += clamp(this.cT - this.c, -m, m);
    this.c = clamp(this.c, this.g / 2 + 10, H - this.g / 2 - 10);
    const jit = x < CFG.safeStartX ? 2 : 6;
    const cy = this.c - this.g / 2 + this.rng.range(-jit, jit);
    const fy = this.c + this.g / 2 + this.rng.range(-jit, jit);
    const n2 = this.xs.length;
    if (n2 > 0) {
      this.segs.push(mk(this.xs[n2 - 1], this.ceil[n2 - 1], x, cy, "ceiling"));
      this.segs.push(mk(this.xs[n2 - 1], this.floor[n2 - 1], x, fy, "floor"));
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
  maxBend(a, b) {
    let worst2 = 0;
    for (const w of [this.wTop, this.wBot]) {
      const sl = [];
      for (let i = 1; i < this.xs.length; i++) {
        if (this.xs[i] < a || this.xs[i - 1] > b) continue;
        sl.push((w[i] - w[i - 1]) / (this.xs[i] - this.xs[i - 1]));
      }
      for (let i = 0; i < sl.length; i++) for (let k = 1; k <= 3 && i + k < sl.length; k++) worst2 = Math.max(worst2, Math.abs(sl[i + k] - sl[i]));
    }
    return worst2;
  }
  // An obstacle grows from the ceiling or floor across the last `cols` columns, peak in the middle.
  // spikeShape 0 = sharp triangle 80 wide (proto-2); 1 = rounded rock, rockCols*40 wide, smooth cosine profile.
  maybeSpike(t) {
    const rounded = CFG.spikeShape === 1;
    const cols = rounded ? Math.max(2, Math.round(CFG.rockCols / 2) * 2) : 2;
    const n2 = this.xs.length - 1;
    if (n2 < cols) return;
    const x = this.xs[n2];
    const x0 = this.xs[n2 - cols];
    if (x0 < CFG.safeStartX + 120) return;
    if (x0 - this.lastSpikeX < lerp(CFG.spikeSpacingEasy, CFG.spikeSpacingHard, t) - 2 * DX) return;
    if (this.rng.next() > lerp(CFG.spikeChanceEasy, CFG.spikeChanceHard, t)) return;
    const near = CFG.turnClearFrac * CFG.pingRadius;
    if (this.maxBend(x0 - near, x) > CFG.bendMax) {
      this.refused++;
      this.refusedTurn++;
      return;
    }
    const j = n2 - cols / 2;
    const gap = this.floor[j] - this.ceil[j];
    const minClear = lerp(CFG.clearEasy, CFG.clearHard, t);
    const hMax = Math.min(gap - minClear, lerp(CFG.spikeMaxEasy, CFG.spikeMaxHard, t), CFG.spikeMaxFrac * gap);
    if (hMax < 40) return;
    const h = this.rng.range(40, hMax);
    const top = this.rng.next() < 0.5;
    const base = top ? this.ceil : this.floor;
    const dir = top ? 1 : -1;
    const steps = rounded ? cols * 3 : 2;
    const feat = { h, gap, parts: [], top };
    let px = x0;
    let py = base[n2 - cols];
    for (let i = 1; i <= steps; i++) {
      const u = i / steps;
      const X = x0 + u * (x - x0);
      const k = Math.min(n2 - 1, n2 - cols + Math.floor((X - x0) / DX));
      const f = (X - this.xs[k]) / DX;
      const b = base[k] + (base[k + 1] - base[k]) * f;
      const prof = rounded ? 0.5 - 0.5 * dcos(2 * Math.PI * u) : 1 - Math.abs(2 * u - 1);
      const Y = b + dir * h * prof;
      const sg = mk(px, py, X, Y, "spike");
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
    this.noTurnUntil = x + near;
  }
};

// src/rng.ts
var Rng = class {
  constructor(seed) {
    this.a = seed | 0;
  }
  next() {
    this.a = this.a + 1831565813 | 0;
    let t = Math.imul(this.a ^ this.a >>> 15, 1 | this.a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  }
  range(a, b) {
    return a + (b - a) * this.next();
  }
  int(a, b) {
    return Math.floor(this.range(a, b + 1));
  }
};

// src/smooth.ts
var HANDLE_DEV = 1;
var slope = (s) => (s.y2 - s.y1) / (s.x2 - s.x1);
var start = /* @__PURE__ */ new WeakMap();
var end = /* @__PURE__ */ new WeakMap();
function join(a, b) {
  if (end.has(a)) return;
  const t = (slope(a) + slope(b)) / 2;
  end.set(a, t);
  start.set(b, t);
}
function linkSegs(segs) {
  let ceil = null;
  let floor = null;
  for (const s of segs) {
    if (s.kind === "ceiling") {
      if (ceil) join(ceil, s);
      ceil = s;
    } else if (s.kind === "floor") {
      if (floor) join(floor, s);
      floor = s;
    } else if (s.feat && s === s.feat.parts[0] && s.feat.parts.length > 2) {
      for (let i = 1; i < s.feat.parts.length; i++) join(s.feat.parts[i - 1], s.feat.parts[i]);
    }
  }
}
function controls(s) {
  const m = slope(s);
  const third = (s.x2 - s.x1) / 3;
  const len = (t) => Math.min(third, HANDLE_DEV * 2.25 / (Math.abs(t - m) || 1e-9));
  const t1 = start.get(s) ?? m;
  const t2 = end.get(s) ?? m;
  const a = len(t1);
  const b = len(t2);
  return [s.x1 + a, s.y1 + a * t1, s.x2 - b, s.y2 - b * t2];
}

// sim/smooth.ts
var worst = { ceiling: 0, floor: 0, spike: 0 };
var n = 0;
for (let seed = 1; seed <= 500; seed++) {
  const cave = new Cave(new Rng(seed));
  cave.ensure(2e4);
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
var max = Math.max(...Object.values(worst));
console.log(`smooth: ${n} segments, farthest from the collision line: ceiling ${worst.ceiling.toFixed(2)}, floor ${worst.floor.toFixed(2)}, rock ${worst.spike.toFixed(2)} (limit ${CFG.wallInset})`);
if (max >= CFG.wallInset) throw new Error("drawn line strays past the wall leeway");
