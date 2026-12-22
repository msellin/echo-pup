// Leaderboard API: a plain Request -> Response handler over a D1-shaped SQL interface,
// so it runs on Cloudflare Workers (D1) and could run on Node (SQLite) with a small adapter.
//
// Anti-cheat in layers:
//  1. Seed tickets: the server picks the seed, signs {player, mode, day, seed, iat, nonce, build} and records the
//     ticket. A score needs that player's unused ticket, issued at least as long ago as the run lasted, < 24 h ago.
//     Only the newest 3 open tickets per player and 8 per IP (per mode) stay valid, so few can be solved in parallel.
//  2. Replay: the server re-simulates the taps with the game's own code and stores only the score it computes.
//  3. Per-IP rate limits, and at most 1000 accepted scores per IP per day (shared networks).
// NOT prevented: someone who waits out a ticket's run length can solve that cave offline. Review the top by hand.
import { BUILD_ID } from '../src/config';
import { RunRecord } from '../src/game';
import { replay } from '../src/replay';
import { isoWeek, utcDay } from '../src/boards';
import { cleanName } from '../src/names';
import { groupRoute } from './groups';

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
  BOARD_LIMIT?: Limiter;
  GROUP_LIMIT?: Limiter;
  /** Static files (dist/): the Worker serves /g/* and /c/* pages from index.html with per-link Open Graph tags. */
  ASSETS?: { fetch(req: Request): Promise<Response> };
}

const TICKET_TTL_MS = 24 * 3600 * 1000;
const OPEN_PER_PLAYER = 3; // per mode: the run being played, the next one fetched ahead, one spare (second tab)
const OPEN_PER_IP = 64; // per mode; a gym or office shares one IP (owner 2026-12-22: 8 dropped honest scores from ~5 phones)
const SCORES_PER_IP_DAY = 1000; // shared Wi-Fi: ~30 players x ~30 runs
const RUNLOG_PER_IP_DAY = 400;
const DAY_MS = 864e5;
const MAX_BODY = 100_000;

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type, x-player, x-admin',
  'access-control-max-age': '86400',
};
export const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', ...CORS, ...extra } });

export const validPlayer = (p: unknown): p is string => typeof p === 'string' && /^[a-z0-9]{16,40}$/.test(p);


