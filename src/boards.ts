// Board names shared by the game and the server.
export const utcDay = (t: number) => new Date(t).toISOString().slice(0, 10);
export function isoWeek(t: number): string {
  const d = new Date(t);
  const day = (d.getUTCDay() + 6) % 7; // Mon=0
  d.setUTCDate(d.getUTCDate() - day + 3); // Thursday decides the ISO year
  const y = d.getUTCFullYear();
  const jan4 = new Date(Date.UTC(y, 0, 4));
  const wk = 1 + Math.round((d.getTime() - jan4.getTime()) / 864e5 / 7 - ((jan4.getUTCDay() + 6) % 7) / 7 + 3 / 7);
  return `${y}-W${String(wk).padStart(2, '0')}`;
}
export type BoardTab = 'daily' | 'week' | 'all';
export const boardId = (tab: BoardTab, now = Date.now()) =>
  tab === 'daily' ? `daily:${utcDay(now)}` : tab === 'week' ? `week:${isoWeek(now)}` : 'all';
