// Leaderboard client. API base is baked in at build time (PING_API); '' = same origin (Cloudflare Worker).
import { BUILD_ID } from './config';
import { RunRecord } from './game';
import { Mode, deviceId } from './stats';
import { BoardTab, boardId } from './boards';
import { cleanName } from './names';

declare const __API__: string;
export const API: string | null = __API__ === 'off' ? null : __API__;

const read = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const write = (k: string, v: string | null) => {
  try {
    if (v === null) localStorage.removeItem(k);
    else localStorage.setItem(k, v);
  } catch {
    /* storage unavailable */
  }
};

function newId() {
  const b = new Uint8Array(15);
  crypto.getRandomValues(b);
  return Array.from(b, (x) => (x % 36).toString(36)).join('') + Date.now().toString(36).slice(-6);
}
export let playerId = (() => {
  let id = read('ping.player.v1');
  if (!id || !/^[a-z0-9]{16,40}$/.test(id)) {
    id = newId();
    write('ping.player.v1', id);
  }
  return id;
})();
export const getName = () => read('ping.name.v1') ?? '';
/** Saves the name if the shared rules accept it; returns the cleaned name or null. */
export function setName(n: string): string | null {
  const c = cleanName(n);
  if (c) write('ping.name.v1', c);
  return c;
}
/**
 * Arcade-style names (owner 2026-12-22): each name typed on this device is its own player with its own board rows, so
 * friends can take turns. A new name gets a new id; a name used here before gets its old id back. Bests shown in the
 * game stay with the device, like a machine's.
 */
const IDS = 'ping.ids.v1';
interface Known {
  id: string;
  group?: string | null; // the group this name is in (groups are joined per player)
}
export function useName(n: string): string | null {
  const c = cleanName(n);
  if (!c) return null;
  const old = getName();
  const key = c.toLowerCase();
  if (!old) return setName(c); // first name on this device
  if (old.toLowerCase() === key) return old; // the same name, however it was typed
  let ids: Record<string, Known> = {};
  try {
    ids = JSON.parse(read(IDS) ?? '{}') ?? {};
  } catch {
    /* start over */
  }
  const group = read('ping.group.v1');
  ids[old.toLowerCase()] = { id: playerId, group };
  const known = Object.prototype.hasOwnProperty.call(ids, key) ? ids[key] : null;
  playerId = known?.id ?? newId();
  write('ping.group.v1', known?.group ?? null);
  if (!known && group) {
    // Someone new in the same room: the 🏆 panel offers them this device's group.
    try {
      write('ping.groupinvite.v1', JSON.stringify({ ...JSON.parse(group), until: Date.now() + 7 * 864e5 }));
    } catch {
      /* unreadable group: no invite */
    }
  }
  write(IDS, JSON.stringify(ids));
  write('ping.player.v1', playerId);
  return setName(c);
}
const clearName = () => write('ping.name.v1', null);

// --- Seed tickets: the server picks each ranked run's seed. One is fetched ahead, so restarts stay instant. ---
interface Held {
  ticket: string;
  seed: number;
  day: string | null;
  at: number;
  quiet?: number;
}
/** Called whenever a fresh ticket arrives (the game switches an idle ready screen to the ranked cave). */
export let onTicket: () => void = () => {};
export const setOnTicket = (f: () => void) => (onTicket = f);
const retryIn: Partial<Record<Mode, number>> = {};
const retryTimer: Partial<Record<Mode, ReturnType<typeof setTimeout>>> = {};
/** A ticket for this mode is on its way (or will be retried soon). */
export const ticketBusy = (mode: Mode) => API !== null && !outdated && (!!inflight[mode] || !!retryTimer[mode]);
const held: Partial<Record<Mode, Held>> = {};
const inflight: Partial<Record<Mode, Promise<void>>> = {};
const TICKET_MAX_AGE = 12 * 3600 * 1000; // server accepts 24 h; keep margin for the run itself

/** A ticket a run can start with right now is in hand (a daily one only for today's cave). */
export function ticketReady(mode: Mode): boolean {
  const h = held[mode];
  return !!h && Date.now() - h.at < TICKET_MAX_AGE && (mode !== 'daily' || h.day === new Date().toISOString().slice(0, 10));
}
/** A request for one is on the wire. */
export const ticketInflight = (mode: Mode) => !!inflight[mode];

export function prefetchTicket(mode: Mode): Promise<void> {
  if (API === null || ticketReady(mode)) return Promise.resolve();
  if (inflight[mode]) return inflight[mode]!;
  clearTimeout(retryTimer[mode]);
  delete retryTimer[mode];
  const p = (async () => {
    let got = false;
    try {
      const res = await fetch(`${API}/api/ticket?mode=${mode}`, { method: 'POST', headers: { 'x-player': playerId } });
      if (res.ok) {
        const j = (await res.json()) as { ticket: string; seed: number; day: string | null; quiet?: number; build: string };
        if (j.build !== BUILD_ID) outdated = true;
        else {
          held[mode] = { ticket: j.ticket, seed: j.seed, day: j.day, at: Date.now(), quiet: j.quiet };
          got = true;
        }
      }
    } catch {
      /* offline: retried below */
    } finally {
      delete inflight[mode];
    }
    if (got) {
      retryIn[mode] = 0;
      onTicket();
    } else if (!outdated) {
      // Keep trying (2 s, 4 s, ... 60 s) so a short network blip doesn't leave every later run unranked.
      const wait = Math.min(60_000, Math.max(2000, (retryIn[mode] ?? 0) * 2));
      retryIn[mode] = wait;
      retryTimer[mode] = setTimeout(() => {
        delete retryTimer[mode];
        void prefetchTicket(mode);
      }, wait);
    }
  })();
  inflight[mode] = p;
  return p;
}

