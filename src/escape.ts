// The finishable Daily cave: the rule, its stars and daylight. Pure functions, no drawing (docs/three-modes-plan.md §1).
import { ESCAPE } from './config';
import type { Mode } from './stats';

/** Does a run of this mode and cave day end as a win? Endless never does. Days compare as YYYY-MM-DD text. */
export const escapeRule = (mode: Mode, day: string | null) => mode === 'daily' && !!day && day >= ESCAPE.from;

/** Checkpoints on the way, metres: a chime, no star. The way out is the third gate. */
export const GATE_M = [200, 350] as const;
/** Scores of the three stars and the crown; only a run that got out has any. The best possible score is about
 *  4,550 in every Daily cave (dev/active/stars-wayhome-plan.md), so the same numbers are fair every day. */
export const STAR_SCORE = [3200, 3400, 3800] as const;
export const CROWN = 4450;
/** A day's best score has the crown (only a way out can score this much). */
export const crowned = (log: { score: number }) => log.score >= CROWN;
/** Until this cave day the stars were the three gates; stars earned then stay as they were. */
const BY_SCORE_FROM = '2026-12-25';
export const starsByScore = (day: string) => day >= BY_SCORE_FROM;
/** Daylight starts this many metres before the way out. */
export const DAYLIGHT_BEFORE_M = 80;
/** A very short cave (Way home) keeps its dark longer. */
export const daylightM = (finishM: number) => (finishM < 200 ? 40 : DAYLIGHT_BEFORE_M);

/** Gates a run passed (checkpoints, then the way out), from its deepest point in metres and whether it got out. */
export const gatesFor = (m: number, escaped: boolean, marks: readonly number[] = GATE_M) => (escaped ? marks.length + 1 : marks.filter((s) => m >= s).length);
/** Stars by score: one for each target reached by a run that got out. */
export const starsOut = (escaped: boolean, score: number, targets: readonly number[]) => (escaped ? targets.filter((s) => score >= s).length : 0);
/** Stars of a finished run (0-3). */
export const starsFor = (day: string, m: number, escaped: boolean, score: number) =>
  !starsByScore(day) ? gatesFor(m, escaped) : starsOut(escaped, score, STAR_SCORE);