// --- Tickets ---------------------------------------------------------------
export interface Ticket {
  v: 2;
  p: string; // player the ticket was issued to
  mode: 'endless' | 'daily';
  day: string | null;
  seed: number;
  iat: number;
  nonce: string;
  build: string;
}
const enc = new TextEncoder();
export const b64u = (b: ArrayBuffer | Uint8Array) =>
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
export async function mac(secret: string, msg: string): Promise<Uint8Array> {
  return new Uint8Array(await crypto.subtle.sign('HMAC', await hmacKey(secret), enc.encode(msg)));
}
/** Public tag per player (6 chars, keyed with the server secret, so a look-alike tag can't be searched for offline). */
const tags = new Map<string, string>();
export async function playerTag(player: string, secret: string): Promise<string> {
  let t = tags.get(player);
  if (!t) {
    const b = await mac(secret, 'tag:' + player);
    t = (((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0).toString(36).padStart(6, '0').slice(-6);
    if (tags.size > 5000) tags.clear();
    tags.set(player, t);
  }
  return t;
}
/** The daily cave's seed: keyed with the server secret so nobody can solve tomorrow's cave in advance. */
export async function serverDailySeed(day: string, secret: string): Promise<number> {
  const b = await mac(secret, 'daily:' + day);
  return ((b[0] << 24) | (b[1] << 16) | (b[2] << 8) | b[3]) >>> 0;
}
export const ipHash = async (req: Request, secret: string) => b64u((await mac(secret, 'ip:' + ipOf(req))).slice(0, 9));
function randomNonce() {
  const b = new Uint8Array(12);
  crypto.getRandomValues(b);
  return b64u(b);
}

export function boardsFor(t: Ticket): string[] {
  return t.mode === 'daily' ? [`daily:${t.day}`] : [`week:${isoWeek(t.iat)}`, 'all'];
}

// Board tops are cached per Worker instance for 15 s: a leaderboard doesn't need second-by-second freshness.
interface Top {
  at: number;
  rows: { name: string; score: number; silence: number; player: string }[];
  bots: Top['rows']; // played by a script: shown after everyone else, without a rank
  total: number;
}
const tops = new Map<string, Top>();
async function topOf(db: Db, board: string, now: number, fresh = false): Promise<Top> {
  const c = tops.get(board);
  if (c && !fresh && now - c.at < 15_000) return c;
  const rows = await db
    .prepare('SELECT name, score, silence, player FROM scores WHERE board = ? AND bot = 0 ORDER BY score DESC, at ASC LIMIT 50')
    .bind(board)
    .all<Top['rows'][number]>();
  const bots = await db
    .prepare('SELECT name, score, silence, player FROM scores WHERE board = ? AND bot = 1 ORDER BY score DESC, at ASC LIMIT 5')
    .bind(board)
    .all<Top['rows'][number]>();
  const total = await db.prepare('SELECT COUNT(*) AS n FROM scores WHERE board = ? AND bot = 0').bind(board).first<{ n: number }>();
  const t = { at: now, rows: rows.results, bots: bots.results, total: total?.n ?? 0 };
  if (tops.size > 200) tops.clear();
  tops.set(board, t);
  return t;
}
async function rankOf(db: Db, board: string, player: string, now: number) {
  const me = await db.prepare('SELECT score, at FROM scores WHERE board = ? AND player = ? AND bot = 0').bind(board, player).first<{ score: number; at: number }>();
  if (!me) return null;
  const r = await db
    .prepare('SELECT COUNT(*) AS n FROM scores WHERE board = ? AND bot = 0 AND (score > ? OR (score = ? AND at < ?))')
    .bind(board, me.score, me.score, me.at)
    .first<{ n: number }>();
  const rank = (r?.n ?? 0) + 1;
  return { rank, score: me.score, total: Math.max(rank, (await topOf(db, board, now)).total) };
}

/** Do the play stats of this very run name an input no browser uses? Covers pages that were already open, and scripts that
 *  send their taps with a made-up pointer type. Matched by connection, score and length, not by player: a bot can take its
 *  ticket, play and submit under three different names (2026-12-22, "KaiAI"). */
async function scriptedRun(db: Db, ip: string, run: RunRecord, now: number) {
  const r = await db
    .prepare(
      `SELECT 1 AS n FROM runlog WHERE ip = ? AND at > ? AND json_extract(data, '$.score') = ? AND abs(json_extract(data, '$.durS') - ?) < 0.3
       AND json_extract(data, '$.input') NOT IN ('touch', 'mouse', 'pen', 'keyboard', 'pointer') LIMIT 1`,
    )
    .bind(ip, now - DAY_MS, run.score, run.ticks / 120)
    .first<{ n: number }>();
  return !!r;
}

export const ipOf = (req: Request) => req.headers.get('cf-connecting-ip') ?? 'local';

export async function handle(req: Request, env: Env, now = Date.now()): Promise<Response> {
  try {
    return await route(req, env, now);
  } catch {
    return json({ error: 'server' }, 503); // the client keeps the run and retries later
  }
}

async function route(req: Request, env: Env, now: number): Promise<Response> {
  const url = new URL(req.url);
  const db = env.DB;
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

  if (url.pathname === '/api/ticket' && req.method === 'POST') {
    if (env.TICKET_LIMIT && !(await env.TICKET_LIMIT.limit({ key: ipOf(req) })).success) return json({ error: 'slow down' }, 429);
    const player = req.headers.get('x-player');
    if (!validPlayer(player)) return json({ error: 'player' }, 400);
    const mode = url.searchParams.get('mode') === 'daily' ? 'daily' : 'endless';
    const day = mode === 'daily' ? utcDay(now) : null;
    const seed = mode === 'daily' ? await serverDailySeed(day!, env.TICKET_SECRET) : crypto.getRandomValues(new Uint32Array(1))[0];
    const t: Ticket = { v: 2, p: player, mode, day, seed, iat: now, nonce: randomNonce(), build: BUILD_ID };
    const ip = await ipHash(req, env.TICKET_SECRET);
    const keepNewest = (col: 'player' | 'ip', n: number) =>
      db
        .prepare(
          `UPDATE issued SET void = 1 WHERE ${col} = ? AND mode = ? AND used_at IS NULL AND void = 0 AND nonce NOT IN
           (SELECT nonce FROM issued WHERE ${col} = ? AND mode = ? AND used_at IS NULL AND void = 0 ORDER BY at DESC LIMIT ${n})`,
        )
        .bind(col === 'player' ? player : ip, mode, col === 'player' ? player : ip, mode);
    await db.batch([
      db.prepare('INSERT INTO issued (nonce, player, ip, mode, at) VALUES (?,?,?,?,?)').bind(t.nonce, player, ip, mode, now),
      keepNewest('player', OPEN_PER_PLAYER),
      keepNewest('ip', OPEN_PER_IP),
    ]);
    if (Math.random() < 0.01) await db.prepare('DELETE FROM issued WHERE at < ?').bind(now - 3 * TICKET_TTL_MS).run();
    return json({ ticket: await signTicket(t, env.TICKET_SECRET), seed, mode, day, build: BUILD_ID });
  }

  if (url.pathname === '/api/board' && req.method === 'GET') {
    if (env.BOARD_LIMIT && !(await env.BOARD_LIMIT.limit({ key: ipOf(req) })).success) return json({ error: 'slow down' }, 429);
    const board = url.searchParams.get('b') ?? '';
    if (!/^(all|daily:\d{4}-\d{2}-\d{2}|week:\d{4}-W\d{2})$/.test(board)) return json({ error: 'board' }, 400);
    const top = await topOf(db, board, now);
    const player = req.headers.get('x-player');
    const me = validPlayer(player) ? await rankOf(db, board, player, now) : null;
    const s = env.TICKET_SECRET;
    const shown = (rows: Top['rows']) => Promise.all(rows.map(async (r) => ({ name: r.name, tag: await playerTag(r.player, s), score: r.score, silence: r.silence, me: r.player === player })));
    return json({
      board,
      top: await shown(top.rows),
      bots: await shown(top.bots),
      me: me && validPlayer(player) ? { ...me, tag: await playerTag(player, s) } : null,
    });
  }

  if (url.pathname === '/api/score' && req.method === 'POST') {
    if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY) return json({ error: 'too large' }, 413);
    if (env.SCORE_LIMIT && !(await env.SCORE_LIMIT.limit({ key: ipOf(req) })).success) return json({ error: 'slow down' }, 429);
    const text = await req.text();
    if (text.length > MAX_BODY) return json({ error: 'too large' }, 413);
    let body: { player?: unknown; by?: unknown; name?: unknown; ticket?: unknown; run?: RunRecord } | null;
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
    if (!t || t.v !== 2) return json({ error: 'ticket' }, 400);
    if (t.build !== BUILD_ID) return json({ error: 'old version', build: BUILD_ID }, 409);
    // One device can hold several names, each its own player (arcade style, src/net.ts useName): `by` is the player the
    // ticket was issued to, `player` the one the score goes to. Still one score per ticket.
    if (t.p !== (body.by ?? player)) return json({ error: 'ticket' }, 400);
    if (now - t.iat > TICKET_TTL_MS) return json({ error: 'expired' }, 410);
    if (run.seed !== t.seed || run.mode !== t.mode || (t.mode === 'daily' && run.day !== t.day)) return json({ error: 'ticket' }, 400);
    if (!Number.isInteger(run.ticks) || run.ticks < 0) return json({ error: 'run' }, 400);
    const runMs = (run.ticks * 1000) / 120;
    if (now - t.iat < runMs - 2000) return json({ error: 'too fast' }, 400);
    // A daily run must have started before that day ended (UTC), so yesterday's board closes at midnight.
    if (t.mode === 'daily' && now - runMs > Date.parse(`${t.day}T00:00:00Z`) + DAY_MS + 60_000) return json({ error: 'expired' }, 410);

    const row = await db.prepare('SELECT used_at, used_by, void FROM issued WHERE nonce = ?').bind(t.nonce).first<{ used_at: number | null; used_by: string | null; void: number }>();
    if (!row) return json({ error: 'ticket' }, 400);
    const boards = boardsFor(t);
    const ip = await ipHash(req, env.TICKET_SECRET);
    const bot = run.auto === true || (await scriptedRun(db, ip, run, now)) ? 1 : 0;
    const done = async () => {
      const ranks: Record<string, unknown> = {};
      for (const b of boards) ranks[b] = await rankOf(db, b, player, now);
      return json({ ok: true, score: run.score, ranks, ...(bot ? { bot: true } : {}), tag: await playerTag(player, env.TICKET_SECRET) });
    };
    if (row.used_at !== null) return row.used_by === player ? done() : json({ error: 'ticket used' }, 409); // a retry after a lost reply
    if (row.void) return json({ error: 'expired' }, 410);
    const today = await db.prepare('SELECT COUNT(*) AS n FROM issued WHERE ip = ? AND used_at > ?').bind(ip, now - DAY_MS).first<{ n: number }>();
    if ((today?.n ?? 0) >= SCORES_PER_IP_DAY) return json({ error: 'slow down' }, 429);

    // Replay first (no database writes yet), then spend the ticket and write the scores in one transaction:
    // a database error leaves the ticket unspent, so the run can be sent again.
    const r = replay(run);
    if (!r.ok) return json({ error: 'replay', reason: r.reason }, 422);
    const taps = JSON.stringify({ t: run.taps, u: run.unpauses });
    const mine = 'EXISTS (SELECT 1 FROM issued WHERE nonce = ? AND used_at = ? AND used_by = ?)';
    await db.batch([
      db.prepare('UPDATE issued SET used_at = ?, used_by = ? WHERE nonce = ? AND used_at IS NULL AND void = 0').bind(now, player, t.nonce),
      db.prepare(`UPDATE scores SET name = ? WHERE player = ? AND ${mine}`).bind(name, player, t.nonce, now, player),
      ...boards.map((b) =>
        db
          .prepare(
            `INSERT INTO scores (board, player, name, score, silence, seed, ticks, taps, at, bot) SELECT ?,?,?,?,?,?,?,?,?,? WHERE ${mine}
             ON CONFLICT (board, player) DO UPDATE SET score = excluded.score, silence = excluded.silence, seed = excluded.seed,
               ticks = excluded.ticks, taps = excluded.taps, at = excluded.at, name = excluded.name, bot = excluded.bot
             WHERE excluded.bot < scores.bot OR (excluded.bot = scores.bot AND excluded.score > scores.score)`,
          )
          .bind(b, player, name, r.score, r.silence, run.seed, r.ticks, taps, now, bot, t.nonce, now, player),
      ),
    ]);
    const after = await db.prepare('SELECT used_at, used_by FROM issued WHERE nonce = ?').bind(t.nonce).first<{ used_at: number; used_by: string }>();
    if (!after || after.used_by !== player) return json({ error: 'ticket used' }, 409);
    for (const b of boards) await topOf(db, b, now, true);
    return done();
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
    const ip = await ipHash(req, env.TICKET_SECRET);
    const n = await db.prepare('SELECT COUNT(*) AS n FROM runlog WHERE ip = ? AND at > ?').bind(ip, now - DAY_MS).first<{ n: number }>();
    if ((n?.n ?? 0) >= RUNLOG_PER_IP_DAY) return json({ error: 'slow down' }, 429);
    await db
      .prepare(
        `INSERT INTO runlog (player, session, run, build, name, ip, at, data) VALUES (?,?,?,?,?,?,?,?)
         ON CONFLICT (player, session, run) DO UPDATE SET data = excluded.data, name = excluded.name`,
      )
      .bind(b.player, session, run, build, name, ip, now, JSON.stringify(log))
      .run();
    if (Math.random() < 0.01) await db.prepare('DELETE FROM runlog WHERE at < ?').bind(now - 30 * DAY_MS).run();
    return json({ ok: true });
  }
  if (url.pathname.startsWith('/api/group') || url.pathname.startsWith('/api/challenge')) return groupRoute(req, env, now, url);
  return json({ error: 'not found' }, 404);
}