/** Hand the held ticket to a starting run (each ticket is good for one score), and fetch the next one. */
export function takeTicket(mode: Mode): { seed: number; ticket: string; day: string | null; at: number; quiet?: number } | null {
  const h = ticketReady(mode) ? held[mode] : undefined;
  delete held[mode];
  void prefetchTicket(mode);
  if (!h) return null;
  return { seed: h.seed, ticket: h.ticket, day: h.day, at: h.at, quiet: h.quiet };
}

/** Set when the server runs a newer build: this page can't post scores until it is reloaded. */
export let outdated = false;

export interface Rank {
  rank: number;
  score: number;
  total: number;
}
export interface SubmitResult {
  ok: boolean;
  error?: string;
  ranks?: Record<string, Rank | null>;
  bot?: boolean; // played by a script: listed, not ranked
  next?: { name: string; gap: number } | null; // the player just above on the first board
  points?: { total: number; added: boolean }; // Daily cave: this week's points, and whether today's 10 were new
}

// Runs saved with a name but not on the board yet (offline, rate-limited). Sent when possible, always under that name.
const PENDING = 'ping.pending.v2';
/** `who`: the player a run belongs to, fixed when Save was pressed. */
type Kept = RunRecord & { who?: { id: string; name: string } };
const me = () => (getName() ? { id: playerId, name: getName() } : undefined);
/** The player a ticket was issued to (its first part is readable; only the server can sign it). */
const ticketOwner = (ticket: string): string | undefined => {
  try {
    return JSON.parse(atob(ticket.split('.')[0].replace(/-/g, '+').replace(/_/g, '/'))).p;
  } catch {
    return undefined;
  }
};
const getPending = (): Kept[] => {
  try {
    const v = JSON.parse(read(PENDING) ?? '[]');
    return Array.isArray(v) ? v.filter((r) => r && r.build === BUILD_ID && r.ticket && r.who) : [];
  } catch {
    return [];
  }
};
const same = (a: RunRecord, b: RunRecord) => a.ticket === b.ticket;
// Which boards a run counts for: each daily is its own board; endless runs share week + all-time.
const slot = (r: Kept) => (r.mode === 'daily' ? `daily:${r.day}` : 'endless') + (r.who ? `:${r.who.id}` : '');
function keep(rec: Kept) {
  const list = getPending().filter((r) => !same(r, rec));
  list.push(rec);
  // Keep the best unsent run per board (a lower one can never change it), and at most 12 boards (newest days).
  const best = new Map<string, Kept>();
  for (const r of list) {
    const b = best.get(slot(r));
    if (!b || r.score > b.score) best.set(slot(r), r);
  }
  const kept = [...best.values()].sort((a, b) => (b.day ?? '9').localeCompare(a.day ?? '9')).slice(0, 12);
  write(PENDING, JSON.stringify(kept));
}
function drop(rec: RunRecord) {
  write(PENDING, JSON.stringify(getPending().filter((r) => !same(r, rec))));
}

export async function submit(kept: Kept): Promise<SubmitResult> {
  const { who = me(), ...rec } = kept;
  if (API === null) return { ok: false, error: 'off' };
  if (outdated) return { ok: false, error: 'old version' };
  if (!rec.ticket || rec.score <= 0) return { ok: false, error: 'unranked' };
  const mine: Kept = { ...rec, who };
  if (!who) return { ok: false, error: 'noname' };
  keep(mine); // stored first, so closing the page while it is sent loses nothing
  try {
    const res = await fetch(`${API}/api/score`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ player: who.id, by: ticketOwner(rec.ticket), name: who.name, ticket: rec.ticket, run: rec, dev: deviceId() }),
    });
    let j: SubmitResult & { error?: string } = { ok: false };
    try {
      j = await res.json();
    } catch {
      /* non-JSON error page */
    }
    if (res.ok) {
      drop(rec);
      return { ok: true, ranks: j.ranks, bot: j.bot, next: j.next, points: j.points };
    }
    const err = j.error ?? String(res.status);
    if (err === 'name') {
      if (who.id === playerId) clearName(); // the server refused it: the death panel asks again
      drop(rec);
    } else if (err === 'old version') {
      outdated = true;
      drop(rec);
    } else if (res.status >= 500 || res.status === 429) keep(mine);
    else drop(rec); // refused for good: used by someone else, expired, or failed replay
    return { ok: false, error: err };
  } catch {
    keep(mine);
    return { ok: false, error: 'offline' };
  }
}

/** Retry saved runs that could not be sent before (on load and after a Save). Returns the best result. */
export async function flushPending(): Promise<SubmitResult | null> {
  let best: SubmitResult | null = null;
  for (const r of getPending()) {
    const res = await submit(r);
    if (res.ok || !best) best = res;
    if (res.error === 'name' || res.error === 'offline' || res.error === 'old version') break;
  }
  return best;
}

export interface BoardRow {
  name: string;
  tag: string;
  score: number; // points on the week race list
  silence?: number;
  me: boolean;
  rank?: number; // week race only: equal players share a place
  days?: number; // week race only
}
export interface Board {
  top: BoardRow[];
  bots?: BoardRow[];
  me: (Rank & { tag: string }) | null;
  preview?: { rank: number; total: number };
  last?: { name: string; score: number }; // Monday and Tuesday: last week's winner
}
/** `score` asks for the place that score would get. */
export async function fetchBoard(tab: BoardTab, score?: number): Promise<Board | null> {
  if (API === null) return null;
  try {
    const res = await fetch(`${API}/api/board?b=${encodeURIComponent(boardId(tab))}${score ? `&score=${score}` : ''}`, { headers: { 'x-player': playerId } });
    if (!res.ok) return null;
    return (await res.json()) as Board;
  } catch {
    return null;
  }
}
