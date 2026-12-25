import { BUILD_ID, CFG, ESCAPE } from './config';
import { GATE_M, daylightM, escapeRule, gatesFor, starsFor, starsOut } from './escape';
import { caveLog, homeMarks, homeTargets } from './wayhome';
import { CAVES } from './wayhome-caves';
import { fairSpeedCap, speedAt } from './fairness';
import { Cave, Seg, distPS } from './cave';
import { Rng } from './rng';
import { ARROW, TAGLINE } from './variant';
import { Mode, RunLog, SESSION, loadBest, loadMode, loadRuns, saveBest, saveMode, saveRun, setLastRestartDelay, todayUTC } from './stats';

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
  auto?: boolean; // taps that came from a script, not from a finger, mouse or keyboard (src/main.ts)
  ticket?: string | null; // server seed ticket; null = offline/unranked run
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

export { fairSpeedCap };

export class Game {
  phase: Phase = 'ready';
  firstRunOfSession = true;
  paused = false;
  time = 0;

  px = 0;
  prevPx = 0;
  prevPy = CFG.worldH / 2;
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
  /** The run ended as a win (src/escape.ts). The phase is 'dead' all the same: the run is over, a tap starts a new one. */
  escaped = false;
  /** Gates passed in this run (checkpoints, then the way out) and, once it is over, its stars. Both 0 in a cave without the rule. */
  gates = 0;
  stars = 0;
  /** The bat is close enough to the way out for daylight to show. */
  daylight = false;
  hitSeg: Seg | null = null;
  // Soft walls (before the first rock): touches this run, and the last one, for drawing.
  bumps = 0;
  bumpAt = -9;
  bumpY = 0;
  bumpUp = false;
  /** Touched a soft wall and has not tapped since: no points. */
  stunned = false;
  mode: Mode = loadMode();
  day = todayUTC();
  /** Way home: the cave on screen (from 1), and the one the next reset takes (0: the same). */
  caveNo = 1;
  queued = 0;
  best = loadBest(this.mode);
  newBestAt = -1;
  lastRunNewBest = false;
  private beatBest = false;
  inputType = 'unknown';
  private pruneT = 0;
  private runNo = loadRuns().length;

  /** Set by main: 'open' = running from the home screen, 'added' = installed on this device but opened in the browser. */
  home?: 'open' | 'added';
  onPing: (nearestAhead: number | null) => void = () => {};
  onDeath: (newBest: boolean) => void = () => {};
  onMultUp: (mult: number) => void = () => {};
  onMultDown: () => void = () => {};
  onBump: () => void = () => {};
  onNewBest: () => void = () => {};
  onDemoPing: () => void = () => {};
  // The finishable cave only. A getting-out run calls onGate(3), then onEscaped, then onDeath (the run is over).
  onGate: (gate: number) => void = () => {};
  onDaylight: () => void = () => {};
  onEscaped: () => void = () => {};
  onRestart: () => void = () => {};
  private lastDemo = -9;

  // Replay record (server re-simulates it to verify leaderboard scores): seed + physics-step numbers of inputs.
  seed = 0;
  tick = 0;
  taps: number[] = [];
  unpauses: number[] = [];
  lastRecord: RunRecord | null = null;
  /** Way home: the last flight that got out, for src/way.ts. Never on the leaderboards, so not in lastRecord. */
  homeRecord: RunRecord | null = null;
  /** Leaderboard seed tickets: given the mode, returns a server-issued seed (or null = play offline, unranked). */
  ticketFor: ((mode: Mode) => { seed: number; ticket: string; day: string | null; at: number } | null) | null = null;
  private ticketAt = 0;
  /** Oldest ticket a run may start with (the server accepts 24 h; the run itself needs time too). */
  static TICKET_START_MAX_MS = 20 * 3600 * 1000;
  ticket: string | null = null;
  /** Set when ?debug sliders changed the tuning: such runs can't be ranked. */
  tuned = false;
  private multTime = 0;

  constructor(private fixedSeed: number | null = null) {
    this.reset();
  }

  private reset() {
    this.day = todayUTC();
    if (this.queued) this.caveNo = this.queued;
    this.queued = 0;
    const home = this.mode === 'home';
    const tk = this.fixedSeed === null && this.ticketFor && !home ? this.ticketFor(this.mode) : null;
    this.ticket = tk?.ticket ?? null;
    this.ticketAt = tk?.at ?? 0;
    if (tk && tk.day) this.day = tk.day; // the server's date decides which daily cave this is
    const seed = this.fixedSeed ?? tk?.seed ?? (home ? CAVES[this.caveNo - 1].seed : this.mode === 'daily' ? dailySeed(this.day) : (Math.random() * 2 ** 32) >>> 0);
    this.seed = seed;
    this.cave = new Cave(new Rng(seed));
    this.tick = 0;
    this.taps = [];
    this.unpauses = [];
    this.multTime = 0;
    this.best = home ? { score: caveLog(this.caveNo).score, silence: 0 } : loadBest(this.mode, this.day);
    this.cave.ensure(2400);
    this.px = 0;
    this.py = CFG.worldH / 2;
    this.prevPx = 0;
    this.prevPy = this.py;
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
    this.escaped = false;
    this.gates = 0;
    this.stars = 0;
    this.daylight = false;
    this.beatBest = false;
    this.newBestAt = -1;
    this.bumps = 0;
    this.bumpAt = -9;
    this.stunned = false;
  }

