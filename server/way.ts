// Way home, seeing others (dev/active/flock-plan.md): every player sees at most five others, friends first.
//   GET  /api/way?since=<ms>  x-player                 -> {me, bats, far, news}
//   POST /api/way             {player, name, run, guest} -> a flight that got out: {ok, first, passed, next}
//   POST /api/way/name        x-player {name}          -> {ok}
//   POST /api/way/link        x-player {seed}          -> {id}   (challenge link for the best flight in that cave)
//   POST /api/way/friend      x-player {id}            -> {ok}   (a challenge link was opened)
// No tickets: the caves are public and fixed. The server replays every flight; scripts and copied taps are not stored.
import { BUILD_ID } from '../src/config';
import type { RunRecord } from '../src/game';
import { cleanName } from '../src/names';
import { replay } from '../src/replay';
import { CAVES } from '../src/wayhome-caves';
import { Db, Env, b64u, ipHash, ipOf, json, mac, playerTag, validPlayer } from './api';
import { isScript } from './bots';
import { spend } from './quota';

const DAY_MS = 864e5;
export const FLOCK = 5;
const FRIEND_DAYS = 14; // a friend quiet for longer makes room, until they play again
const STRANGER_DAYS = 7;
const APART = 5; // caves
const FRIENDS_MAX = 200;
const MAX_BODY = 100_000;

const caveOf = (seed: unknown) => CAVES.findIndex((c) => c.seed === seed) + 1; // 0: no such cave
/** Where the bat of someone who got out of `top` sits. */
const at = (top: number) => Math.min(top + 1, CAVES.length);

interface P {
  player: string;
  name: string | null;
  top: number;
  moved_at: number;
  seen: number;
}
type Bat = P & { friend: boolean };
const COLS = 'p.player, p.name, p.top, p.moved_at, p.seen';

/** Fill the places left with players near `top`: two ahead, one beside, one behind, then whoever is nearest. */
export function pickNear(top: number, have: P[], pool: P[], room: number): P[] {
  const side = (p: P) => Math.sign(p.top - top);
  const need = new Map([[1, 2], [0, 1], [-1, 1]]);
  for (const h of have) need.set(side(h), need.get(side(h))! - 1);
  const near = [...pool].sort((a, b) => Math.abs(a.top - top) - Math.abs(b.top - top) || b.seen - a.seen);
  const out: P[] = [];
  for (const wanted of [true, false])
    for (const p of near) {
      if (out.length >= room || out.includes(p) || (wanted && need.get(side(p))! <= 0)) continue;
      need.set(side(p), need.get(side(p))! - 1);
      out.push(p);
    }
  return out;
}

async function flockOf(db: Db, player: string, me: P | null, now: number): Promise<Bat[]> {
  const top = me?.top ?? 0;
  const all = async (sql: string, ...v: unknown[]) => (await db.prepare(sql).bind(...v).all<P>()).results;
  const friends = await all(
    `SELECT ${COLS} FROM way_players p WHERE p.player <> ? AND p.player IN (SELECT b FROM way_friends WHERE a = ?
       UNION SELECT o.player FROM group_members m JOIN group_members o ON o.grp = m.grp WHERE m.player = ? AND m.hidden = 0 AND o.hidden = 0)
     ORDER BY p.seen DESC LIMIT 50`,
    player, player, player,
  );
  const fresh = friends.filter((f) => now - f.seen < FRIEND_DAYS * DAY_MS).slice(0, FLOCK);
  const isFriend = new Set(friends.map((f) => f.player));
  const had = await all(`SELECT ${COLS} FROM way_flock f JOIN way_players p ON p.player = f.other WHERE f.player = ?`, player);
  const kept = had
    .filter((p) => !isFriend.has(p.player) && now - p.seen < STRANGER_DAYS * DAY_MS && Math.abs(p.top - top) <= APART)
    .slice(0, FLOCK - fresh.length);
  let flock = [...fresh, ...kept];
  if (flock.length < FLOCK) {
    const taken = () => new Set([player, ...isFriend, ...flock.map((p) => p.player)]);
    // The nearest on each side, active ones; only when that is not enough, bats that have been quiet for longer.
    const pool = async (since: number) => {
      const near = (cmp: string, order: string) =>
        all(`SELECT ${COLS} FROM way_players p WHERE p.top ${cmp} ? AND p.top > 0 AND p.seen > ? AND p.player <> ? ORDER BY p.top ${order}, p.seen DESC LIMIT 15`, top, since, player);
      const rows = (await Promise.all([near('>', 'ASC'), near('=', 'ASC'), near('<', 'DESC')])).flat();
      const no = taken();
      return rows.filter((p) => !no.has(p.player));
    };
    flock.push(...pickNear(top, flock, await pool(now - STRANGER_DAYS * DAY_MS), FLOCK - flock.length));
    if (flock.length < FLOCK) flock.push(...friends.filter((f) => !fresh.includes(f)).slice(0, FLOCK - flock.length));
    if (flock.length < FLOCK) flock.push(...pickNear(top, flock, await pool(0), FLOCK - flock.length));
  }
  if (me) {
    const now_ = flock.filter((p) => !isFriend.has(p.player)).map((p) => p.player).sort();
    if (now_.join() !== had.map((p) => p.player).sort().join())
      await db.batch([
        db.prepare('DELETE FROM way_flock WHERE player = ?').bind(player),
        ...now_.map((o) => db.prepare('INSERT OR IGNORE INTO way_flock (player, other) VALUES (?,?)').bind(player, o)),
      ]);
  }
  return flock.map((p) => ({ ...p, friend: isFriend.has(p.player) }));
}

