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
import { BUILD_ID, ESCAPE } from '../src/config';
import { escapeRule } from '../src/escape';
import { RunRecord } from '../src/game';
import { replay } from '../src/replay';
import { isoWeek, utcDay } from '../src/boards';
import { cleanName } from '../src/names';
import { isScript } from './bots';
import { saveError } from './errors';
import { poolCave } from './pool';
import { spend } from './quota';
import { groupRoute } from './groups';
import { wayRoute } from './way';
import { DayRow, Standing, dailyClosed, daysOfWeek, weekStandings } from './points';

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
// The Daily cave with a way out: everyone has the same cave, so nobody can pick an easy one by collecting tickets, and a skipped
// best run can still be sent some tries later (src/leaderboard.ts `skipped`).
const OPEN_ESCAPE = { player: 10, ip: 200 };
const SCORES_PER_IP_DAY = 1000; // shared Wi-Fi: ~30 players x ~30 runs
export const PLAYERS_PER_IP_DAY = 200; // different players from one connection (mobile operators put many phones behind one): a loop with a new id each time can add no more rows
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

// The week race: points from the daily boards, cached like the tops.
const weeks = new Map<string, { at: number; rows: Standing[] }>();
async function standingsOf(db: Db, week: string, now: number): Promise<Standing[]> {
  const c = weeks.get(week);
  if (c && now - c.at < 15_000) return c.rows;
  const days = daysOfWeek(week);
  const r = await db
    .prepare('SELECT board, player, name, score, at, dev FROM scores WHERE board >= ? AND board <= ? AND bot = 0')
    .bind(`daily:${days[0]}`, `daily:${days[6]}`)
    .all<DayRow>();
  const rows = weekStandings(r.results);
  if (weeks.size > 20) weeks.clear();
  weeks.set(week, { at: now, rows });
  return rows;
}
async function pointsBoard(env: Env, week: string, player: string | null, now: number) {
  const rows = await standingsOf(env.DB, week, now);
  const s = env.TICKET_SECRET;
  const mine = rows.find((r) => r.player === player);
  // Monday and Tuesday: last week's winner heads this week's list.
  const dow = (new Date(now).getUTCDay() + 6) % 7;
  const last = dow < 2 && week === isoWeek(now) ? (await standingsOf(env.DB, isoWeek(now - 7 * DAY_MS), now))[0] : undefined;
  return json({
    board: `points:${week}`,
    top: await Promise.all(rows.slice(0, 50).map(async (r) => ({ rank: r.rank, name: r.name, tag: await playerTag(r.player, s), score: r.points, days: r.days, me: r.player === player }))),
    me: mine ? { rank: mine.rank, score: mine.points, total: rows.length, days: mine.days, tag: await playerTag(mine.player, s) } : null,
    ...(last ? { last: { name: last.name, score: last.points } } : {}),
  });
}
/** The place a score not yet sent would get: the player's own row is left out, and an equal score sent earlier stays ahead. */
async function previewOf(db: Db, board: string, player: string, score: number) {
  const r = await db
    .prepare('SELECT COUNT(*) AS n, COALESCE(SUM(score >= ?), 0) AS above FROM scores WHERE board = ? AND bot = 0 AND player <> ?')
    .bind(score, board, player)
    .first<{ n: number; above: number }>();
  return { rank: (r?.above ?? 0) + 1, total: (r?.n ?? 0) + 1 };
}
/** The player just above on a board, and how many more points pass them. */
async function nextOf(db: Db, board: string, player: string) {
  const me = await db.prepare('SELECT score, at FROM scores WHERE board = ? AND player = ? AND bot = 0').bind(board, player).first<{ score: number; at: number }>();
  if (!me) return null;
  const above = await db
    .prepare('SELECT name, score FROM scores WHERE board = ? AND bot = 0 AND (score > ? OR (score = ? AND at < ?)) ORDER BY score ASC, at DESC LIMIT 1')
    .bind(board, me.score, me.score, me.at)
    .first<{ name: string; score: number }>();
  return above ? { name: above.name, gap: above.score - me.score + 1 } : null;
}