  /** This cave has a way out. */
  finishes() {
    return this.mode === 'home' || escapeRule(this.mode, this.day);
  }

  /** Metres to the way out, and the checkpoints before it. */
  get finishM() {
    return this.mode === 'home' ? CAVES[this.caveNo - 1].m : ESCAPE.m;
  }
  get marks(): readonly number[] {
    return this.mode === 'home' ? homeMarks(this.finishM) : GATE_M;
  }

  /** Switch the mode (only between runs). */
  setMode(m: Mode) {
    if (this.phase === 'run') return;
    this.mode = m;
    if (m !== 'home') saveMode(m);
    this.reset();
    this.phase = 'ready';
  }

  /** A seed ticket arrived while the title/ready screen shows an unranked cave: switch to the ranked one. */
  reseedIfIdle() {
    if (this.phase === 'ready' && !this.ticket && this.fixedSeed === null) this.reset();
  }

  /** Would the bat, left alone, hit the floor within `lead` seconds? Read-only (the first-run rescue in main.ts uses it;
   *  same rule as sim/players.ts floorWithin). */
  floorWithin(lead: number): boolean {
    const r = CFG.hitR - CFG.wallInset;
    const dt = 1 / 120;
    let x = this.px;
    let y = this.py;
    let vy = this.vy;
    const floor = this.cave.segs.filter((s) => s.kind === 'floor' && s.maxX >= x - r && s.minX <= x + this.speed * lead + 40);
    for (let t = 0; t < lead; t += dt) {
      x += this.speed * dt;
      vy = Math.min(vy + CFG.gravity * dt, CFG.maxFall);
      y += vy * dt;
      for (const s of floor) if (s.minX <= x + r && s.maxX >= x - r && distPS(x, y, s) < r) return true;
    }
    return false;
  }

  /** Seconds after a run before the result shows and a tap counts: longer after a win, for the flight into daylight. */
  endLockS() {
    return this.escaped ? ESCAPE.showS : CFG.deathLockS;
  }

  canRestart() {
    return this.phase === 'dead' && this.time - this.deadAt >= this.endLockS();
  }

  input() {
    if (this.paused) {
      this.paused = false;
      if (this.phase === 'run') this.unpauses.push(this.tick); // kept in the replay record; pausing no longer changes physics
      return;
    }
    if (this.phase === 'ready') {
      // A tab left on the ready screen for a day holds an expired ticket: take a fresh one (new cave) first.
      if (this.ticket && Date.now() - this.ticketAt > Game.TICKET_START_MAX_MS) this.reset();
      this.phase = 'run';
      this.runStart = this.time;
      this.ping();
    } else if (this.phase === 'run') {
      if (this.taps[this.taps.length - 1] === this.tick) return; // two fingers in one physics step: one ping
      this.ping();
    } else if (this.canRestart()) {
      // One tap retries: reset, then start the run with its opening ping (design.md §3).
      setLastRestartDelay((this.time - this.deadAt) * 1000);
      this.onRestart();
      this.reset();
      this.firstRunOfSession = false;
      this.phase = 'ready';
      this.input(); // same path as the first tap, including the expired-ticket check
    }
  }

  private ping() {
    this.stunned = false;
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
      this.onMultDown();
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

    this.prevPx = this.px;
    this.prevPy = this.py;
    this.speed = speedAt(this.px);
    this.px += this.speed * dt;
    this.vy = Math.min(this.vy + CFG.gravity * dt, CFG.maxFall);
    this.py += this.vy * dt;

    if (!this.stunned) this.score += this.speed * dt * CFG.pointsPerUnit * this.mult;
    this.multTime += this.mult * dt;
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

    if (this.finishes()) {
      // Reaching the way out wins on that very step, whatever else the bat touches there.
      const out = this.px >= this.finishM * 20;
      const m = Math.floor(this.px / 20); // metres (src/places.ts, which the server can't load)
      const gates = gatesFor(m, out, this.marks);
      if (gates > this.gates) this.onGate((this.gates = gates));
      if (!this.daylight && m >= this.finishM - daylightM(this.finishM)) {
        this.daylight = true;
        this.onDaylight();
      }
      if (out) {
        this.escaped = true;
        if (this.mode !== 'home') this.score += ESCAPE.bonus;
        return this.end(null);
      }
    }

    const r = CFG.hitR - CFG.wallInset;
    if (this.py < -40 || this.py > CFG.worldH + 40) return this.end(null);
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
    if (!hit) return;
    if (this.soft() && hit.kind !== 'spike') this.bump(hit);
    else this.end(hit);
  }

