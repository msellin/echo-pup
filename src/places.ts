// Named places on the way in (docs/roadmap.md §2). Distances only: they change nothing in the cave or the score.
import { t } from './i18n';

export const metres = (px: number) => Math.floor(px / 20);
const PLACES: [number, string][] = [
  [250, 'The Narrows'],
  [600, 'Deep Dark'],
  [1200, 'The Abyss'],
  [2500, "World's End"],
];

/** The deepest named place a run of this many metres has reached. */
export const placeAt = (m: number) => {
  const p = [...PLACES].reverse().find((q) => m >= q[0]);
  return p ? t(p[1]) : '';
};
/** The place that lies between two positions of the bat, if any. A place close to a checkpoint in `marks` stays unnamed,
 *  so its words never take the checkpoint's. */
export const placeBetween = (a: number, b: number, marks: readonly number[] = []) => {
  const p = PLACES.find((q) => metres(a) < q[0] && metres(b) >= q[0] && !marks.some((m) => Math.abs(m - q[0]) < 60));
  return p ? t(p[1]) : '';
};
/** One next goal after a run. */
export function nextGoal(px: number, rockEnd: number): string {
  if (px < rockEnd) return t('Next goal: get past the first rock');
  const m = metres(px);
  const p = PLACES.find((q) => m < q[0]);
  return p ? t('Next: {place}, {n}\u00a0m further', { place: t(p[1]), n: p[0] - m }) : '';
}
