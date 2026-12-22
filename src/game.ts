import { BUILD_ID, CFG } from './config';
import { Cave, Seg, distPS } from './cave';
import { Rng } from './rng';
import { Mode, SESSION, loadBest, loadMode, loadRuns, saveBest, saveMode, saveRun, setLastRestartDelay, todayUTC } from './stats';

export const REPLAY_VERSION = 1;
export interface RunRecord {
  v: number;
  build: string;
  mode: Mode;
  day: string | null;
  seed: number;
  taps: number[]; // physics step at which each ping happened (0 = the tap that started the run)
  unpauses: number[];
  ticks: number; // physics steps survived
  score: number;
  silence: number;
}

/** Same seed for everyone on a UTC date (FNV-1a of the date string). */
export function dailySeed(day: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < day.length; i++) h = Math.imul(h ^ day.charCodeAt(i), 0x01000193);
  return h >>> 0;
}

export interface Ring {
  id: number;
  cx: number;
  cy: number;
  t0: number;
  r: number;
  done: boolean;
}

export type Phase = 'ready' | 'run' | 'dead';

/**
 * Fastest scroll speed at which a hazard can still be revealed CFG.reactionS before contact.
 * World-anchored ring: reaction = d/v - d/vs  (d = ping radius, the best case for the player).
 * Player-anchored ring: reaction = d/v - d/(vs+v).
 */
export function fairSpeedCap(): number {
  const R = CFG.pingRadius;
  const vs = CFG.ringSpeed;
  const k = CFG.reactionS;
  if (CFG.worldAnchored) return 1 / (k / R + 1 / vs);
  return (-k * vs + Math.sqrt(k * k * vs * vs + 4 * k * R * vs)) / (2 * k);
}

export class Game {
  phase: Phase = 'ready';
  firstRunOfSession = true;
  paused = false;
  time = 0;

  px = 0;
  py = CFG.worldH / 2;
  vy = 0;
  speed = CFG.speedStart;
  cave!: Cave;
  rings: Ring[] = [];
  private ringId = 0;

  score = 0;
  mult = 1;
  multChangedAt = -1;
  multUp = true;
  silentAcc = 0;
  sincePing = 0;
  longestSilence = 0;
  maxMult = 1;
  pings = 0;
  pingsFirst10s = 0;
  lastPingAt = -1;
  runStart = 0;

  deadAt = 0;
  hitSeg: Seg | null = null;
  mode: Mode = loadMode();
  day = todayUTC();
  best = loadBest(this.mode);
  newBestAt = -1;
  lastRunNewBest = false;
  private beatBest = false;
  inputType = 'unknown';
  private pruneT = 0;
  private runNo = loadRuns().length;

  onPing: (nearestAhead: number | null) => void = () => {};
  onDeath: (newBest: boolean) => void = () => {};
  onMultUp: (mult: number) => void = () => {};
  onNewBest: () => void = () => {};
  onDemoPing: () => void = () => {};
  private lastDemo = -9;

  // Replay record (server re-simulates it to verify leaderboard scores): seed + physics-step numbers of inputs.
  seed = 0;
  tick = 0;
  taps: number[] = [];
  unpauses: number[] = [];
  lastRecord: RunRecord | null = null;

  constructor(private fixedSeed: number | null = null) {
    this.reset();
  }

  private reset() {
    this.day = todayUTC();
    const seed = this.fixedSeed ?? (this.mode === 'daily' ? dailySeed(this.day) : (Math.random() * 2 ** 32) >>> 0);
    this.seed = seed;
    this.cave = new Cave(new Rng(seed));
    this.tick = 0;
    this.taps = [];
    this.unpauses = [];
    this.best = loadBest(this.mode);
    this.cave.ensure(2400);
    this.px = 0;
    this.py = CFG.worldH / 2;
    this.vy = 0;
    this.speed = CFG.speedStart;
    this.rings = [];
    this.score = 0;
    this.mult = 1;
    this.multChangedAt = -1;
    this.silentAcc = 0;
    this.sincePing = 0;
    this.longestSilence = 0;
    this.maxMult = 1;
    this.pings = 0;
    this.pingsFirst10s = 0;
    this.hitSeg = null;
    this.beatBest = false;
    this.newBestAt = -1;
  }

