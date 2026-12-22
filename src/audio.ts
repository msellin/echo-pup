// Procedural sounds per docs/design.md §6. Audio is never required to survive.
import { CFG } from './config';
import { loadMute, saveMute } from './stats';

let ctx: AudioContext | null = null;
let master: GainNode | null = null;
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
    noiseBuf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.15), ctx.sampleRate);
    const d = noiseBuf.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  if (ctx.state !== 'running') void ctx.resume();
}

export function toggleMute() {
  muted = !muted;
  saveMute(muted);
  if (master) master.gain.value = gainNow();
}

function tone(type: OscillatorType, f0: number, f1: number, dur: number, peak: number, atk: number, rel: number, delay = 0) {
  if (!ctx || !master) return;
  const t = ctx.currentTime + delay;
  const o = ctx.createOscillator();
  const g = ctx.createGain();
  o.type = type;
  o.frequency.setValueAtTime(f0, t);
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  g.gain.setValueAtTime(0, t);
  g.gain.linearRampToValueAtTime(peak, t + atk);
  g.gain.exponentialRampToValueAtTime(0.001, t + atk + rel);
  o.connect(g).connect(master);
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
    if (!ctx || !master || !noiseBuf) return;
    const src = ctx.createBufferSource();
    src.buffer = noiseBuf;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 1000;
    const g = ctx.createGain();
    const t = ctx.currentTime;
    g.gain.setValueAtTime(0.2, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.12);
    src.connect(lp).connect(g).connect(master);
    src.start(t);
  },
  newBest() {
    tone('triangle', 880, 880, 0.09, 0.2, 0.005, 0.09);
    tone('triangle', 1320, 1320, 0.09, 0.2, 0.005, 0.09, 0.09);
  },
};
