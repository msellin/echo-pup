// Leaderboard API: a plain Request -> Response handler over a D1-shaped SQL interface,
// so it runs on Cloudflare Workers (D1) and could run on Node (SQLite) with a small adapter.
import { BUILD_ID } from '../src/config';
import { RunRecord, dailySeed } from '../src/game';
import { replay } from '../src/replay';
import { isoWeek, utcDay } from '../src/boards';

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

const CORS = {
  'access-control-allow-origin': '*',
  'access-control-allow-methods': 'GET, POST, OPTIONS',
  'access-control-allow-headers': 'content-type',
};
const json = (body: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json', ...CORS, ...extra } });

export { utcDay, isoWeek };

const BAD = ['fuck', 'shit', 'cunt', 'nigg', 'fag', 'rape', 'hitler', 'nazi', 'whore', 'slut', 'dick', 'cock', 'pussy', 'kike', 'retard'];
export function cleanName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const n = raw.normalize('NFKC').replace(/\s+/g, ' ').trim();
  if (n.length < 2 || n.length > 14 || !/^[\p{L}\p{N} _.\-]+$/u.test(n)) return null;
  const flat = n.toLowerCase().replace(/[0@]/g, 'o').replace(/[1!|]/g, 'i').replace(/3/g, 'e').replace(/[4]/g, 'a').replace(/5/g, 's').replace(/[^a-z]/g, '');
  if (BAD.some((w) => flat.includes(w))) return null;
  return n;
}
const validPlayer = (p: unknown): p is string => typeof p === 'string' && /^[a-z0-9]{16,40}$/.test(p);

export function boardsFor(rec: RunRecord, now: number): string[] {
  return rec.mode === 'daily' ? [`daily:${rec.day}`] : [`week:${isoWeek(now)}`, 'all'];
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

export async function handle(req: Request, db: Db, now = Date.now()): Promise<Response> {
  const url = new URL(req.url);
  if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });

  if (url.pathname === '/api/board' && req.method === 'GET') {
    const board = url.searchParams.get('b') ?? '';
    if (!/^(all|daily:\d{4}-\d{2}-\d{2}|week:\d{4}-W\d{2})$/.test(board)) return json({ error: 'board' }, 400);
    const top = await db
      .prepare('SELECT name, score, silence, player FROM scores WHERE board = ? ORDER BY score DESC, at ASC LIMIT 50')
      .bind(board)
      .all<{ name: string; score: number; silence: number; player: string }>();
    const player = url.searchParams.get('p');
    const me = validPlayer(player) ? await rankOf(db, board, player) : null;
    return json(
      { board, top: top.results.map((r) => ({ name: r.name, score: r.score, silence: r.silence, me: r.player === player })), me },
      200,
      { 'cache-control': 'no-store' },
    );
  }

  if (url.pathname === '/api/score' && req.method === 'POST') {
    let body: { player?: unknown; name?: unknown; run?: RunRecord };
    try {
      const text = await req.text();
      if (text.length > 200_000) return json({ error: 'too large' }, 413);
      body = JSON.parse(text);
    } catch {
      return json({ error: 'bad json' }, 400);
    }
    const { player, run } = body;
    const name = cleanName(body.name);
    if (!validPlayer(player)) return json({ error: 'player' }, 400);
    if (!name) return json({ error: 'name' }, 400);
    if (!run || typeof run !== 'object') return json({ error: 'run' }, 400);
    if (run.build !== BUILD_ID) return json({ error: 'old version', build: BUILD_ID }, 409);
    if (run.mode === 'daily') {
      const ok = [utcDay(now), utcDay(now - 864e5)];
      if (!ok.includes(run.day ?? '') || run.seed !== dailySeed(run.day!)) return json({ error: 'daily' }, 400);
    } else if (run.mode !== 'endless') return json({ error: 'mode' }, 400);

    const r = replay(run);
    if (!r.ok) return json({ error: 'replay', reason: r.reason }, 422);

    const taps = JSON.stringify({ t: run.taps, u: run.unpauses });
    const boards = boardsFor(run, now);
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
    return json({ ok: true, score: r.score, ranks });
  }
  return json({ error: 'not found' }, 404);
}
