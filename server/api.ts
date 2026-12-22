// Leaderboard API: a plain Request -> Response handler over a D1-shaped SQL interface,
// so it runs on Cloudflare Workers (D1) and could run on Node (SQLite) with a small adapter.
//
// Anti-cheat in layers:
//  1. Seed tickets: the server picks the seed and signs {mode, day, seed, iat, nonce, build}. A score needs an unused
//     ticket, issued at least as long ago as the run lasted, less than 24 h ago. Stops seed shopping, instant offline
//     solving, one run posted under many ids, and re-posting an old run every week.
//  2. Replay: the server re-simulates the taps with the game's own code and stores only the score it computes.
//  3. Per-IP rate limits on tickets and scores.
// A patient bot that really plays can still score; review the top of the boards by hand (README: admin).
import { BUILD_ID } from '../src/config';
import { RunRecord, dailySeed } from '../src/game';
import { replay } from '../src/replay';
import { isoWeek, utcDay } from '../src/boards';
import { cleanName } from '../src/names';

export { utcDay, isoWeek };

export interface Stmt {
  bind(...v: unknown[]): Stmt;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  run(): Promise<unknown>;
}
export interface Db {
  prepare(sql: string): Stmt;
  batch(s: Stmt[]): Promise<unknown>;
}
export interface Limiter {
  limit(o: { key: string }): Promise<{ success: boolean }>;
}
export interface Env {
  DB: Db;
  TICKET_SECRET: string;
  TICKET_LIMIT?: Limiter;
  SCORE_LIMIT?: Limiter;
  RUN_LIMIT?: Limiter;
}

const TICKET_TTL_MS = 24 * 3600 * 1000;
const MAX_BODY = 100_000;

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type, x-player',
  'access-control-max-age': '86400',
};
const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...CORS, ...extra } });

const validPlayer = (p: unknown): p is string => typeof p === 'string' && /^[a-z0-9]{16,40}$/.test(p);

/** Short public tag per player, so two people with the same name can be told apart (not reversible to the id). */
export function playerTag(player: string): string {
  let h = 0x811c9dc5;
  for (let i = 0; i < player.length; i++) h = Math.imul(h ^ player.charCodeAt(i), 0x01000193);
  return ((h >>> 0) % 46656).toString(36).padStart(3, '0');
}

// --- Tickets ---------------------------------------------------------------
export interface Ticket {
  v: 1;
  mode: 'endless' | 'daily';
  day: string | null;
  seed: number;
  iat: number;
  nonce: string;
  build: string;
}
const enc = new TextEncoder();
const b64u = (b: ArrayBuffer | Uint8Array) =>
  btoa(String.fromCharCode(...new Uint8Array(b instanceof Uint8Array ? b : new Uint8Array(b))))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
const fromB64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const keys = new Map<string, Promise<CryptoKey>>();
const hmacKey = (secret: string) => {
  let k = keys.get(secret);
  if (!k) {
    k = crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign', 'verify']);
    keys.set(secret, k);
  }
  return k;
};
export async function signTicket(t: Ticket, secret: string): Promise<string> {
  const body = b64u(enc.encode(JSON.stringify(t)));
  const sig = await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(body));
  return `${body}.${b64u(sig)}`;
}
export async function readTicket(s: unknown, secret: string): Promise<Ticket | null> {
  if (typeof s !== 'string' || s.length > 600) return null;
  const [body, sig] = s.split('.');
  if (!body || !sig) return null;
  try {
    const ok = await crypto.subtle.verify('HMAC', await hmacKey(secret), fromB64u(sig), enc.encode(body));
    if (!ok) return null;
    return JSON.parse(new TextDecoder().decode(fromB64u(body))) as Ticket;
  } catch {
    return null;
  }
}
function randomNonce() {
  const b = new Uint8Array(12);
  crypto.getRandomValues(b);
  return b64u(b);
}

export function boardsFor(t: Ticket): string[] {
  return t.mode === 'daily' ? [`daily:${t.day}`] : [`week:${isoWeek(t.iat)}`, 'all'];
}