interface Run {
  player: string;
  seed: number;
  score: number;
  at: number;
  prev: number;
}
async function runsOf(db: Db, players: string[]): Promise<Run[]> {
  if (!players.length) return [];
  return (await db.prepare(`SELECT player, seed, score, at, prev FROM way_runs WHERE player IN (${players.map(() => '?').join(',')})`).bind(...players).all<Run>()).results;
}
const getMe = (db: Db, player: string) => db.prepare(`SELECT ${COLS} FROM way_players p WHERE p.player = ?`).bind(player).first<P>();

async function view(env: Env, player: string, since: number, now: number) {
  const db = env.DB;
  const me = await getMe(db, player);
  if (me && now - me.seen > DAY_MS / 4) await db.prepare('UPDATE way_players SET seen = ? WHERE player = ?').bind(now, player).run();
  const flock = await flockOf(db, player, me, now);
  const runs = await runsOf(db, [player, ...flock.map((f) => f.player)]);
  const mine = new Map(runs.filter((r) => r.player === player).map((r) => [r.seed, r]));
  const far = await db.prepare(`SELECT ${COLS} FROM way_players p WHERE p.top > 0 ORDER BY p.top DESC, p.moved_at ASC LIMIT 1`).first<P>();
  // One thing that happened since the last visit: somebody beat a score of mine, else somebody got ahead of me.
  let news: Record<string, unknown> | null = null;
  if (me && since > 0) {
    const order = [...flock].sort((a, b) => Number(b.friend) - Number(a.friend) || Number(!!b.name) - Number(!!a.name) || b.seen - a.seen);
    for (const f of order) {
      // "Beat me": they were not above my score before, and mine was there first.
      const beat = (x: Run, my = mine.get(x.seed)) => !!my && x.at > my.at && x.score > my.score && x.prev <= my.score;
      const r = runs.filter((x) => x.player === f.player && x.at > since && caveOf(x.seed) && beat(x)).sort((a, b) => b.at - a.at)[0];
      if (r && !news) news = { kind: 'beat', name: f.name, cave: caveOf(r.seed), score: r.score, mine: mine.get(r.seed)!.score };
    }
    const ahead = order.find((f) => f.moved_at > since && f.top > me.top);
    if (!news && ahead) news = { kind: 'ahead', name: ahead.name, cave: at(ahead.top) };
  }
  return json({
    me: me ? { cave: at(me.top), name: me.name } : null,
    bats: flock
      .filter((f) => f.top > 0 || f.friend)
      .sort((a, b) => b.top - a.top)
      .map((f) => ({ name: f.name, cave: at(f.top), friend: f.friend, scores: Object.fromEntries(runs.filter((r) => r.player === f.player).map((r) => [r.seed, r.score])) })),
    far: far ? { name: far.name, cave: at(far.top), me: far.player === player, home: far.top >= CAVES.length } : null,
    news,
    now,
  });
}

