// Board names shared by the game and the server.
export const utcDay = (t: number) => new Date(t).toISOString().slice(0, 10);
/** ISO-8601 week, e.g. 2026-12-22 -> "2026-W52". Weeks start on Monday; week 1 holds the year's first Thursday. */
export function isoWeek(t: number): string {
  const d = new Date(t);
  const date = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate());
  const dow = (new Date(date).getUTCDay() + 6) % 7; // Mon=0
  const thursday = new Date(date + (3 - dow) * 864e5);
  const y = thursday.getUTCFullYear();
  const week = 1 + Math.floor((thursday.getTime() - Date.UTC(y, 0, 1)) / (7 * 864e5));
  return `${y}-W${String(week).padStart(2, '0')}`;
}
export type BoardTab = 'daily' | 'week' | 'all' | 'points';
export const boardId = (tab: BoardTab, now = Date.now()) =>
  tab === 'daily' ? `daily:${utcDay(now)}` : tab === 'week' ? `week:${isoWeek(now)}` : tab === 'points' ? `points:${isoWeek(now)}` : 'all';
