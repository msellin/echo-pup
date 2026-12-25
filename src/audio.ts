// Procedural sounds per docs/design.md §6. Audio is never required to survive.
// Graph: every sound → bus → soft limiter → master (mute) → speakers.
import { CFG } from './config';
import type { Game } from './game';
import { loadMute, saveMute } from './stats';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
let bus: AudioNode | null = null;
let drone: GainNode | null = null;
let shimmer: GainNode | null = null;
let droneOn = false;
let shimmerAt = 0; // last shimmer target sent
let held = false; // context suspended by us (game paused or tab hidden)
let gamePaused = false;
let noiseBuf: AudioBuffer | null = null;
export let muted = loadMute();
let forced = false; // portal mute (ad playing, or the portal's own mute setting)
const gainNow = () => (muted || forced ? 0 : 0.5);
/** Portal SDK: mute regardless of the player's own toggle (src/portal.ts). */
export function setForcedMute(v: boolean) {
  forced = v;
  if (master) master.gain.value = gainNow();
}

/** Call from inside a user-gesture handler (iOS unlock). */
export function unlockAudio() {
  if (!ctx) {
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = gainNow();
    master.connect(ctx.destination);
    const limiter = ctx.createWaveShaper();
    limiter.curve = limiterCurve();
    limiter.connect(master);
    bus = ctx.createGain();
    bus.connect(limiter);
    noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.15), ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    startBeds(ctx, bus);
  }
  if (ctx.state !== 'running' && !document.hidden) void ctx.resume();
}

/** Straight up to ±0.6 (normal play never reaches it), then bends so stacked sounds can't pass ±0.95. */
function limiterCurve() {
  const c = new Float32Array(1025);
  for (let i = 0; i < c.length; i++) {
    const x = (i / (c.length - 1)) * 2 - 1;
    const a = Math.abs(x);
    c[i] = a <= 0.6 ? x : Math.sign(x) * (0.6 + 0.35 * Math.tanh((a - 0.6) / 0.35));
  }
  return c;
}

/** The two continuous sounds. Built once, always running, silent until audioFrame opens their gain. */
function startBeds(ac: AudioContext, out: AudioNode) {
  const osc = (type: OscillatorType, f: number, to: AudioNode | AudioParam, level: number) => {
    const o = ac.createOscillator();
    const g = ac.createGain();
    o.type = type;
    o.frequency.value = f;
    g.gain.value = level;
    o.connect(g);
    g.connect(to as AudioNode); // connect() takes an AudioParam too (the LFOs)
    o.start();
    return o;
  };

  // Cave drone: 55 + 82.4 Hz, a quiet octave of the upper one (phone speakers lose the two low notes), slow ±0.3 Hz drift.
  drone = ac.createGain();
  drone.gain.value = 0;
  const lp = ac.createBiquadFilter();
  lp.type = 'lowpass';
  lp.frequency.value = 400;
  lp.connect(drone).connect(out);
  const low = osc('sine', 55, lp, 0.5);
  const fifth = osc('sine', 82.4, lp, 0.5);
  osc('sine', 164.8, lp, 0.17);
  osc('sine', 0.11, low.frequency, 0.3);
  osc('sine', 0.07, fifth.frequency, 0.3);

  // Silence shimmer: looped noise → 4 kHz band-pass → 6 Hz tremolo.
  const buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate);
  const d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  const noise = ac.createBufferSource();
  noise.buffer = buf;
  noise.loop = true;
  const bp = ac.createBiquadFilter();
  bp.type = 'bandpass';
  bp.frequency.value = 4000;
  bp.Q.value = 6;
  const trem = ac.createGain();
  osc('sine', 6, trem.gain, 0.35);
  shimmer = ac.createGain();
  shimmer.gain.value = 0;
  noise.connect(bp).connect(trem).connect(shimmer).connect(out);
  noise.start();
}

/** Pause and hidden tab: suspend the whole context, so nothing at all can sound (CrazyGames rule). */
function hold() {
  if (!ctx) return;
  const want = document.hidden || gamePaused;
  if (want) {
    held = true;
    if (ctx.state === 'running') void ctx.suspend();
  } else if (held) {
    held = false;
    void ctx.resume();
  }
}
// Frames stop in a hidden tab, so suspend from the event too. The next frame resumes.
document.addEventListener('visibilitychange', () => document.hidden && hold());