async function submit(req: Request, env: Env, now: number) {
  const db = env.DB;
  if (env.SCORE_LIMIT && !(await env.SCORE_LIMIT.limit({ key: ipOf(req) })).success) return json({ error: 'slow down' }, 429);
  const body = await readBody(req, MAX_BODY);
  if (!body) return json({ error: 'bad json' }, 400);
  const run = body.run as RunRecord | undefined;
  const player = body.player;
  if (!validPlayer(player)) return json({ error: 'player' }, 400);
  if (!run || typeof run !== 'object') return json({ error: 'run' }, 400);
  if (run.build !== BUILD_ID) return json({ error: 'old version', build: BUILD_ID }, 409);
  const cave = caveOf(run.seed);
  if (!cave || run.mode !== 'home') return json({ error: 'cave' }, 400);
  const ip = await ipHash(req, env.TICKET_SECRET);
  const known = await getMe(db, player);
  if (!(await spend(db, ip, 'way', now)) || (!known && !(await spend(db, ip, 'waynew', now)))) return json({ error: 'slow down' }, 429);
  const r = replay(run);
  if (!r.ok) return json({ error: 'replay', reason: r.reason }, 422);
  if (!r.escaped) return json({ error: 'not out' }, 422);
  if (run.auto === true || (await isScript(db, { board: '', player, score: r.score, ticks: r.ticks, taps: JSON.stringify({ t: run.taps }), ip }, now))) return json({ ok: true, bot: true });
  const taps = JSON.stringify({ t: run.taps, u: run.unpauses });
  if (await db.prepare('SELECT 1 AS x FROM way_runs WHERE seed = ? AND score = ? AND player <> ? AND taps = ?').bind(run.seed, r.score, player, taps).first()) return json({ error: 'copied' }, 409);

  const had = await db.prepare('SELECT score FROM way_runs WHERE player = ? AND seed = ?').bind(player, run.seed).first<{ score: number }>();
  let top = body.guest === true ? (known?.top ?? 0) : Math.max(known?.top ?? 0, cave);
  // The next caves, if they were got out of earlier as a guest.
  if (top > (known?.top ?? 0)) {
    const out = new Set((await runsOf(db, [player])).map((r) => r.seed));
    while (top < CAVES.length && out.has(CAVES[top].seed)) top++;
  }
  await db.batch([
    db
      .prepare(
        `INSERT INTO way_players (player, tag, name, top, moved_at, seen) VALUES (?,?,?,?,?,?)
         ON CONFLICT (player) DO UPDATE SET name = CASE WHEN no_name = 1 THEN NULL ELSE COALESCE(excluded.name, name) END, moved_at = CASE WHEN excluded.top > top THEN excluded.moved_at ELSE moved_at END,
           top = MAX(top, excluded.top), seen = excluded.seen`,
      )
      .bind(player, await playerTag(player, env.TICKET_SECRET), cleanName(body.name), top, now, now),
    db
      .prepare(
        `INSERT INTO way_runs (player, seed, score, ticks, taps, at) VALUES (?,?,?,?,?,?)
         ON CONFLICT (player, seed) DO UPDATE SET prev = score, score = excluded.score, ticks = excluded.ticks, taps = excluded.taps, at = excluded.at WHERE excluded.score > score`,
      )
      .bind(player, run.seed, r.score, r.ticks, taps, now),
  ]);

  // The one line on the card: who was passed, and who is next in this cave.
  const me = (await getMe(db, player))!;
  const flock = await flockOf(db, player, me, now);
  const here = (await runsOf(db, flock.map((f) => f.player))).filter((x) => x.seed === run.seed);
  const scoreOf = (f: P) => here.find((x) => x.player === f.player)?.score;
  const best = Math.max(r.score, had?.score ?? 0);
  const first = (a: Bat, b: Bat) => Number(b.friend) - Number(a.friend) || Number(!!b.name) - Number(!!a.name);
  const movedPast = known && top > known.top ? flock.filter((f) => f.top >= known.top && f.top < top).sort((a, b) => first(a, b) || b.top - a.top)[0] : undefined;
  const beaten = flock
    .filter((f) => scoreOf(f) !== undefined && best > scoreOf(f)! && (had?.score ?? 0) <= scoreOf(f)!)
    .sort((a, b) => first(a, b) || scoreOf(b)! - scoreOf(a)!)[0];
  const above = flock.filter((f) => (scoreOf(f) ?? 0) > best).sort((a, b) => first(a, b) || scoreOf(a)! - scoreOf(b)!)[0];
  const anyone = above
    ? { name: above.name, score: scoreOf(above)! }
    : await db.prepare('SELECT p.name AS name, r.score AS score FROM way_runs r JOIN way_players p ON p.player = r.player WHERE r.seed = ? AND r.score > ? AND r.player <> ? ORDER BY r.score ASC LIMIT 1').bind(run.seed, best, player).first<{ name: string | null; score: number }>();
  const others = await db.prepare('SELECT 1 AS x FROM way_runs WHERE seed = ? AND player <> ? LIMIT 1').bind(run.seed, player).first();
  return json({
    ok: true,
    first: !others,
    passed: movedPast ? { name: movedPast.name } : beaten ? { name: beaten.name, score: scoreOf(beaten) } : null,
    next: anyone ?? null,
  });
}

