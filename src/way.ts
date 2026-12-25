// Way home, seeing others (dev/active/flock-plan.md, server/way.ts): at most five other bats, friends first. Everything here is
// extra: offline, or when the server is slow, the caves are flown exactly as before.
import { API, getName, playerId } from './net';
import type { RunRecord } from './game';
import { BUILD_ID } from './config';
import { PORTAL } from './portal';
import { t } from './i18n';
import { read, write } from './stats';
import { CAVES } from './wayhome-caves';
import { caveLog } from './wayhome';

/** Our own site and itch.io; portals have their own rules for names and requests. */
export const wayOn = API !== null && !PORTAL && CAVES.length > 0;
export interface Bat {
  name: string | null;
  cave: number;
  friend: boolean;
  scores: Record<string, number>; // by cave seed
}
interface Way {
  me: { cave: number; name: string | null } | null;
  bats: Bat[];
  far: { name: string | null; cave: number; me: boolean; home: boolean } | null;
  news: { kind: 'beat' | 'ahead'; name: string | null; cave: number; score?: number; mine?: number } | null;
  now: number;
}
export interface Reply {
  first: boolean;
  passed: { name: string | null; score?: number } | null;
  next: { name: string | null; score: number } | null;
}
/** A friend's challenge: their score in one cave. Stays until another link is opened; beaten, it is no longer shown. */
export interface Dare {
  seed: number;
  cave: number;
  name: string;
  score: number;
}
const SEEN = 'ping.way.seen.v1'; // server time of the news last looked at
const PENDING = 'ping.way.pending.v1';
const DARE = 'ping.way.dare.v1';

export const nameOf = (n: string | null) => n ?? t('a bat with no name');
/** For lines with little room. */
export const shortName = (n: string | null) => (n && [...n].length > 10 ? `${[...n].slice(0, 9).join('')}…` : nameOf(n));
const headers = () => ({ 'x-player': playerId });
export async function wayPost(path: string, body: unknown): Promise<{ ok: boolean; status: number; data: Record<string, unknown> }> {
  try {
    const res = await fetch(`${API}/api/way${path}`, { method: 'POST', headers: { ...headers(), 'content-type': 'application/json' }, body: JSON.stringify(body) });
    return { ok: res.ok, status: res.status, data: await res.json().catch(() => ({})) };
  } catch {
    return { ok: false, status: 0, data: {} };
  }
}

let way: Way | null = null;
let busy: Promise<void> | null = null;
let onChange: () => void = () => {};
export const setOnWay = (f: () => void) => (onChange = f);
export const others = () => way;
/** Ask who is where. Quiet when it fails: what was known stays. */
export function loadWay(): Promise<void> {
  if (!wayOn) return Promise.resolve();
  return (busy ??= (async () => {
    try {
      const res = await fetch(`${API}/api/way?since=${read<number>(SEEN, 0)}`, { headers: headers() });
      const j = res.ok ? ((await res.json()) as Way) : null;
      if (!j || !Array.isArray(j.bats)) return;
      way = j;
      if (!read<number>(SEEN, 0)) write(SEEN, j.now);
      const name = getName();
      if (name && j.me && j.me.name !== name) void wayPost('/name', { name });
      onChange();
    } catch {
      /* offline */
    } finally {
      busy = null;
    }
  })());
}
/** The news has been seen (the list was opened): next time only what comes after. */
export const newsSeen = () => way && write(SEEN, way.now);
export function newsLine(): string {
  const n = way?.news;
  if (!n || way!.now <= read<number>(SEEN, 0)) return '';
  return t(n.kind === 'beat' ? '{name} beat your {s} in cave {n}' : '{name} got to cave {n}', { name: shortName(n.name), n: n.cave, s: n.mine ?? 0 });
}

// --- Flights that got out: kept until the server has them, the best one per cave. ---
interface Kept {
  run: RunRecord;
  guest: boolean;
  player: string;
  name: string;
}
const pending = () => read<Kept[]>(PENDING, []).filter((k) => k?.run?.build === BUILD_ID);
const same = (a: Kept, b: Kept) => a.run.seed === b.run.seed && a.player === b.player;
function keep(k: Kept) {
  const old = pending();
  const was = old.find((o) => same(o, k));
  const best = was && was.run.score >= k.run.score ? was : k;
  write(PENDING, [...old.filter((o) => !same(o, k)), { ...best, guest: k.guest && (was?.guest ?? true) }].slice(-CAVES.length));
}
async function send(k: Kept): Promise<Reply | null> {
  const r = await wayPost('', k);
  // Refused for good, or taken: gone. Offline or a busy server: later.
  if (r.ok || (r.status >= 400 && r.status < 500 && r.status !== 429)) write(PENDING, pending().filter((o) => !(same(o, k) && o.run.score <= k.run.score)));
  return r.ok && !r.data.bot ? (r.data as unknown as Reply) : null;
}
export async function sendFlight(run: RunRecord, guest: boolean): Promise<Reply | null> {
  if (!wayOn || run.auto) return null;
  const k = { run, guest, player: playerId, name: getName() };
  keep(k);
  const reply = await send(k);
  if (reply) void loadWay();
  return reply;
}
/** A challenge link that was opened: kept until the server has made us friends. */
const FRIEND = 'ping.way.friend.v1';
export const befriend = (id: string) => write(FRIEND, id);
export const friendWaits = () => !!read<string | null>(FRIEND, null);
export async function flushFlights() {
  if (!wayOn) return;
  for (const k of pending()) await send(k);
  const id = read<string | null>(FRIEND, null);
  if (!id) return;
  const r = await wayPost('/friend', { id });
  if ((r.ok || r.status === 404) && read<string | null>(FRIEND, null) === id) write(FRIEND, null);
}

// --- Whom to beat -------------------------------------------------------------------------------------------------
export const dare = (): Dare | null => {
  const d = read<Dare | null>(DARE, null);
  const cave = d ? CAVES.findIndex((c) => c.seed === d.seed) + 1 : 0;
  return d && cave ? { ...d, cave } : null;
};
export const setDare = (d: Dare | null) => write(DARE, d);
export const dareIn = (n: number) => (dare()?.cave === n ? dare() : null);
/** Before a flight: the challenge, else the nearest score above mine among the bats I see, friends first. */
export function toBeat(n: number): { name: string; score: number } | null {
  const mine = caveLog(n).score;
  const d = dareIn(n);
  if (d && d.score > mine) return d;
  const seed = CAVES[n - 1].seed;
  const above = (way?.bats ?? []).filter((b) => b.name && b.scores[seed] > mine).sort((a, b) => Number(b.friend) - Number(a.friend) || a.scores[seed] - b.scores[seed])[0];
  return above ? { name: above.name!, score: above.scores[seed] } : null;
}
/** The one line on the card after getting out. */
export function rivalLine(r: Reply): string {
  if (r.first) return t('You are the first bat out of this cave!');
  const next = r.next ? t('{name} has {n} here.', { name: shortName(r.next.name), n: r.next.score }) : t('Best here: you!');
  if (!r.passed) return next;
  const v = { name: shortName(r.passed.name), n: r.passed.score ?? 0 };
  return `${t(r.passed.score ? "You beat {name}'s {n}." : 'You passed {name}!', v)} ${next}`;
}