  /** The walls bounce the bat until it reaches the first rock. */
  soft() {
    return CFG.softWalls && this.px < this.cave.firstRockX;
  }

  private bump(s: Seg) {
    const up = s.kind === 'ceiling';
    // How fast the wall itself closes in on the bat: a steep floor climbs faster than a small hop, and the bat would sink through it.
    const slope = (this.speed * (s.y2 - s.y1)) / (s.x2 - s.x1 || 1);
    const wall = up ? Math.max(0, slope) : Math.min(0, slope);
    if (up ? this.vy > wall : this.vy < wall) return; // already on its way back
    this.vy = up ? wall + CFG.softCeilV : wall - CFG.softFloorV;
    this.bumps++;
    this.bumpAt = this.time;
    this.bumpY = this.py;
    this.bumpUp = up;
    if (CFG.softNoScore) this.stunned = true;
    if (this.mult > 1) {
      this.mult = 1;
      this.multChangedAt = this.time;
      this.multUp = false;
    }
    this.silentAcc = 0;
    this.onBump();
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

  /** Every run ends here: a crash into `s` (null: out of the world) or, with `escaped` set, the way out. */
  private end(s: Seg | null) {
    this.phase = 'dead';
    this.deadAt = this.time;
    this.hitSeg = s;
    const score = Math.floor(this.score);
    const home = this.mode === 'home';
    if (home) this.stars = starsOut(this.escaped, score, homeTargets(CAVES[this.caveNo - 1]).slice(0, 3));
    else if (this.finishes()) this.stars = starsFor(this.day, Math.floor(this.px / 20), this.escaped, score);
    // Way home: only a run that got out has a score to beat, and only that one goes to the server.
    const newBest = score > this.best.score && (!home || this.escaped);
    const record: RunRecord = {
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
      ticket: this.ticket,
    };
    this.lastRecord = home ? null : record;
    this.homeRecord = home && this.escaped && !this.tuned ? record : null;
    this.lastRunNewBest = newBest;
    if (home) {
      if (newBest) this.best = { score, silence: this.longestSilence };
    } else {
      const stored = loadBest(this.mode, this.day); // another tab may have saved a better best meanwhile
      this.best = {
        score: Math.max(this.best.score, stored.score, score),
        silence: Math.max(this.best.silence, stored.silence, this.longestSilence),
      };
      saveBest(this.best, this.mode, this.day);
    }

    // How visible the fatal wall was at impact: bright (full), fading, memory (faint remembered line) or never seen.
    let fatal: RunLog['fatalWall'] = 'never';
    let fatalBrightness = 0;
    let sinceReveal: number | null = null;
    if (s && s.revealedAt >= 0) {
      const age = this.time - s.revealedAt;
      const mem = s.kind === 'spike' ? CFG.spikeMemory : CFG.memory;
      fatal = age <= CFG.fullBrightS ? 'bright' : age <= CFG.fullBrightS + CFG.fadeS ? 'fading' : 'memory';
      fatalBrightness = age < CFG.fullBrightS ? 1 : 1 - (1 - mem) * Math.min(1, (age - CFG.fullBrightS) / CFG.fadeS);
      sinceReveal = Math.round(age * 1000);
    }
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
      tapSum: this.taps.reduce((a, t) => a + t, 0),
      pps: +(this.pings / Math.max(dur, 0.1)).toFixed(2),
      pingsFirst10s: this.pingsFirst10s,
      longestSilenceS: +this.longestSilence.toFixed(2),
      maxMult: this.maxMult,
      avgMult: +(this.multTime / Math.max(dur, 0.01)).toFixed(2),
      deathCause: this.escaped ? 'escaped' : s ? s.kind : 'out',
      fatalWall: fatal,
      fatalBrightness: +fatalBrightness.toFixed(2),
      sinceRevealMs: sinceReveal,
      revealToImpactMs: s && s.firstRevealedAt >= 0 ? Math.round((this.time - s.firstRevealedAt) * 1000) : null,
      restartDelayMs: null,
      mode: this.mode,
      cave: this.mode === 'home' ? this.caveNo : undefined,
      day: this.mode === 'daily' ? this.day : null,
      cfg: { ...CFG },
      tagline: TAGLINE,
      look: ARROW ? 'arrow' : 'bat',
      rock: this.px >= this.cave.firstRockEnd,
      bumps: this.bumps,
      home: this.home,
    });
    if (this.escaped) this.onEscaped();
    this.onDeath(newBest);
  }
}
