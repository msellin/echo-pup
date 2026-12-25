// Group boards and challenge links. No accounts: a group is a random join code plus a separate admin secret; members
// are anonymous player ids with a chosen name. Scores come from the existing, server-verified `scores` table:
// groups only filter it by player id. Tables: server/migrations/0001_groups.sql.
//
//   POST /api/group                    {name}            -> {code, admin, name}   (create; x-player not needed)
//   GET  /api/group/<code>             [x-player, x-admin] -> the board (today + week points)
//   POST /api/group/<code>/join        x-player, {name}  -> {ok, code, name}     (leaves any other group)
//   POST /api/group/leave              x-player          -> {ok}
//   POST /api/group/<code>/admin       {secret, name?, hide?: {tag, hidden}} -> {ok}
//   POST /api/challenge                x-player          -> {id, name, score, day}  (today's best daily score)
//   GET  /api/challenge/<id>                             -> {name, score, day, open}
import { cleanGroupName, cleanName } from '../src/names';
import { readWayLink } from './way';
import { Db, Env, b64u, ipHash, ipOf, isoWeek, json, mac, playerTag, utcDay, validPlayer } from './api';

const DAY_MS = 864e5;
const CODE_ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789'; // 31 letters, no 0/o/1/l/i look-alikes
const CODE_LEN = 14; // 31^14 ≈ 2^69
export const CODE_RE = /^[a-hjkmnp-z2-9]{14}$/;
const SECRET_RE = /^[A-Za-z0-9_-]{22}$/; // 16 random bytes, base64url
const GROUPS_PER_IP_DAY = 5;
const JOINS_PER_IP_DAY = 40;
const MEMBERS_MAX = 1000;
const MAX_BODY = 2000;