  /** Switch between endless and today's daily cave (only between runs). */
  setMode(m: Mode) {
    if (this.phase === 'run') return;
    this.mode = m;
    saveMode(m);
    this.reset();
    this.phase = 'ready';
  }

  canRestart() {
    return this.phase === 'dead' && this.time - this.deadAt >= CFG.deathLockS;
  }

  input() {
    if (this.paused) {
      this.paused = false;
      if (this.phase === 'run') this.unpauses.push(this.tick);
      if (this.vy > 0) this.vy = 0; // don't resume mid-plunge
      return;
    }
    if (this.phase === 'ready') {
      this.phase = 'run';
      this.runStart = this.time;
      this.ping();
    } else if (this.phase === 'run') {
      this.ping();
    } else if (this.canRestart()) {
      // Restart instantly; this tap does not also ping (design.md §3). The next tap starts the run.
      setLastRestartDelay((this.time - this.deadAt) * 1000);
      this.reset();
      this.firstRunOfSession = false;
      this.phase = 'ready';
    }
  }

  private ping() {
    this.taps.push(this.tick);
    this.vy = -CFG.impulse;
    this.rings.push({ id: ++this.ringId, cx: this.px, cy: this.py, t0: this.time, r: 0, done: false });
    if (this.rings.length > 4) this.rings.shift();
    this.pings++;
    if (this.time - this.runStart < 10) this.pingsFirst10s++;
    this.lastPingAt = this.time;
    if (this.mult > 1) {
      this.mult--;
      this.multChangedAt = this.time;
      this.multUp = false;
    }
    this.silentAcc = 0;
    this.sincePing = 0;
    this.onPing(this.cave.nearestAhead(this.px, this.py, CFG.pingRadius));
  }

  update(dt: number) {
    if (this.paused) return;
    this.time += dt;
    this.updateRings();

    if (this.phase === 'ready') {
      this.py += (CFG.worldH / 2 - this.py) * Math.min(1, dt * 4);
      // Title screen: real demo pings show what the tap does (visual-review V5). No lift, no score.
      if (this.firstRunOfSession && this.time - this.lastDemo >= 1.6) {
        this.lastDemo = this.time;
        this.rings.push({ id: ++this.ringId, cx: this.px, cy: this.py, t0: this.time, r: 0, done: false });
        this.onDemoPing();
      }
      return;
    }
    if (this.phase === 'dead') return;
    this.tick++;

    const ramp = Math.min(1, this.px / CFG.speedRampDist);
    this.speed = Math.min(fairSpeedCap(), CFG.speedStart + (CFG.speedMax - CFG.speedStart) * ramp);
    this.px += this.speed * dt;
    this.vy = Math.min(this.vy + CFG.gravity * dt, CFG.maxFall);
    this.py += this.vy * dt;

    this.score += this.speed * dt * CFG.pointsPerUnit * this.mult;
    if (!this.beatBest && this.best.score > 0 && this.score > this.best.score) {
      this.beatBest = true;
      this.newBestAt = this.time;
      this.onNewBest();
    }

    this.sincePing += dt;
    if (this.sincePing > this.longestSilence) this.longestSilence = this.sincePing;
    this.silentAcc += dt;
    if (this.silentAcc >= CFG.silenceStepS) {
      this.silentAcc -= CFG.silenceStepS;
      if (this.mult < CFG.maxMult) {
        this.mult++;
        this.maxMult = Math.max(this.maxMult, this.mult);
        this.multChangedAt = this.time;
        this.multUp = true;
        this.onMultUp(this.mult);
      }
    }

    this.cave.ensure(this.px + 2400);
    this.pruneT += dt;
    if (this.pruneT > 0.5) {
      this.pruneT = 0;
      this.cave.prune(this.px - 1400);
    }

    const r = CFG.hitR - CFG.wallInset;
    if (this.py < -40 || this.py > CFG.worldH + 40) return this.die(null);
    // Blame the nearest wall; on a tie prefer one the player had seen.
    let hit: Seg | null = null;
    let hitD = r;
    for (const s of this.cave.segs) {
      if (s.maxX < this.px - r || s.minX > this.px + r) continue;
      const d = distPS(this.px, this.py, s);
      if (d < hitD || (hit && d === hitD && s.revealedAt >= 0)) {
        hit = s;
        hitD = d;
      }
    }
    if (hit) this.die(hit);
  }

