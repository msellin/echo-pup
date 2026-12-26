// "Way home": a ladder of fixed caves (src/wayhome-caves.ts), their star targets and what this device did in each. No server.
import { starsOut } from './escape';
import { read, write } from './stats';
import { CAVES } from './wayhome-caves';

/** Where the three stars and the crown sit between the cave's length (flying at x1) and its best score. */
const SHARES = [0.1, 0.4, 0.65, 0.9];
/** By seed: caves 1 and 2 are so short that one early tap costs too large a share, so their crowns sit a little lower. */
const CROWN_AT: Record<number, number> = { 90864356: 380, 3756356887: 400 };
export const homeTargets = (c: { seed: number; m: number; best: number }) =>
  SHARES.map((q, i) => (i === 3 && CROWN_AT[c.seed]) || Math.round((c.m + q * (c.best - c.m)) / 10) * 10);
/** Checkpoints of a cave: none in a short one, one halfway up to 600 m, above that one about every 250 m. */
export function homeMarks(m: number) {
  const n = m < 350 ? 0 : m <= 600 ? 1 : Math.round(m / 250) - 1;
  return Array.from({ length: n }, (_, i) => Math.round((m * (i + 1)) / (n + 1)));
}

export interface CaveLog {
  /** Best score of a run that got out. */
  score: number;
  stars: number;
  /** Farthest try, metres. */
  m: number;
  out: boolean;
  skipped: boolean;
  crashes: number;
  /** Got out through a friend's challenge link before this cave was opened: it opens nothing until the way there is flown. */
  guest?: boolean;
}
const KEY = 'ping.wayhome.v3';
interface Saved {
  /** By seed: when a cave moves to another number, its stars move along; a new cave starts empty. */
  caves: Record<number, CaveLog>;
  /** The highest number opened: stays open when a cave below it is replaced. */
  far: number;
}
const NONE: CaveLog = { score: 0, stars: 0, m: 0, out: false, skipped: false, crashes: 0 };
let mem: Saved | null = null;
/** From storage; where storage is blocked, what this page remembers. */
function load(): Saved {
  const s = read<Saved | null>(KEY, null);
  return (mem = s && s.caves ? s : (mem ?? { caves: {}, far: 1 }));
}
const all = () => mem ?? load();

/** Caves are numbered from 1. */
export function caveLog(n: number): CaveLog {
  const c = CAVES[n - 1];
  const log = all().caves[c?.seed];
  // Stars also from the saved best: when a target is lowered, a score that now reaches it has its star at once.
  return log ? { ...log, stars: Math.max(log.stars, starsOut(log.out, log.score, homeTargets(c).slice(0, 3))) } : NONE;
}
function save(n: number, change: (was: CaveLog) => Partial<CaveLog>) {
  const s = load(); // another tab may have played meanwhile
  const was = caveLog(n);
  const now = { ...was, ...change(was) };
  mem = { caves: { ...s.caves, [CAVES[n - 1].seed]: now }, far: Math.max(s.far, now.guest ? 1 : n + Number(now.out || now.skipped)) };
  write(KEY, mem);
}
/** `guest`: the cave was not open yet when the flight began. */
export const addCaveRun = (n: number, run: { m: number; score: number; escaped: boolean }, guest = false) =>
  save(n, (was) => ({
    score: run.escaped ? Math.max(was.score, run.score) : was.score,
    stars: Math.max(was.stars, starsOut(run.escaped, run.score, homeTargets(CAVES[n - 1]).slice(0, 3))),
    m: Math.max(was.m, run.m),
    out: was.out || run.escaped,
    crashes: was.crashes + Number(!run.escaped),
    guest: guest || undefined,
  }));

const passed = (n: number): boolean => caveLog(n).skipped || (caveLog(n).out && (!caveLog(n).guest || reached(n)));
const reached = (n: number): boolean => n === 1 || n <= all().far || passed(n - 1);
export const opened = (n: number) => reached(n) || passed(n);
/** "Skip this cave": after 10 crashes, never in the last. */
export const canSkip = (n: number) => n < CAVES.length && opened(n) && !passed(n) && caveLog(n).crashes >= 10;
export const skipCave = (n: number) => save(n, () => ({ skipped: true }));

const numbers = () => CAVES.map((_, i) => i + 1);
export const allHome = () => CAVES.length > 0 && numbers().every((n) => caveLog(n).out);
export const starTotal = () => numbers().reduce((a, n) => a + caveLog(n).stars, 0);
export const started = () => numbers().some((n) => caveLog(n).crashes || caveLog(n).out);
/** The cave the start button flies: the first not passed, then the first dark one, then the first with a star missing. */
export const currentCave = () =>
  numbers().find((n) => !passed(n)) ?? numbers().find((n) => !caveLog(n).out) ?? numbers().find((n) => caveLog(n).stars < 3) ?? 1;
/** Where "Next cave" leads after getting out of cave n; 0 when all are done. */
export const nextCave = (n: number) => (allHome() ? 0 : n < CAVES.length && passed(n) && !caveLog(n + 1).out ? n + 1 : currentCave());
