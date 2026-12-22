// The week race in the Daily cave (docs/leaderboard-plan.md): Monday to Sunday (UTC), computed from the `daily:` rows.
// 10 points for every day a name has a run on that day's board, plus a bonus for the day's top ten, at most 4 per player
// beaten. Only a device's best run of the day can take a bonus place or count as a player beaten; a row without a device id
// is its own device there, but gets no bonus. Robots are left out before this is called.
import { utcDay } from '../src/boards';

export const DAY_POINTS = 10;
export const BONUS = [20, 15, 12, 10, 8, 6, 4, 3, 2, 1];
export const PER_BEATEN = 4;
/** A daily run belongs to its ticket's day and is accepted until this long after the day ends. */
export const DAILY_GRACE_MS = 15 * 60_000;
const DAY_MS = 864e5;

export const dailyClosed = (day: string, now: number) => now > Date.parse(`${day}T00:00:00Z`) + DAY_MS + DAILY_GRACE_MS;

/** The seven days of an ISO week "YYYY-Www", Monday first. */
export function daysOfWeek(week: string): string[] {
  const [y, w] = [Number(week.slice(0, 4)), Number(week.slice(6))];
  const jan4 = Date.UTC(y, 0, 4); // always in week 1
  const monday = jan4 - ((new Date(jan4).getUTCDay() + 6) % 7) * DAY_MS + (w - 1) * 7 * DAY_MS;
  return Array.from({ length: 7 }, (_, i) => utcDay(monday + i * DAY_MS));
}

export interface DayRow {
  board: string;
  player: string;
  name: string;
  score: number;
  at: number;
  dev: string;
}
export interface Standing {
  rank: number;
  player: string;
  name: string;
  points: number;
  days: number;
}

export function weekStandings(rows: DayRow[]): Standing[] {
  const byDay = new Map<string, DayRow[]>();
  for (const r of rows) byDay.set(r.board, [...(byDay.get(r.board) ?? []), r]);
  const all = new Map<string, { player: string; name: string; at: number; points: number; days: number; wins: number; seconds: number }>();
  for (const day of byDay.values()) {
    day.sort((a, b) => b.score - a.score || a.at - b.at);
    for (const r of day) {
      const p = all.get(r.player) ?? { player: r.player, name: r.name, at: r.at, points: 0, days: 0, wins: 0, seconds: 0 };
      if (r.at >= p.at) [p.name, p.at] = [r.name, r.at];
      p.points += DAY_POINTS;
      p.days++;
      all.set(r.player, p);
    }
    const devices = new Set<string>();
    const racing = day.filter((r) => !r.dev || (!devices.has(r.dev) && !!devices.add(r.dev)));
    racing.forEach((r, i) => {
      const p = all.get(r.player)!;
      if (i === 0) p.wins++;
      if (i === 1) p.seconds++;
      if (r.dev) p.points += Math.min(BONUS[i] ?? 0, PER_BEATEN * (racing.length - 1 - i));
    });
  }
  // Equal points: more daily wins, then more second places, then a shared place.
  const sorted = [...all.values()].sort((a, b) => b.points - a.points || b.wins - a.wins || b.seconds - a.seconds || a.name.localeCompare(b.name));
  let rank = 0;
  return sorted.map((p, i) => {
    const q = sorted[i - 1];
    if (!q || q.points !== p.points || q.wins !== p.wins || q.seconds !== p.seconds) rank = i + 1;
    return { rank, player: p.player, name: p.name, points: p.points, days: p.days };
  });
}