  private updateRings() {
    const R = CFG.pingRadius;
    for (const ring of this.rings) {
      ring.r = (this.time - ring.t0) * CFG.ringSpeed;
      if (ring.done) continue;
      if (!CFG.worldAnchored && this.phase === 'run') {
        ring.cx = this.px;
        ring.cy = this.py;
      }
      const rr = Math.min(ring.r, R);
      for (const s of this.cave.segs) {
        if (s.ring === ring.id || s.maxX < ring.cx - rr || s.minX > ring.cx + rr) continue;
        if (distPS(ring.cx, ring.cy, s) <= rr) {
          const lit = CFG.revealWholeObstacle && s.feat ? s.feat.parts : [s];
          for (const p of lit) {
            p.revealedAt = this.time;
            if (p.firstRevealedAt < 0) p.firstRevealedAt = this.time;
            p.ring = ring.id;
          }
        }
      }
      if (ring.r >= R) ring.done = true;
    }
    this.rings = this.rings.filter((r) => r.r < R + CFG.ringSpeed * 0.2);
  }

  private die(s: Seg | null) {
    this.phase = 'dead';
    this.deadAt = this.time;
    this.hitSeg = s;
    const score = Math.floor(this.score);
    const newBest = score > this.best.score;
    this.lastRecord = {
      v: REPLAY_VERSION,
      build: BUILD_ID,
      mode: this.mode,
      day: this.mode === 'daily' ? this.day : null,
      seed: this.seed,
      taps: this.taps.slice(),
      unpauses: this.unpauses.slice(),
      ticks: this.tick,
      score,
      silence: +this.longestSilence.toFixed(2),
    };
    this.lastRunNewBest = newBest;
    this.best = {
      score: Math.max(this.best.score, score),
      silence: Math.max(this.best.silence, this.longestSilence),
    };
    saveBest(this.best, this.mode);

    let fatal: 'never' | 'memory' | 'bright' = 'never';
    if (s && s.revealedAt >= 0) fatal = this.time - s.revealedAt <= CFG.fullBrightS + CFG.fadeS ? 'bright' : 'memory';
    const dur = this.time - this.runStart;
    saveRun({
      build: BUILD_ID,
      session: SESSION,
      run: ++this.runNo,
      start: new Date(Date.now() - dur * 1000).toISOString(),
      input: this.inputType,
      durS: +dur.toFixed(1),
      dist: Math.round(this.px),
      score,
      pings: this.pings,
      pps: +(this.pings / Math.max(dur, 0.1)).toFixed(2),
      pingsFirst10s: this.pingsFirst10s,
      longestSilenceS: +this.longestSilence.toFixed(2),
      maxMult: this.maxMult,
      deathCause: s ? s.kind : 'out',
      fatalWall: fatal,
      revealToImpactMs: s && s.firstRevealedAt >= 0 ? Math.round((this.time - s.firstRevealedAt) * 1000) : null,
      restartDelayMs: null,
      mode: this.mode,
      day: this.mode === 'daily' ? this.day : null,
      cfg: { pingRadius: CFG.pingRadius, memory: CFG.memory, anchored: CFG.worldAnchored },
    });
    this.onDeath(newBest);
  }
}
