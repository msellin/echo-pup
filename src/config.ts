// All distances are world units. The world is WORLD_H tall; the canvas scales it to fit.
// Everything here is live-tunable from the debug panel (press D, or open with ?debug).
export const CFG = {
  worldH: 600,
  minViewW: 520, // narrowest world width shown (portrait)
  playerScreenFrac: 0.24,

  hitR: 7, // player hitbox radius (design.md)
  wallInset: 2, // walls collide this far inside their drawn line

  gravity: 500,
  impulse: 250, // a ping sets vy = -impulse
  maxFall: 220,

  speedStart: 190,
  speedMax: 300, // also capped by the fairness rule, see fairSpeedCap()
  speedRampDist: 7000,

  ringSpeed: 900,
  pingRadius: 300,
  worldAnchored: true, // false = ring follows the player

  fullBrightS: 0.4,
  fadeS: 1.5,
  memory: 0.12,
  ambientR: 40,

  reactionS: 0.7, // minimum reveal-to-contact time the generator guarantees
  silenceStepS: 0.7,
  maxMult: 5,

  deathLockS: 0.15, // input ignored after death; restart is live from here
  pointsPerUnit: 0.05,
  maxSlope: 0.4,
  safeStartX: 1600, // flat, spike-free opening (~8 s)

  // Cave difficulty: each pair goes from easy (start) to hard over difficultyDist after the safe opening.
  difficultyDist: 9000,
  gapEasy: 340,
  gapHard: 240,
  clearEasy: 205, // narrowest opening left at a spike tip
  clearHard: 150,
  spikeChanceEasy: 0.2,
  spikeChanceHard: 0.6,
  spikeSpacingEasy: 460,
  spikeSpacingHard: 240,
  spikeMaxEasy: 110,
  spikeMaxHard: 210,
};
export type Cfg = typeof CFG;

export const BUILD_ID = 'proto-2';

export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