function randomCode(): string {
  let out = '';
  while (out.length < CODE_LEN) {
    for (const b of crypto.getRandomValues(new Uint8Array(24))) {
      if (b < 248 && out.length < CODE_LEN) out += CODE_ALPHABET[b % 31]; // 248 = 8 * 31: no modulo bias
    }
  }
  return out;
}
const randomSecret = () => b64u(crypto.getRandomValues(new Uint8Array(16)));
async function sha256Hex(s: string) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s)));
  return Array.from(d, (x) => x.toString(16).padStart(2, '0')).join('');
}
function sameText(a: string, b: string) {
  if (a.length !== b.length) return false;
  let d = 0;
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
async function readBody(req: Request): Promise<Record<string, unknown> | null> {
  if (Number(req.headers.get('content-length') ?? 0) > MAX_BODY) return null;
  const text = await req.text();
  if (text.length > MAX_BODY) return null;
  try {
    const b = JSON.parse(text);
    return b && typeof b === 'object' && !Array.isArray(b) ? b : null;
  } catch {
    return null;
  }
}
const limited = async (env: Env, req: Request) => !!env.GROUP_LIMIT && !(await env.GROUP_LIMIT.limit({ key: ipOf(req) })).success;

export async function groupName(db: Db, code: string): Promise<string | null> {
  if (!CODE_RE.test(code)) return null;
  const g = await db.prepare('SELECT name FROM groups WHERE code = ?').bind(code).first<{ name: string }>();
  return g?.name ?? null;
}

// --- Challenge ids: signed, stateless "<name> flew <score> in the <day> cave". --------------------------------------
export interface Challenge {
  day: string;
  score: number;
  name: string;
}
const enc = new TextEncoder();
const fromB64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
export async function challengeId(c: Challenge, secret: string) {
  const body = b64u(enc.encode(`${c.day}|${c.score}|${c.name}`));
  return `${body}.${b64u((await mac(secret, 'challenge:' + body)).slice(0, 9))}`;
}
export async function readChallenge(id: string, secret: string): Promise<Challenge | null> {
  if (!/^[A-Za-z0-9_-]{10,120}\.[A-Za-z0-9_-]{12}$/.test(id)) return null;
  const [body, sig] = id.split('.');
  if (!sameText(b64u((await mac(secret, 'challenge:' + body)).slice(0, 9)), sig)) return null;
  try {
    const m = /^(\d{4}-\d{2}-\d{2})\|(\d{1,9})\|(.+)$/.exec(new TextDecoder().decode(fromB64u(body)));
    const name = m && cleanName(m[3]);
    return m && name ? { day: m[1], score: Number(m[2]), name } : null;
  } catch {
    return null;
  }
}

// --- Board ------------------------------------------------------------------------------------------------------
interface Member {
  player: string;
  name: string;
  hidden: number;
}
interface ScoreRow {
  board: string;
  player: string;
  name: string;
  score: number;
  at: number;
}
/** Mon..today of the current ISO week, as YYYY-MM-DD. */
export function weekDays(now: number): string[] {
  const start = Date.parse(utcDay(now) + 'T00:00:00Z');
  const dow = (new Date(start).getUTCDay() + 6) % 7; // Mon = 0
  return Array.from({ length: dow + 1 }, (_, i) => utcDay(start - (dow - i) * DAY_MS));
}
/** Week points: 1 per day played, plus 3/2/1 for that day's top three in the group. */
export function weekPoints(rows: ScoreRow[], days: string[]) {
  const pts = new Map<string, { points: number; days: number }>();
  for (const d of days) {
    const day = rows.filter((r) => r.board === `daily:${d}`).sort((a, b) => b.score - a.score || a.at - b.at);
    day.forEach((r, i) => {
      const p = pts.get(r.player) ?? { points: 0, days: 0 };
      p.points += 1 + (i < 3 ? 3 - i : 0);
      p.days++;
      pts.set(r.player, p);
    });
  }
  return pts;
}

async function board(env: Env, code: string, player: string | null, admin: boolean, now: number) {
  const db = env.DB;
  const g = await db.prepare('SELECT name FROM groups WHERE code = ?').bind(code).first<{ name: string }>();
  if (!g) return null;
  const all = (await db.prepare('SELECT player, name, hidden FROM group_members WHERE grp = ?').bind(code).all<Member>()).results;
  const shown = all.filter((m) => !m.hidden);
  const showSet = new Set(shown.map((m) => m.player));
  const days = weekDays(now);
  const today = days[days.length - 1];
  const dayStart = Date.parse(today + 'T00:00:00Z');
  const scores = (
    await db
      .prepare(
        `SELECT s.board, s.player, s.name, s.score, s.at FROM scores s JOIN group_members m ON m.player = s.player
         WHERE m.grp = ? AND s.bot = 0 AND s.board IN (${days.map(() => '?').join(',')})`,
      )
      .bind(code, ...days.map((d) => `daily:${d}`))
      .all<ScoreRow>()
  ).results;
  // "try 4": scored daily runs today (each spends one ticket). Only runs sent with a name are counted.
  const tries = new Map(
    (
      await db
        .prepare(
          `SELECT i.player AS player, COUNT(*) AS n FROM issued i JOIN group_members m ON m.player = i.player
           WHERE m.grp = ? AND i.mode = 'daily' AND i.at >= ? AND i.used_at IS NOT NULL GROUP BY i.player`,
        )
        .bind(code, dayStart)
        .all<{ player: string; n: number }>()
    ).results.map((r) => [r.player, r.n]),
  );
  const s = env.TICKET_SECRET;
  const latest = new Map<string, ScoreRow>();
  for (const r of scores) if (!latest.has(r.player) || latest.get(r.player)!.at < r.at) latest.set(r.player, r);
  const nameOf = (p: string) => latest.get(p)?.name ?? all.find((m) => m.player === p)?.name ?? '?';
  const visible = scores.filter((r) => showSet.has(r.player));
  const todayRows = visible.filter((r) => r.board === `daily:${today}`).sort((a, b) => b.score - a.score || a.at - b.at);
  const pts = weekPoints(visible, days);
  const week = [...pts.entries()]
    .map(([p, v]) => ({ p, ...v }))
    .sort((a, b) => b.points - a.points || b.days - a.days || nameOf(a.p).localeCompare(nameOf(b.p)));
  const me = player ? all.find((m) => m.player === player) : undefined;
  return {
    code,
    name: g.name,
    day: today,
    week: isoWeek(now),
    members: shown.length,
    played: todayRows.length,
    member: !!me,
    admin,
    today: await Promise.all(
      todayRows.map(async (r) => ({ name: r.name, tag: await playerTag(r.player, s), score: r.score, tries: tries.get(r.player) ?? 1, me: r.player === player })),
    ),
    points: await Promise.all(week.map(async (w) => ({ name: nameOf(w.p), tag: await playerTag(w.p, s), points: w.points, days: w.days, me: w.p === player }))),
    // Only the admin sees who is hidden (to undo a mistake). Tags, never player ids.
    hidden: admin ? await Promise.all(all.filter((m) => m.hidden).map(async (m) => ({ name: m.name, tag: await playerTag(m.player, s) }))) : undefined,
  };
}

async function isAdmin(db: Db, code: string, secret: unknown) {
  if (typeof secret !== 'string' || !SECRET_RE.test(secret)) return false;
  const g = await db.prepare('SELECT admin_hash FROM groups WHERE code = ?').bind(code).first<{ admin_hash: string }>();
  return !!g && sameText(g.admin_hash, await sha256Hex(secret));
}

export async function groupRoute(req: Request, env: Env, now: number, url: URL): Promise<Response> {
  const db = env.DB;
  const path = url.pathname.replace(/\/+$/, '');
  const player = req.headers.get('x-player');

  if (path === '/api/group' && req.method === 'POST') {
    if (await limited(env, req)) return json({ error: 'slow down' }, 429);
    const body = await readBody(req);
    if (!body) return json({ error: 'bad json' }, 400);
    const name = cleanGroupName(body.name);
    if (!name) return json({ error: 'name' }, 400);
    const ip = await ipHash(req, env.TICKET_SECRET);
    const n = await db.prepare('SELECT COUNT(*) AS n FROM groups WHERE ip = ? AND at > ?').bind(ip, now - DAY_MS).first<{ n: number }>();
    if ((n?.n ?? 0) >= GROUPS_PER_IP_DAY) return json({ error: 'slow down' }, 429);
    const code = randomCode();
    const admin = randomSecret();
    await db.prepare('INSERT INTO groups (code, name, admin_hash, ip, at) VALUES (?,?,?,?,?)').bind(code, name, await sha256Hex(admin), ip, now).run();
    return json({ code, admin, name });
  }

  if (path === '/api/group/leave' && req.method === 'POST') {
    if (!validPlayer(player)) return json({ error: 'player' }, 400);
    // A hidden member's row stays (so leaving and joining again doesn't undo the admin's hide).
    await db.prepare('DELETE FROM group_members WHERE player = ? AND hidden = 0').bind(player).run();
    return json({ ok: true });
  }

  if (path === '/api/challenge' && req.method === 'POST') {
    if (await limited(env, req)) return json({ error: 'slow down' }, 429);
    if (!validPlayer(player)) return json({ error: 'player' }, 400);
    const day = utcDay(now);
    const row = await db.prepare('SELECT name, score FROM scores WHERE board = ? AND player = ? AND bot = 0').bind(`daily:${day}`, player).first<{ name: string; score: number }>();
    if (!row) return json({ error: 'no score' }, 404);
    const c = { day, score: row.score, name: row.name };
    return json({ id: await challengeId(c, env.TICKET_SECRET), ...c });
  }

  const ch = /^\/api\/challenge\/([^/]+)$/.exec(path);
  if (ch && req.method === 'GET') {
    const w = await readWayLink(ch[1], env.TICKET_SECRET);
    if (w) {
      const who = req.headers.get('x-player');
      return json({ cave: w.cave, seed: w.seed, score: w.score, name: w.name, open: true, me: validPlayer(who) && (await playerTag(who, env.TICKET_SECRET)) === w.tag });
    }
    const c = await readChallenge(ch[1], env.TICKET_SECRET);
    if (!c) return json({ error: 'not found' }, 404);
    return json({ ...c, open: c.day === utcDay(now) });
  }

  const m = /^\/api\/group\/([^/]+)(?:\/(join|admin))?$/.exec(path);
  if (!m) return json({ error: 'not found' }, 404);
  const code = m[1];
  if (!CODE_RE.test(code)) return json({ error: 'not found' }, 404);

  if (!m[2] && req.method === 'GET') {
    if (env.BOARD_LIMIT && !(await env.BOARD_LIMIT.limit({ key: ipOf(req) })).success) return json({ error: 'slow down' }, 429);
    const admin = await isAdmin(db, code, req.headers.get('x-admin'));
    const b = await board(env, code, validPlayer(player) ? player : null, admin, now);
    return b ? json(b) : json({ error: 'not found' }, 404);
  }

  if (m[2] === 'join' && req.method === 'POST') {
    if (await limited(env, req)) return json({ error: 'slow down' }, 429);
    if (!validPlayer(player)) return json({ error: 'player' }, 400);
    const body = await readBody(req);
    if (!body) return json({ error: 'bad json' }, 400);
    const name = cleanName(body.name);
    if (!name) return json({ error: 'name' }, 400);
    const g = await groupName(db, code);
    if (!g) return json({ error: 'not found' }, 404);
    const ip = await ipHash(req, env.TICKET_SECRET);
    const j = await db.prepare('SELECT COUNT(*) AS n FROM group_members WHERE ip = ? AND at > ?').bind(ip, now - DAY_MS).first<{ n: number }>();
    if ((j?.n ?? 0) >= JOINS_PER_IP_DAY) return json({ error: 'slow down' }, 429);
    const c = await db.prepare('SELECT COUNT(*) AS n FROM group_members WHERE grp = ?').bind(code).first<{ n: number }>();
    if ((c?.n ?? 0) >= MEMBERS_MAX) return json({ error: 'full' }, 409);
    await db
      .prepare(
        `INSERT INTO group_members (player, grp, name, hidden, ip, at) VALUES (?,?,?,0,?,?)
         ON CONFLICT (player) DO UPDATE SET name = excluded.name, ip = excluded.ip, at = excluded.at,
           hidden = CASE WHEN group_members.grp = excluded.grp THEN group_members.hidden ELSE 0 END, grp = excluded.grp`,
      )
      .bind(player, code, name, ip, now)
      .run();
    return json({ ok: true, code, name: g });
  }

  if (m[2] === 'admin' && req.method === 'POST') {
    if (await limited(env, req)) return json({ error: 'slow down' }, 429);
    const body = await readBody(req);
    if (!body) return json({ error: 'bad json' }, 400);
    if (!(await isAdmin(db, code, body.secret))) return json({ error: 'admin' }, 403);
    if (body.name !== undefined) {
      const name = cleanGroupName(body.name);
      if (!name) return json({ error: 'name' }, 400);
      await db.prepare('UPDATE groups SET name = ? WHERE code = ?').bind(name, code).run();
    }
    const hide = body.hide as { tag?: unknown; hidden?: unknown } | undefined;
    if (hide !== undefined) {
      if (!hide || typeof hide.tag !== 'string' || !/^[0-9a-z]{6}$/.test(hide.tag) || typeof hide.hidden !== 'boolean') return json({ error: 'hide' }, 400);
      const members = (await db.prepare('SELECT player FROM group_members WHERE grp = ?').bind(code).all<{ player: string }>()).results;
      let found = false;
      for (const mb of members) {
        if ((await playerTag(mb.player, env.TICKET_SECRET)) !== hide.tag) continue;
        await db.prepare('UPDATE group_members SET hidden = ? WHERE player = ? AND grp = ?').bind(hide.hidden ? 1 : 0, mb.player, code).run();
        found = true;
      }
      if (!found) return json({ error: 'not found' }, 404);
    }
    return json({ ok: true });
  }
  return json({ error: 'not found' }, 404);
}
