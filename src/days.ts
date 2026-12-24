// What this device did in each finishable Daily cave: the stars, the farthest try (the mark in the cave), the week row
// and the totals on My stats. Display only; the server never sees it. Days are UTC, like the caves.
import { read, write } from './stats';

export interface DayLog {
  /** Farthest try, metres. */
  m: number;
  stars: number;
  score: number;
  out: boolean;
  /** The crown (CROWN in src/escape.ts); before 25 December 2026 a "quiet flight". Saved under its old name. */
  quiet: boolean;
}
const KEY = 'ping.caves.v1';
interface Saved {
  days: Record<string, DayLog>;
  out: number;
  quiet: number;
}
const NONE: DayLog = { m: 0, stars: 0, score: 0, out: false, quiet: false };
let mem: Saved | null = null;
/** From storage; where storage is blocked, what this page remembers. */
function load(): Saved {
  const s = read<Saved | null>(KEY, null);
  return (mem = s && s.days && typeof s.out === 'number' ? s : (mem ?? { days: {}, out: 0, quiet: 0 }));
}
const all = () => mem ?? load();

export const dayLog = (day: string): DayLog => all().days[day] ?? NONE;
/** Caves finished and crowns, ever, one per cave. */
export const caveTotals = () => ({ out: all().out, quiet: all().quiet });

export function addToDay(day: string, run: DayLog) {
  const s = load(); // another tab may have played meanwhile
  const was = dayLog(day);
  const now: DayLog = {
    m: Math.max(was.m, run.m),
    stars: Math.max(was.stars, run.stars),
    score: Math.max(was.score, run.score),
    out: was.out || run.out,
    quiet: was.quiet || run.quiet,
  };
  const days = Object.fromEntries(Object.entries({ ...s.days, [day]: now }).sort().slice(-16));
  mem = { days, out: s.out + Number(now.out && !was.out), quiet: s.quiet + Number(now.quiet && !was.quiet) };
  write(KEY, mem);
}

/** Monday to Sunday of the week a UTC day is in. */
export function weekDays(day: string): string[] {
  const d = new Date(`${day}T00:00:00Z`);
  const monday = d.getTime() - ((d.getUTCDay() + 6) % 7) * 864e5;
  return Array.from({ length: 7 }, (_, i) => new Date(monday + i * 864e5).toISOString().slice(0, 10));
}
