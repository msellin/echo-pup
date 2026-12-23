// npm run test:pool: the cave pool against a real local D1 (Miniflare), and the simulation's cave cache.
import { readFileSync } from 'node:fs';
import { play } from './bot';
import { Miniflare } from 'miniflare';
import { cacheCaves } from '../sim/cavecache';
import { PROFILES, makePerson, playRun, setSeed } from '../sim/players';
import { cavesLeft, poolCave } from '../server/pool';
import { ESCAPE } from '../src/config';
import { PLAYERS_PER_IP_DAY, handle, type Db, type Env } from '../server/api';

const poolSeed = async (d: Db, day: string) => (await poolCave(d, day))?.seed ?? null;
let fails = 0;
const check = (c: boolean, m: string) => {
  if (!c) {
    fails++;
    console.log('FAIL', m);
  }
};
const statements = (file: string) =>
  readFileSync(file, 'utf8')
    .split('\n')
    .map((l) => l.replace(/--.*/, ''))
    .join(' ')
    .split(';')
    .map((s) => s.trim())
    .filter(Boolean);
const table = (file: string) => statements(file).find((s) => s.includes('TABLE IF NOT EXISTS caves'))?.replace(/\s+/g, ' ');

async function main() {
  const mf = new Miniflare({ modules: true, script: 'export default {}', d1Databases: ['DB', 'EMPTY'] });
  const db = (await mf.getD1Database('DB')) as unknown as Db;
  const empty = (await mf.getD1Database('EMPTY')) as unknown as Db;

  // Through the real ticket route: the day before the pool starts keeps its own cave, the first pool day gets a pool cave.
  const mf2 = new Miniflare({ modules: true, script: 'export default {}', d1Databases: ['DB'] });
  const live = (await mf2.getD1Database('DB')) as unknown as Db;
  for (const q of statements('server/schema.sql')) await live.prepare(q).run();
  const daily = async (at: string) => {
    const env = { DB: live, TICKET_SECRET: 'test' } as unknown as Env;
    const r = await handle(new Request('http://x/api/ticket?mode=daily', { method: 'POST', headers: { 'x-player': 'abcdefghijklmnopqrstuvwx' } }), env, Date.parse(at));
    return ((await r.json()) as { seed: number }).seed;
  };
  const noPool = await daily('2026-12-24T00:00:05Z'); // empty pool: the old cave
  await live.prepare('INSERT INTO caves (seed, out_pct, star2_pct, star1_pct, quiet) VALUES (4000000001, 1, 1, 1, 1)').run();
  const before = await daily('2026-12-23T23:59:50Z');
  const first = await daily('2026-12-24T00:00:05Z');
  check(before !== 4000000001 && noPool !== 4000000001 && before !== noPool, 'a day outside the pool got a pool cave');
  check(first === 4000000001 && (await daily('2026-12-24T22:00:00Z')) === first, `the first pool day: ${first}`);
  check((await daily('2026-12-25T01:00:00Z')) !== first, 'an empty pool gave a used cave again');
  // One connection cannot fill the lists or the database: a new player id for every score, and starting games all day.
  const ip = { 'cf-connecting-ip': '10.9.8.7' };
  const env = { DB: live, TICKET_SECRET: 'test' } as unknown as Env;
  const t0 = Date.parse('2026-12-26T08:00:00Z');
  const ticket = (id: string, now: number, from = ip) => handle(new Request('http://x/api/ticket?mode=endless', { method: 'POST', headers: { ...from, 'x-player': id } }), env, now);
  const pid = (n: number) => `floodfloodfloodflood${String(n).padStart(4, '0')}`;
  const send = async (id: string, now: number, from = ip) => {
    const t = (await (await ticket(id, now, from)).json()) as { ticket: string; seed: number };
    const run = { ...play(t.seed, 2, -1, 180).lastRecord!, mode: 'endless', day: null, ticket: t.ticket };
    const body = JSON.stringify({ player: id, name: 'Looper', ticket: t.ticket, run });
    return (await handle(new Request('http://x/api/score', { method: 'POST', headers: from, body }), env, now + 60_000)).status;
  };
  const got: number[] = [];
  // All but the last three places taken already, written directly: 200 real submits are slow.
  const hash = (await (async () => { await send(pid(0), t0); return live.prepare('SELECT ip FROM issued WHERE used_by = ?').bind(pid(0)).first<{ ip: string }>(); })())!.ip;
  const max = PLAYERS_PER_IP_DAY;
  for (let i = 1; i < max - 3; i++) await live.prepare("INSERT INTO issued (nonce, player, ip, mode, at, used_at, used_by) VALUES (?,?,?,'endless',?,?,?)").bind(`flood${i}`, pid(i), hash, t0, t0, pid(i)).run();
  for (let i = max - 3; i < max + 3; i++) got.push(await send(pid(i), t0 + 5000 + i * 400));
  check(got.join() === '200,200,200,429,429,429', `players from one connection: ${got.join(' ')}`);
  check((await send(pid(5), t0 + 100_000)) === 200, 'a player already on the list was refused');
  check((await send(pid(900), t0 + 100_000, { 'cf-connecting-ip': '10.1.1.1' })) === 200, 'another connection was refused');
  await live.prepare("UPDATE quota SET n = 3000 WHERE kind = 'ticket'").run();
  const rows = async () => (await live.prepare('SELECT COUNT(*) AS n FROM issued').first<{ n: number }>())!.n;
  const had = await rows();
  check((await ticket(pid(1), t0 + 200_000)).status === 429 && (await rows()) === had, 'game starts over the daily limit still write');
  check((await ticket(pid(1), t0 + 864e5)).status === 200, 'the next day starts fresh');
  // Errors from players' devices: the same one is counted, junk is refused, a flood stops at the daily limit.
  const oops = async (b: unknown, from = ip) => (await handle(new Request('http://x/api/error', { method: 'POST', headers: from, body: typeof b === 'string' ? b : JSON.stringify(b) }), env, t0)).status;
  const err = { msg: 'x is undefined', place: 'at f (page:1:2)', on: 'android-fb', build: 'proto-9' };
  check((await oops(err)) === 200 && (await oops(err)) === 200, 'error report refused');
  const row = await live.prepare('SELECT COUNT(*) AS rows, SUM(n) AS n FROM errors').first<{ rows: number; n: number }>();
  check(row!.rows === 1 && row!.n === 2, `the same error twice: ${JSON.stringify(row)}`);
  check((await oops('{')) === 400 && (await oops({ msg: 'a' })) === 400 && (await oops('null')) === 400, 'junk error report accepted');
  await live.prepare("UPDATE quota SET n = 50 WHERE kind = 'error'").run();
  check((await oops(err)) === 429, 'error flood not stopped');
  // A cave with a way out: a skipped best run can still be sent some tries later, but tickets cannot be piled up without end.
  (ESCAPE as { from: string }).from = '2026-12-28';
  const t1 = Date.parse('2026-12-28T08:00:00Z');
  const cave = async (id: string, now: number) =>
    (await (await handle(new Request('http://x/api/ticket?mode=daily', { method: 'POST', headers: { 'x-player': id } }), env, now)).json()) as { ticket: string; seed: number; day: string };
  for (const [n, more, want] of [[1, 9, 200], [2, 10, 410]]) {
    const id = pid(7000 + n);
    const t = await cave(id, t1);
    const run = { ...play(t.seed, 2, -1, 180).lastRecord!, mode: 'daily', day: t.day, ticket: t.ticket };
    for (let i = 0; i < more; i++) await cave(id, t1 + 1000 * (i + 1));
    const got = await handle(new Request('http://x/api/score', { method: 'POST', body: JSON.stringify({ player: id, name: 'Later', ticket: t.ticket, run }) }), env, t1 + 60_000);
    check(got.status === want, `a run sent ${more} tickets later: ${got.status} ${await got.text()}`);
  }
  await mf2.dispose();

  check((await poolSeed(empty, '2030-01-01')) === null, 'missing table: null');
  check((await cavesLeft(empty)) === 0, 'missing table: none left');

  check(table('server/schema.sql') === table('server/migrations/0004_caves.sql'), 'schema.sql and the migration differ');
  for (const s of statements('server/migrations/0004_caves.sql')) await db.prepare(s).run();
  check((await poolSeed(db, '2030-01-01')) === null, 'empty pool: null');

  // Seeds above 2^31 must come back unsigned.
  const seeds = [7, 4294967295, 3000000000];
  for (const s of seeds) await db.prepare('INSERT INTO caves (seed, out_pct, star2_pct, star1_pct, quiet) VALUES (?, 60, 70, 90, 900)').bind(s).run();
  check((await cavesLeft(db)) === 3, 'three left');

  const race = await Promise.all(Array.from({ length: 20 }, () => poolSeed(db, '2030-01-01')));
  check(new Set(race).size === 1 && seeds.includes(race[0]!), `racing requests got different caves`);
  check((await cavesLeft(db)) === 2, 'a race used one cave only');
  check((await poolSeed(db, '2030-01-01')) === race[0], 'same day, same cave');

  const [d2, d3] = await Promise.all([poolSeed(db, '2030-01-02'), poolSeed(db, '2030-01-03')]);
  check(new Set([race[0], d2, d3]).size === 3 && seeds.includes(d2!) && seeds.includes(d3!), 'a cave was reused');
  check((await poolSeed(db, '2030-01-04')) === null, 'used-up pool: null, no reuse');
  check((await cavesLeft(db)) === 0, 'none left');
  const days = await db.prepare('SELECT day FROM caves ORDER BY day').all<{ day: string }>();
  check(days.results.map((r) => r.day).join() === '2030-01-01,2030-01-02,2030-01-03', 'a day that was not asked for got a cave');

  const broken = {
    prepare: () => {
      throw new Error('D1_ERROR: network lost');
    },
  } as unknown as Db;
  check(await poolSeed(broken, '2030-01-01').then(() => false, () => true), 'a database error must not look like an empty pool');
  await mf.dispose();

  // The cached cave must fly exactly like a freshly generated one.
  let differ = 0;
  for (let i = 0; i < 24; i++) {
    const run = (cached: boolean) => {
      cacheCaves(cached);
      setSeed(i);
      const who = makePerson(PROFILES[1 + (i % 3)]);
      setSeed(i * 7);
      return JSON.stringify(playRun(who, i % 5, { cave: 1000 + (i % 6), stopPx: 10000 }));
    };
    if (run(false) !== run(true)) differ++;
  }
  check(differ === 0, `${differ} of 24 runs differ with the cave cache`);

  console.log(fails ? `${fails} FAILED` : 'pool tests passed');
  process.exit(fails ? 1 : 0);
}
void main();
