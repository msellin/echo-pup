// Leaderboard client. API base is baked in at build time (PING_API); '' = same origin (Cloudflare Worker).
import { BUILD_ID } from './config';
import { RunRecord } from './game';
import { Mode } from './stats';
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
export const playerId = (() => {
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
export const clearName = () => write('ping.name.v1', null);

// --- Seed tickets: the server picks each ranked run's seed. One is fetched ahead, so restarts stay instant. ---
interface Held {
  ticket: string;
  seed: number;
  day: string | null;
  at: number;
}
const held: Partial<Record<Mode, Held>> = {};
const inflight: Partial<Record<Mode, Promise<void>>> = {};
const TICKET_MAX_AGE = 12 * 3600 * 1000; // server accepts 24 h; keep margin for the run itself

export function prefetchTicket(mode: Mode): Promise<void> {
  if (API === null) return Promise.resolve();
  const h = held[mode];
  if (h && Date.now() - h.at < TICKET_MAX_AGE) return Promise.resolve();
  if (inflight[mode]) return inflight[mode]!;
  const p = (async () => {
    try {
      const res = await fetch(`${API}/api/ticket?mode=${mode}`, { method: 'POST' });
      if (!res.ok) return;
      const j = (await res.json()) as { ticket: string; seed: number; day: string | null; build: string };
      if (j.build !== BUILD_ID) {
        outdated = true;
        return;
      }
      held[mode] = { ticket: j.ticket, seed: j.seed, day: j.day, at: Date.now() };
    } catch {
      /* offline: the next run is unranked */
    } finally {
      delete inflight[mode];
    }
  })();
  inflight[mode] = p;
  return p;
}

/** Hand the held ticket to a starting run (each ticket is good for one score), and fetch the next one. */
export function takeTicket(mode: Mode): { seed: number; ticket: string; day: string | null } | null {
  const h = held[mode];
  delete held[mode];
  void prefetchTicket(mode);
  if (!h || Date.now() - h.at > TICKET_MAX_AGE) return null;
  if (mode === 'daily' && h.day !== new Date().toISOString().slice(0, 10)) return null; // yesterday's daily
  return { seed: h.seed, ticket: h.ticket, day: h.day };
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
}

// Runs not on the board yet (no name, offline, rate-limited). Sent when possible; never dropped for a name problem.
const PENDING = 'ping.pending.v2';
const getPending = (): RunRecord[] => {
  try {
    const v = JSON.parse(read(PENDING) ?? '[]');
    return Array.isArray(v) ? v.filter((r) => r && r.build === BUILD_ID && r.ticket) : [];
  } catch {
    return [];
  }
};
const same = (a: RunRecord, b: RunRecord) => a.ticket === b.ticket;
function keep(rec: RunRecord) {
  const list = getPending().filter((r) => !same(r, rec));
  list.push(rec);
  list.sort((a, b) => b.score - a.score);
  write(PENDING, JSON.stringify(list.slice(0, 5))); // the 5 best unsent runs
}
function drop(rec: RunRecord) {
  write(PENDING, JSON.stringify(getPending().filter((r) => !same(r, rec))));
}

export async function submit(rec: RunRecord): Promise<SubmitResult> {
  if (API === null) return { ok: false, error: 'off' };
  if (outdated) return { ok: false, error: 'old version' };
  if (!rec.ticket || rec.score <= 0) return { ok: false, error: 'unranked' };
  const name = getName();
  if (!name) {
    keep(rec);
    return { ok: false, error: 'noname' };
  }
  try {
    const res = await fetch(`${API}/api/score`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ player: playerId, name, ticket: rec.ticket, run: rec }),
    });
    let j: SubmitResult & { error?: string } = { ok: false };
    try {
      j = await res.json();
    } catch {
      /* non-JSON error page */
    }
    if (res.ok) {
      drop(rec);
      return { ok: true, ranks: j.ranks };
    }
    const err = j.error ?? String(res.status);
    if (err === 'name') {
      clearName(); // the server refused it: ask again, keep the run
      keep(rec);
    } else if (err === 'old version') {
      outdated = true;
      drop(rec);
    } else if (res.status >= 500 || res.status === 429) keep(rec);
    else drop(rec); // refused for good: used/expired ticket or failed replay
    return { ok: false, error: err };
  } catch {
    keep(rec);
    return { ok: false, error: 'offline' };
  }
}

/** Retry runs that could not be sent before (on load and after a name is set). Returns the best result. */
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
  score: number;
  silence: number;
  me: boolean;
}
export async function fetchBoard(tab: BoardTab): Promise<{ top: BoardRow[]; me: (Rank & { tag: string }) | null } | null> {
  if (API === null) return null;
  try {
    const res = await fetch(`${API}/api/board?b=${encodeURIComponent(boardId(tab))}`, { headers: { 'x-player': playerId } });
    if (!res.ok) return null;
    return (await res.json()) as { top: BoardRow[]; me: (Rank & { tag: string }) | null };
  } catch {
    return null;
  }
}