// --- Challenge links: signed "<name> got out of this cave with <score>". Daily ones are in server/groups.ts. ----------
export interface WayLink {
  cave: number;
  seed: number;
  score: number;
  tag: string;
  name: string;
}
const fromB64u = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const sign = async (body: string, secret: string) => b64u((await mac(secret, 'way:' + body)).slice(0, 9));
export async function readWayLink(id: unknown, secret: string): Promise<WayLink | null> {
  if (typeof id !== 'string' || !/^[A-Za-z0-9_-]{10,120}\.[A-Za-z0-9_-]{12}$/.test(id)) return null;
  const [body, sig] = id.split('.');
  if ((await sign(body, secret)) !== sig) return null;
  const m = /^w\|(\d{1,10})\|(\d{1,9})\|([0-9a-z]{6})\|(.+)$/.exec(new TextDecoder().decode(fromB64u(body)));
  const name = m && cleanName(m[4]);
  return m && name && caveOf(Number(m[1])) ? { cave: caveOf(Number(m[1])), seed: Number(m[1]), score: Number(m[2]), tag: m[3], name } : null;
}

async function readBody(req: Request, max: number): Promise<Record<string, unknown> | null> {
  if (Number(req.headers.get('content-length') ?? 0) > max) return null;
  const text = await req.text();
  if (text.length > max) return null;
  try {
    const b = JSON.parse(text);
    return b && typeof b === 'object' && !Array.isArray(b) ? b : null;
  } catch {
    return null;
  }
}

export async function wayRoute(req: Request, env: Env, now: number, url: URL): Promise<Response> {
  const db = env.DB;
  if (url.pathname === '/api/way' && req.method === 'POST') return submit(req, env, now);
  const player = req.headers.get('x-player');
  if (!validPlayer(player)) return json({ error: 'player' }, 400);
  if (url.pathname === '/api/way' && req.method === 'GET') {
    if (env.BOARD_LIMIT && !(await env.BOARD_LIMIT.limit({ key: ipOf(req) })).success) return json({ error: 'slow down' }, 429);
    return view(env, player, Number(url.searchParams.get('since')) || 0, now);
  }
  if (req.method !== 'POST') return json({ error: 'not found' }, 404);
  if (env.GROUP_LIMIT && !(await env.GROUP_LIMIT.limit({ key: ipOf(req) })).success) return json({ error: 'slow down' }, 429);
  const body = await readBody(req, 2000);
  if (!body) return json({ error: 'bad json' }, 400);
  if (url.pathname === '/api/way/name') {
    const name = cleanName(body.name);
    if (!name) return json({ error: 'name' }, 400);
    await db.prepare('UPDATE way_players SET name = ? WHERE player = ? AND no_name = 0').bind(name, player).run();
    return json({ ok: true });
  }
  if (url.pathname === '/api/way/link') {
    const row = await db
      .prepare('SELECT p.name AS name, p.tag AS tag, r.score AS score FROM way_runs r JOIN way_players p ON p.player = r.player WHERE r.player = ? AND r.seed = ?')
      .bind(player, Number(body.seed))
      .first<{ name: string | null; tag: string; score: number }>();
    if (!row?.name || !caveOf(body.seed)) return json({ error: 'no score' }, 404);
    const b = b64u(new TextEncoder().encode(`w|${body.seed}|${row.score}|${row.tag}|${row.name}`));
    return json({ id: `${b}.${await sign(b, env.TICKET_SECRET)}`, score: row.score });
  }
  if (url.pathname === '/api/way/friend') {
    const link = await readWayLink(body.id, env.TICKET_SECRET);
    if (!link) return json({ error: 'not found' }, 404);
    const them = await db.prepare('SELECT player FROM way_players WHERE tag = ?').bind(link.tag).first<{ player: string }>();
    if (!them || them.player === player) return json({ ok: true });
    if (!(await spend(db, await ipHash(req, env.TICKET_SECRET), 'friend', now))) return json({ error: 'slow down' }, 429);
    const n = await db.prepare('SELECT COUNT(*) AS n FROM way_friends WHERE a = ?').bind(them.player).first<{ n: number }>();
    // Full: the oldest one goes, those who never flew first.
    if ((n?.n ?? 0) >= FRIENDS_MAX)
      await db
        .prepare('DELETE FROM way_friends WHERE a = ?1 AND b = (SELECT f.b FROM way_friends f LEFT JOIN way_players p ON p.player = f.b WHERE f.a = ?1 ORDER BY p.player IS NOT NULL, f.at LIMIT 1)')
        .bind(them.player)
        .run();
    const add = (a: string, b: string) => db.prepare('INSERT OR IGNORE INTO way_friends (a, b, at) VALUES (?,?,?)').bind(a, b, now);
    await db.batch([add(player, them.player), add(them.player, player)]);
    return json({ ok: true });
  }
  return json({ error: 'not found' }, 404);
}
