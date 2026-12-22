// The finishable Daily cave: the rule, its stars and daylight. Pure functions, no drawing (docs/three-modes-plan.md §1).
import { ESCAPE } from './config';
import type { Mode } from './stats';

/** Does a run of this mode and cave day end as a win? Endless never does. Days compare as YYYY-MM-DD text. */
export const escapeRule = (mode: Mode, day: string | null) => mode === 'daily' && !!day && day >= ESCAPE.from;

/** The first two stars are distances in metres; the third is getting out (ESCAPE.m). */
export const STAR_M = [200, 350] as const;
export const DAYLIGHT_M = 420;

/** Stars of a run (0-3) in a cave with the rule, from its deepest point in metres and whether it got out. */
export const starsFor = (m: number, escaped: boolean) => (escaped ? 3 : STAR_M.filter((s) => m >= s).length);