/** Call once per frame: drone during a run, shimmer growing with the time since the last ping. */
export function audioFrame(game: Game) {
  gamePaused = game.paused && game.phase === 'run';
  hold();
  if (!ctx || !drone || !shimmer) return;
  const t = ctx.currentTime;
  const run = game.phase === 'run' && !game.paused;
  if (run !== droneOn) {
    droneOn = run;
    drone.gain.cancelScheduledValues(t);
    drone.gain.setValueAtTime(drone.gain.value, t);
    drone.gain.linearRampToValueAtTime(run ? 0.032 : 0, t + (run ? 1 : 0.6));
  }
  // Full when the silence has lasted long enough to take the multiplier from x1 to the top.
  const charge = run ? Math.min(1, game.sincePing / (CFG.silenceStepS * (CFG.maxMult - 1))) : 0;
  const level = 0.12 * Math.pow(charge, 1.4);
  if (Math.abs(level - shimmerAt) > 0.002 || (level === 0 && shimmerAt !== 0)) {
    shimmer.gain.cancelScheduledValues(t);
    shimmer.gain.setTargetAtTime(level, t, level < shimmerAt ? 0.02 : 0.1); // cut fast on a ping, swell slowly
    shimmerAt = level;
  }
}

export function toggleMute() {
  muted = !muted;
  saveMute(muted);
  if (master) master.gain.value = gainNow();
}

function tone(type: OscillatorType, f0: number, f1: number, dur: number, peak: number, atk: number, rel: number, delay = 0) {
  if (!ctx || !bus) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + atk);
  g.gain.exponentialRampToValueAtTime(0.001, t + atk + rel);
  o.connect(g).connect(bus);
  o.onended = () => {
    o.disconnect();
    g.disconnect();
  };
  o.start(t);
  o.stop(t + atk + rel + 0.05);
}

export const sfx = {
  ping(nearest: number | null) {
    // Bat chirp (short, click-like, not a squeak) on top of a quieter sonar body; ±3% pitch so it never drones.
    const p = 1 + (Math.random() - 0.5) * 0.06;
    tone('sine', 2800 * p, 1100 * p, 0.06, 0.16, 0.002, 0.08);
    tone('sine', 1200 * p, 600 * p, 0.18, 0.22, 0.005, 0.25);
    if (nearest !== null) {
      const f = 400 + 800 * (1 - nearest / CFG.pingRadius);
      const delay = Math.min(0.5, (2 * nearest) / CFG.ringSpeed);
      tone('sine', f, f * 0.9, 0.14, 0.12, 0.005, 0.14, delay);
    }
  },
  multUp(mult: number) {
    const f = [660, 784, 988, 1175][Math.min(3, Math.max(0, mult - 2))];
    tone('square', f, f, 0.05, 0.08, 0.002, 0.05);
  },
  death() {
    tone('sawtooth', 220, 55, 0.25, 0.4, 0.002, 0.28);
    if (!ctx || !bus || !noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1000;
    const g = ctx.createGain();
    const t = ctx.currentTime;
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    src.connect(lp).connect(g).connect(bus);
    src.onended = () => {
      src.disconnect();
      lp.disconnect();
      g.disconnect();
    };
    src.start(t);
  },
  multDown() {
    tone('sine', 320, 200, 0.12, 0.12, 0.004, 0.12); // phone speakers lose anything much lower
  },
  bump() {
    // Soft wall: a dull, short thud, nothing like the death sound.
    tone('sine', 190, 90, 0.1, 0.3, 0.003, 0.12);
  },
  /** A star flown through: two bright notes, the second star higher than the first. */
  star(n: number) {
    const f = n === 1 ? 1046.5 : 1318.5;
    tone('triangle', f, f, 0.09, 0.2, 0.004, 0.18);
    tone('triangle', f * 1.5, f * 1.5, 0.12, 0.2, 0.004, 0.5, 0.09);
    tone('sine', f * 3, f * 3, 0.1, 0.05, 0.01, 0.4, 0.09);
  },
  /** The first daylight: a soft rising fifth, under everything else. */
  daylight() {
    tone('sine', 261.6, 392, 0.9, 0.12, 0.3, 0.9);
  },
  /** Out of the cave: a slow major chord that opens upwards. */
  escaped() {
    [523.3, 659.3, 784, 1046.5, 1318.5].forEach((f, i) => tone('triangle', f, f, 0.2, 0.17, 0.01, 1.3 - i * 0.12, i * 0.12));
    tone('sine', 130.8, 130.8, 0.4, 0.2, 0.05, 1.6);
  },
  newBest() {
    // A major arpeggio, the last note left ringing with an octave above it.
    tone('triangle', 880, 880, 0.09, 0.18, 0.005, 0.12);
    tone('triangle', 1108.7, 1108.7, 0.09, 0.18, 0.005, 0.12, 0.09);
    tone('triangle', 1318.5, 1318.5, 0.09, 0.18, 0.005, 0.5, 0.18);
    tone('sine', 2637, 2637, 0.09, 0.05, 0.02, 0.45, 0.18);
  },
};

export function uiClick() {
  tone('sine', 1800, 1200, 0.03, 0.08, 0.002, 0.028);
}
// One listener for every button, present and future. Capture phase: some handlers stop propagation.
document.addEventListener(
  'click',
  (e) => {
    if (!e.isTrusted || !(e.target instanceof Element) || !e.target.closest('button')) return;
    unlockAudio(); // a click is a user gesture
    uiClick();
  },
  true,
);
