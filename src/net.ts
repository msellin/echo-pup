// Leaderboard client. API base is baked in at build time (PING_API); '' = same origin (Cloudflare Worker).
import { RunRecord } from './game';
import { BoardTab, boardId } from './boards';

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
export const setName = (n: string) => write('ping.name.v1', n);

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

// The best run not yet on the board (no name yet, or offline). Sent when possible.
const PENDING = 'ping.pending.v1';
const getPending = (): RunRecord[] => {
  try {
    const v = JSON.parse(read(PENDING) ?? '[]');
    return Array.isArray(v) ? v : [];
  } catch {
    return [];
  }
};
function keep(rec: RunRecord) {
  const key = (r: RunRecord) => `${r.mode}:${r.day ?? ''}`;
  const list = getPending().filter((r) => r.build === rec.build);
  const i = list.findIndex((r) => key(r) === key(rec));
  if (i < 0) list.push(rec);
  else if (rec.score > list[i].score) list[i] = rec;
  write(PENDING, JSON.stringify(list.slice(-4)));
}
function drop(rec: RunRecord) {
  write(PENDING, JSON.stringify(getPending().filter((r) => !(r.mode === rec.mode && r.day === rec.day && r.seed === rec.seed && r.ticks === rec.ticks))));
}

export async function submit(rec: RunRecord): Promise<SubmitResult> {
  if (API === null || rec.score <= 0) return { ok: false, error: 'off' };
  const name = getName();
  if (!name) {
    keep(rec);
    return { ok: false, error: 'noname' };
  }
  try {
    const res = await fetch(`${API}/api/score`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ player: playerId, name, run: rec }),
    });
    const j = (await res.json()) as SubmitResult & { error?: string };
    if (res.ok) {
      drop(rec);
      return { ok: true, ranks: j.ranks };
    }
    if (res.status >= 500) keep(rec);
    else drop(rec); // rejected for good (old version, bad name, failed replay)
    return { ok: false, error: j.error ?? String(res.status) };
  } catch {
    keep(rec);
    return { ok: false, error: 'offline' };
  }
}

/** Retry runs that could not be sent before (call on load and after a name is set). */
export async function flushPending(): Promise<SubmitResult | null> {
  let last: SubmitResult | null = null;
  for (const r of getPending()) last = await submit(r);
  return last;
}

export interface BoardRow {
  name: string;
  score: number;
  silence: number;
  me: boolean;
}
export async function fetchBoard(tab: BoardTab): Promise<{ top: BoardRow[]; me: Rank | null } | null> {
  if (API === null) return null;
  try {
    const res = await fetch(`${API}/api/board?b=${encodeURIComponent(boardId(tab))}&p=${playerId}`);
    if (!res.ok) return null;
    return (await res.json()) as { top: BoardRow[]; me: Rank | null };
  } catch {
    return null;
  }
}
