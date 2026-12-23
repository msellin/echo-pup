// All distances are world units. The world is WORLD_H tall; the canvas scales it to fit.
// Everything here is live-tunable from the debug panel (press D, or open with ?debug).
export const CFG = {
  worldH: 600,
  minViewW: 520, // narrowest world width shown (landscape)
  minViewWPortrait: 400, // portrait shows a narrower slice so the cave fills more of a tall screen
  playerScreenFrac: 0.24,
  playerScreenFracPortrait: 0.18,

  hitR: 7, // player hitbox radius (design.md)
  wallInset: 2, // walls collide this far inside their drawn line

  gravity: 500,
  impulse: 250, // a ping sets vy = -impulse
  maxFall: 220,

  speedStart: 190,
  speedMax: 270, // also capped by the fairness rule, see fairSpeedCap()
  speedRampDist: 7000,

  ringSpeed: 900,
  pingRadius: 400,
  worldAnchored: true, // false = ring follows the player

  fullBrightS: 0.4,
  fadeS: 1.5,
  memory: 0.16, // wall memory brightness (visual-review V3)
  spikeMemory: 0.22, // hazards are remembered brighter (visual-review V2; A/B in playtest)
  ambientR: 40,

  reactionS: 0.7,
  enforceFairness: true,
  escapeS: 0.45, // escape rule: the player starts reacting this long before reaching a rock (src/fairness.ts)
  escapeMinShare: 0.8, // ...and must still get past from this share of the states that could pass without the rock
  bendMax: 0.65, // turn rule: no rock where a wall slope changes by more than this within 3 columns (max slope is 0.4)
  turnClearFrac: 0.35, // turn rule window: this × pingRadius before a rock's start, and after its end
  silenceStepS: 0.7,
  maxMult: 5,

  deathLockS: 0.4, // input ignored after death, so the player sees what hit them; then one tap retries
  pointsPerUnit: 0.05,
  maxSlope: 0.4,
  safeStartX: 1600, // flat, spike-free opening (~8 s)
  // Soft walls: until the first rock, the ceiling and floor bounce the bat instead of ending the run.
  softWalls: true,
  softFloorV: 160, // speed away from the floor after a touch (a small hop, 26 units high)
  softCeilV: 60, // ...and away from the ceiling
  softNoScore: true, // after a touch the score stands still until the next tap, so doing nothing earns nothing

  // Cave difficulty: each pair goes from easy (start) to hard over difficultyDist after the safe opening.
  difficultyDist: 9000,
  gapEasy: 340,
  gapHard: 240,
  clearEasy: 205, // narrowest opening left at a spike tip
  clearHard: 170,
  spikeChanceEasy: 0.2,
  spikeChanceHard: 0.6,
  spikeSpacingEasy: 460,
  spikeSpacingHard: 320,
  revealWholeObstacle: true, // lighting any part of an obstacle lights all of it
  spikeShape: 1, // 0 = sharp triangle, 1 = rounded rock
  rockCols: 4, // rounded rock width in 40-unit columns
  spikeMaxFrac: 1, // cap obstacle height to this fraction of the local gap
  spikeMaxEasy: 110,
  spikeMaxHard: 210,
};
export type Cfg = typeof CFG;

export const BUILD_ID = 'proto-10';

/** The finishable Daily cave (docs/three-modes-plan.md §1; the rule itself is in src/escape.ts). Game and server both
 *  read this. `from` is the first UTC day with the rule: set it to the release Monday, and bump BUILD_ID in the same
 *  commit (an older page would fly on past 500 m and have its run refused). An object so that tests can move the date. */
declare const __ESCAPE_FROM__: string | undefined; // our own tests only: PING_ESCAPE_FROM=<day> for the page, --define for the server
export const ESCAPE = {
  from: typeof __ESCAPE_FROM__ === 'string' && __ESCAPE_FROM__ ? __ESCAPE_FROM__ : '2026-12-24',
  m: 500,
  bonus: 2500,
  quietShare: 0.85, // a quiet flight: this share of the cave's best simulated flying score (table `caves`), plus the bonus
  showS: 1.5, // the flight into daylight, before the result card
};

export const clamp = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