/** First UTC day whose Daily cave comes from the pool of checked caves (server/pool.ts); the day before keeps its cave. */
const POOL_FROM = ESCAPE.from < '2026-12-23' ? ESCAPE.from : '2026-12-23'; // the first day with a checked cave; earlier only in our own tests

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
    const ip = await ipHash(req, env.TICKET_SECRET);
    if (!(await spend(db, ip, 'ticket', now))) return json({ error: 'slow down' }, 429);
    const mode = url.searchParams.get('mode') === 'daily' ? 'daily' : 'endless';
    const day = mode === 'daily' ? utcDay(now) : null;
    const pooled = mode === 'daily' && day! >= POOL_FROM ? await poolCave(db, day!) : null;
    const seed = pooled?.seed ?? (mode === 'daily' ? await serverDailySeed(day!, env.TICKET_SECRET) : crypto.getRandomValues(new Uint32Array(1))[0]);
    const t: Ticket = { v: 2, p: player, mode, day, seed, iat: now, nonce: randomNonce(), build: BUILD_ID };
    const keepNewest = (col: 'player' | 'ip', n: number) =>
      db
        .prepare(
          `UPDATE issued SET void = 1 WHERE ${col} = ? AND mode = ? AND used_at IS NULL AND void = 0 AND nonce NOT IN
           (SELECT nonce FROM issued WHERE ${col} = ? AND mode = ? AND used_at IS NULL AND void = 0 ORDER BY at DESC LIMIT ${n})`,
        )
        .bind(col === 'player' ? player : ip, mode, col === 'player' ? player : ip, mode);
    await db.batch([
      db.prepare('INSERT INTO issued (nonce, player, ip, mode, at) VALUES (?,?,?,?,?)').bind(t.nonce, player, ip, mode, now),
      keepNewest('player', escapeRule(mode, day) ? OPEN_ESCAPE.player : OPEN_PER_PLAYER),
      keepNewest('ip', escapeRule(mode, day) ? OPEN_ESCAPE.ip : OPEN_PER_IP),
    ]);
    if (Math.random() < 0.01) await db.prepare('DELETE FROM issued WHERE at < ?').bind(now - 3 * TICKET_TTL_MS).run();
    // The score that makes a flight through this cave a quiet one (docs/three-modes-plan.md, section 1).
    const quiet = pooled && escapeRule('daily', day) ? Math.round((pooled.quiet * ESCAPE.quietShare + ESCAPE.bonus) / 10) * 10 : undefined;
    return json({ ticket: await signTicket(t, env.TICKET_SECRET), seed, mode, day, quiet, build: BUILD_ID });
  }

  if (url.pathname === '/api/board' && req.method === 'GET') {
    if (env.BOARD_LIMIT && !(await env.BOARD_LIMIT.limit({ key: ipOf(req) })).success) return json({ error: 'slow down' }, 429);
    const board = url.searchParams.get('b') ?? '';
    if (!/^(all|daily:\d{4}-\d{2}-\d{2}|(week|points):\d{4}-W\d{2})$/.test(board)) return json({ error: 'board' }, 400);
    const player = req.headers.get('x-player');
    if (board.startsWith('points:')) return pointsBoard(env, board.slice(7), validPlayer(player) ? player : null, now);
    const top = await topOf(db, board, now);
    const me = validPlayer(player) ? await rankOf(db, board, player, now) : null;
    const s = env.TICKET_SECRET;
    const shown = (rows: Top['rows']) => Promise.all(rows.map(async (r) => ({ name: r.name, tag: await playerTag(r.player, s), score: r.score, silence: r.silence, me: r.player === player })));
    return json({
      board,
      top: await shown(top.rows),
      bots: await shown(top.bots),
      me: me && validPlayer(player) ? { ...me, tag: await playerTag(player, s) } : null,
      // ?score=N: the place that score would get (the submit screen's line).
      ...(url.searchParams.has('score') && validPlayer(player) ? { preview: await previewOf(db, board, player, Number(url.searchParams.get('score')) || 0) } : {}),
    });
  }

  if (url.pathname === '/api/score' && req.method === 'POST') {
    if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY) return json({ error: 'too large' }, 413);
    if (env.SCORE_LIMIT && !(await env.SCORE_LIMIT.limit({ key: ipOf(req) })).success) return json({ error: 'slow down' }, 429);
    const text = await req.text();
    if (text.length > MAX_BODY) return json({ error: 'too large' }, 413);
    let body: { player?: unknown; by?: unknown; name?: unknown; ticket?: unknown; run?: RunRecord; dev?: unknown } | null;
    try {
      body = JSON.parse(text);
    } catch {
      return json({ error: 'bad json' }, 400);
    }
    if (!body || typeof body !== 'object') return json({ error: 'bad json' }, 400);
    const { player, run } = body;
    const name = cleanName(body.name);
    const dev = typeof body.dev === 'string' && /^[a-z0-9]{10,40}$/.test(body.dev) ? body.dev : '';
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
    // A daily run belongs to its ticket's day; that day's board closes a quarter of an hour after midnight (UTC).
    if (t.mode === 'daily' && dailyClosed(t.day!, now)) return json({ error: 'expired' }, 410);

    const row = await db.prepare('SELECT used_at, used_by, void FROM issued WHERE nonce = ?').bind(t.nonce).first<{ used_at: number | null; used_by: string | null; void: number }>();
    if (!row) return json({ error: 'ticket' }, 400);
    const boards = boardsFor(t);
    const ip = await ipHash(req, env.TICKET_SECRET);
    const bot = run.auto === true || (await isScript(db, { board: '', player, score: run.score, ticks: run.ticks, taps: JSON.stringify({ t: run.taps }), ip }, now)) ? 1 : 0;
    const done = async () => {
      const ranks: Record<string, unknown> = {};
      for (const b of boards) ranks[b] = await rankOf(db, b, player, now);
      // For the screen after submitting: who is next up, and in the Daily cave the week race.
      const next = bot ? null : await nextOf(db, boards[0], player);
      let points: { total: number; added: boolean } | undefined;
      if (!bot && t.mode === 'daily') {
        const dayStart = Date.parse(`${t.day}T00:00:00Z`);
        // "+10" only for the first run of that day this name has sent.
        const earlier = await db
          .prepare('SELECT COUNT(*) AS n FROM issued WHERE used_by = ? AND mode = ? AND at >= ? AND at < ? AND nonce <> ?')
          .bind(player, 'daily', dayStart, dayStart + DAY_MS, t.nonce)
          .first<{ n: number }>();
        const mine = (await standingsOf(db, isoWeek(dayStart), now)).find((r) => r.player === player);
        points = { total: mine?.points ?? 0, added: !earlier?.n };
      }
      return json({ ok: true, score: run.score, ranks, next, ...(points ? { points } : {}), ...(bot ? { bot: true } : {}), tag: await playerTag(player, env.TICKET_SECRET) });
    };
    if (row.used_at !== null) return row.used_by === player ? done() : json({ error: 'ticket used' }, 409); // a retry after a lost reply
    if (row.void) return json({ error: 'expired' }, 410);
    const today = await db
      .prepare('SELECT COUNT(*) AS n, COUNT(DISTINCT used_by) AS players, MAX(used_by = ?) AS known FROM issued WHERE ip = ? AND used_at > ?')
      .bind(player, ip, now - DAY_MS)
      .first<{ n: number; players: number; known: number | null }>();
    if ((today?.n ?? 0) >= SCORES_PER_IP_DAY || (!today?.known && (today?.players ?? 0) >= PLAYERS_PER_IP_DAY)) return json({ error: 'slow down' }, 429);

    // Replay first (no database writes yet), then spend the ticket and write the scores in one transaction:
    // a database error leaves the ticket unspent, so the run can be sent again.
    const r = replay(run);
    if (!r.ok) return json({ error: 'replay', reason: r.reason }, 422);
    const taps = JSON.stringify({ t: run.taps, u: run.unpauses });
    const mine = 'EXISTS (SELECT 1 FROM issued WHERE nonce = ? AND used_at = ? AND used_by = ?)';
    await db.batch([
      db.prepare('UPDATE issued SET used_at = ?, used_by = ? WHERE nonce = ? AND used_at IS NULL AND void = 0').bind(now, player, t.nonce),
      db.prepare(`UPDATE scores SET name = ? WHERE player = ? AND ${mine}`).bind(name, player, t.nonce, now, player),
      // A row from before device ids, on this run's boards: it now has one, even when the older score stays.
      ...boards.map((b) => db.prepare(`UPDATE scores SET dev = ? WHERE board = ? AND player = ? AND dev = '' AND ${mine}`).bind(dev, b, player, t.nonce, now, player)),
      ...boards.map((b) =>
        db
          .prepare(
            `INSERT INTO scores (board, player, name, score, silence, seed, ticks, taps, at, bot, dev) SELECT ?,?,?,?,?,?,?,?,?,?,? WHERE ${mine}
             ON CONFLICT (board, player) DO UPDATE SET score = excluded.score, silence = excluded.silence, seed = excluded.seed,
               ticks = excluded.ticks, taps = excluded.taps, at = excluded.at, name = excluded.name, bot = excluded.bot, dev = excluded.dev
             WHERE excluded.bot < scores.bot OR (excluded.bot = scores.bot AND excluded.score > scores.score)`,
          )
          .bind(b, player, name, r.score, r.silence, run.seed, r.ticks, taps, now, bot, dev, t.nonce, now, player),
      ),
    ]);
    const after = await db.prepare('SELECT used_at, used_by FROM issued WHERE nonce = ?').bind(t.nonce).first<{ used_at: number; used_by: string }>();
    if (!after || after.used_by !== player) return json({ error: 'ticket used' }, 409);
    for (const b of boards) await topOf(db, b, now, true);
    if (t.mode === 'daily') weeks.delete(isoWeek(Date.parse(`${t.day}T00:00:00Z`)));
    return done();
  }
  if (url.pathname === '/api/visit' && req.method === 'POST') {
    // A page was opened (?ran=1: its first run started). Only counted per day, so visits without a run can be seen.
    if (env.RUN_LIMIT && !(await env.RUN_LIMIT.limit({ key: ipOf(req) })).success) return json({ error: 'slow down' }, 429);
    if (!(await spend(db, await ipHash(req, env.TICKET_SECRET), 'visit', now))) return json({ error: 'slow down' }, 429);
    const ran = url.searchParams.get('ran') === '1' ? 1 : 0;
    await db
      .prepare('INSERT INTO visits (day, n, ran) VALUES (?,?,?) ON CONFLICT (day) DO UPDATE SET n = n + excluded.n, ran = ran + excluded.ran')
      .bind(utcDay(now), 1 - ran, ran)
      .run();
    return json({ ok: true });
  }
  if (url.pathname === '/api/error' && req.method === 'POST') {
    if (env.RUN_LIMIT && !(await env.RUN_LIMIT.limit({ key: ipOf(req) })).success) return json({ error: 'slow down' }, 429);
    const text = await req.text();
    if (text.length > 2000) return json({ error: 'too large' }, 413);
    if (!(await spend(db, await ipHash(req, env.TICKET_SECRET), 'error', now))) return json({ error: 'slow down' }, 429);
    try {
      return (await saveError(db, JSON.parse(text), now)) ? json({ ok: true }) : json({ error: 'error' }, 400);
    } catch (e) {
      if (e instanceof SyntaxError) return json({ error: 'bad json' }, 400);
      throw e;
    }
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
  if (url.pathname.startsWith('/api/way')) return wayRoute(req, env, now, url);
  if (url.pathname.startsWith('/api/group') || url.pathname.startsWith('/api/challenge')) return groupRoute(req, env, now, url);
  return json({ error: 'not found' }, 404);
}