async function rankOf(db: Db, board: string, player: string) {
  const me = await db.prepare('SELECT score, at FROM scores WHERE board = ? AND player = ?').bind(board, player).first<{ score: number; at: number }>();
  if (!me) return null;
  const r = await db
    .prepare('SELECT COUNT(*) AS n FROM scores WHERE board = ? AND (score > ? OR (score = ? AND at < ?))')
    .bind(board, me.score, me.score, me.at)
    .first<{ n: number }>();
  const total = await db.prepare('SELECT COUNT(*) AS n FROM scores WHERE board = ?').bind(board).first<{ n: number }>();
  return { rank: (r?.n ?? 0) + 1, score: me.score, total: total?.n ?? 0 };
}

const ipOf = (req: Request) => req.headers.get('cf-connecting-ip') ?? 'local';

export async function handle(req: Request, env: Env, now = Date.now()): Promise<Response> {
  try {
    return await route(req, env, now);
  } catch (e) {
    return json({ error: 'server' }, 500);
  }
}

async function route(req: Request, env: Env, now: number): Promise<Response> {
  const url = new URL(req.url);
  const db = env.DB;
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

  if (url.pathname === '/api/ticket' && req.method === 'POST') {
    if (env.TICKET_LIMIT && !(await env.TICKET_LIMIT.limit({ key: ipOf(req) })).success) return json({ error: 'slow down' }, 429);
    const mode = url.searchParams.get('mode') === 'daily' ? 'daily' : 'endless';
    const day = mode === 'daily' ? utcDay(now) : null;
    const seed = mode === 'daily' ? dailySeed(day!) : crypto.getRandomValues(new Uint32Array(1))[0];
    const t: Ticket = { v: 1, mode, day, seed, iat: now, nonce: randomNonce(), build: BUILD_ID };
    return json({ ticket: await signTicket(t, env.TICKET_SECRET), seed, mode, day, build: BUILD_ID });
  }

  if (url.pathname === '/api/board' && req.method === 'GET') {
    const board = url.searchParams.get('b') ?? '';
    if (!/^(all|daily:\d{4}-\d{2}-\d{2}|week:\d{4}-W\d{2})$/.test(board)) return json({ error: 'board' }, 400);
    const top = await db
      .prepare('SELECT name, score, silence, player FROM scores WHERE board = ? ORDER BY score DESC, at ASC LIMIT 50')
      .bind(board)
      .all<{ name: string; score: number; silence: number; player: string }>();
    const player = req.headers.get('x-player');
    const me = validPlayer(player) ? await rankOf(db, board, player) : null;
    return json({
      board,
      top: top.results.map((r) => ({ name: r.name, tag: playerTag(r.player), score: r.score, silence: r.silence, me: r.player === player })),
      me: me && validPlayer(player) ? { ...me, tag: playerTag(player) } : null,
    });
  }

  if (url.pathname === '/api/score' && req.method === 'POST') {
    if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY) return json({ error: 'too large' }, 413);
    if (env.SCORE_LIMIT && !(await env.SCORE_LIMIT.limit({ key: ipOf(req) })).success) return json({ error: 'slow down' }, 429);
    const text = await req.text();
    if (text.length > MAX_BODY) return json({ error: 'too large' }, 413);
    let body: { player?: unknown; name?: unknown; ticket?: unknown; run?: RunRecord } | null;
    try {
      body = JSON.parse(text);
    } catch {
      return json({ error: 'bad json' }, 400);
    }
    if (!body || typeof body !== 'object') return json({ error: 'bad json' }, 400);
    const { player, run } = body;
    const name = cleanName(body.name);
    if (!validPlayer(player)) return json({ error: 'player' }, 400);
    if (!name) return json({ error: 'name' }, 400);
    if (!run || typeof run !== 'object') return json({ error: 'run' }, 400);
    if (run.build !== BUILD_ID) return json({ error: 'old version', build: BUILD_ID }, 409);

    const t = await readTicket(body.ticket, env.TICKET_SECRET);
    if (!t) return json({ error: 'ticket' }, 400);
    if (t.build !== BUILD_ID) return json({ error: 'old version', build: BUILD_ID }, 409);
    if (now - t.iat > TICKET_TTL_MS) return json({ error: 'expired' }, 410);
    if (run.seed !== t.seed || run.mode !== t.mode || (t.mode === 'daily' && run.day !== t.day)) return json({ error: 'ticket' }, 400);
    if (!Number.isInteger(run.ticks) || now - t.iat < (run.ticks * 1000) / 120 - 2000) return json({ error: 'too fast' }, 400);

    // Spend the ticket before the (expensive) replay, so one ticket can't be replayed in parallel.
    try {
      await db.prepare('INSERT INTO tickets (nonce, at) VALUES (?, ?)').bind(t.nonce, now).run();
    } catch {
      return json({ error: 'ticket used' }, 409);
    }
    if (Math.random() < 0.01) await db.prepare('DELETE FROM tickets WHERE at < ?').bind(now - 2 * TICKET_TTL_MS).run();

    const r = replay(run);
    if (!r.ok) return json({ error: 'replay', reason: r.reason }, 422);

    const taps = JSON.stringify({ t: run.taps, u: run.unpauses });
    const boards = boardsFor(t);
    await db.batch([
      db.prepare('UPDATE scores SET name = ? WHERE player = ?').bind(name, player),
      ...boards.map((b) =>
        db
          .prepare(
            `INSERT INTO scores (board, player, name, score, silence, seed, ticks, taps, at) VALUES (?,?,?,?,?,?,?,?,?)
             ON CONFLICT (board, player) DO UPDATE SET score = excluded.score, silence = excluded.silence, seed = excluded.seed,
               ticks = excluded.ticks, taps = excluded.taps, at = excluded.at, name = excluded.name
             WHERE excluded.score > scores.score`,
          )
          .bind(b, player, name, r.score, r.silence, run.seed, r.ticks, taps, now),
      ),
    ]);
    const ranks: Record<string, unknown> = {};
    for (const b of boards) ranks[b] = await rankOf(db, b, player);
    return json({ ok: true, score: r.score, ranks, tag: playerTag(player) });
  }
  if (url.pathname === '/api/run' && req.method === 'POST') {
    // Anonymous playtest stats. Sent as text/plain so sendBeacon works cross-origin (itch.io) without a preflight.
    if (Number(req.headers.get('content-length') ?? 0) > 8000) return json({ error: 'too large' }, 413);
    if (env.RUN_LIMIT && !(await env.RUN_LIMIT.limit({ key: ipOf(req) })).success) return json({ error: 'slow down' }, 429);
    const text = await req.text();
    if (text.length > 8000) return json({ error: 'too large' }, 413);
    let b: { player?: unknown; log?: Record<string, unknown> } | null;
    try {
      b = JSON.parse(text);
    } catch {
      return json({ error: 'bad json' }, 400);
    }
    const log = b?.log;
    if (!b || !validPlayer(b.player) || !log || typeof log !== 'object') return json({ error: 'run' }, 400);
    const session = typeof log.session === 'string' && /^[a-z0-9]{1,12}$/.test(log.session) ? log.session : null;
    const run = Number.isInteger(log.run) && (log.run as number) > 0 && (log.run as number) < 1e6 ? (log.run as number) : null;
    const build = typeof log.build === 'string' && /^[\w.-]{1,20}$/.test(log.build) ? log.build : null;
    if (!session || !run || !build) return json({ error: 'run' }, 400);
    const name = cleanName((b as { name?: unknown }).name) ?? null;
    await db
      .prepare(
        `INSERT INTO runs (player, session, run, build, name, at, data) VALUES (?,?,?,?,?,?,?)
         ON CONFLICT (player, session, run) DO UPDATE SET data = excluded.data, name = excluded.name`,
      )
      .bind(b.player, session, run, build, name, now, JSON.stringify(log))
      .run();
    return json({ ok: true });
  }
  return json({ error: 'not found' }, 404);
}
