// The finishable Daily cave: the rule, its stars and daylight. Pure functions, no drawing (docs/three-modes-plan.md §1).
import { ESCAPE } from './config';
import type { Mode } from './stats';

/** Does a run of this mode and cave day end as a win? Endless never does. Days compare as YYYY-MM-DD text. */
export const escapeRule = (mode: Mode, day: string | null) => mode === 'daily' && !!day && day >= ESCAPE.from;

/** Checkpoints on the way, metres: a chime, no star. The way out is the third gate. */
export const GATE_M = [200, 350] as const;
/** Scores of the second and third star and the crown; the first star is getting out. The best possible score is about
 *  4,550 in every Daily cave (dev/active/stars-wayhome-plan.md), so the same numbers are fair every day. */
export const STAR_SCORE = [3500, 4200] as const;
export const CROWN = 4450;
/** A day's best score has the crown (only a way out can score this much). */
export const crowned = (log: { score: number }) => log.score >= CROWN;
/** Until this cave day the stars were the three gates; stars earned then stay as they were. */
const BY_SCORE_FROM = '2026-12-25';
export const starsByScore = (day: string) => day >= BY_SCORE_FROM;
export const DAYLIGHT_M = 420;

/** Gates a run passed (0-3), from its deepest point in metres and whether it got out. */
export const gatesFor = (m: number, escaped: boolean) => (escaped ? 3 : GATE_M.filter((s) => m >= s).length);
/** Stars of a finished run (0-3). */
export const starsFor = (day: string, m: number, escaped: boolean, score: number) =>
  !starsByScore(day) ? gatesFor(m, escaped) : escaped ? 1 + STAR_SCORE.filter((s) => score >= s).length : 0;
