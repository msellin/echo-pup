// npm run test:way: seeing others in Way home (server/way.ts) against a real local D1 (Miniflare), through the API route.
import { readFileSync } from 'node:fs';
import { Miniflare } from 'miniflare';
import { play } from './bot';
import { CAVES } from '../src/wayhome-caves';
import type { RunRecord } from '../src/game';
import { handle, type Db, type Env } from '../server/api';
import { pickNear, readWayLink } from '../server/way';

let fails = 0;
const check = (c: unknown, m: string) => {
  if (!c) {
    fails++;
    console.log('FAIL', m);
  }
};
const sql = (f: string) => readFileSync(f, 'utf8').replace(/--.*/g, '').split(';').map((s) => s.replace(/\s+/g, ' ').trim()).filter(Boolean);
const DAY = 864e5;
const id = (n: string) => `waytest${n}`.padEnd(20, 'x');

/** Different flights that get out of a cave, best score first. */
function flights(cave: number): RunRecord[] {
  const out = new Map<number, RunRecord>();
  for (let s = 1; s <= 5; s++) for (let aim = 0.45; aim < 0.8; aim += 0.07) {
    const g = play(CAVES[cave - 1].seed, s, -1, Infinity, (x) => {
      x.mode = 'home';
      x.caveNo = cave;
    }, aim);
    if (g.homeRecord) out.set(g.homeRecord.score, g.homeRecord);
  }
  return [...out.values()].sort((a, b) => b.score - a.score);
}

async function main() {
  const mf = new Miniflare({ modules: true, script: 'export default {}', d1Databases: ['DB'] });
  const db = (await mf.getD1Database('DB')) as unknown as Db;
  for (const q of sql('server/schema.sql')) await db.prepare(q).run();
  for (const q of sql('server/migrations/0001_groups.sql')) await db.prepare(q).run();
  for (const q of sql('server/migrations/0007_way.sql')) check(sql('server/schema.sql').includes(q), `schema.sql lacks: ${q.slice(0, 60)}`);
  const env = { DB: db, TICKET_SECRET: 'test' } as unknown as Env;
  let now = Date.parse('2026-12-26T08:00:00Z');
  const api = async (path: string, player: string, body?: unknown, ip = '10.0.0.1') => {
    const r = await handle(new Request(`http://x/api/${path}`, { method: body ? 'POST' : 'GET', headers: { 'x-player': player, 'cf-connecting-ip': ip }, body: body ? JSON.stringify(body) : undefined }), env, now);
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    return { status: r.status, ...((await r.json()) as any) };
  };
  const send = (player: string, name: string, run: RunRecord, guest = false) => api('way', player, { player, name, run, guest });

  const [A, B, G] = [4, 5, 7]; // the first caves score almost the same however they are flown
  const F = [A, B, G].map(flights);
  check(F[0].length >= 4 && F[1].length >= 2 && F[2].length >= 1, `test flights: ${F.map((f) => f.length)}`);
  const [mari, jaan, kati, loner] = ['mari', 'jaan', 'kati', 'loner'].map(id);

  // Checked by replay: honest in, everything else out.
  const a = await send(mari, 'Mari', F[0][1]);
  check(a.ok && a.first && !a.passed && !a.next, `first out: ${JSON.stringify(a)}`);
  check((await send(jaan, 'Jaan', { ...F[0][0], score: F[0][0].score + 10 })).status === 422, 'a made-up score was taken');
  check((await send(jaan, 'Jaan', { ...F[0][0], seed: 5 })).status === 400, 'an unknown cave was taken');
  check((await send(jaan, 'Jaan', { ...F[0][0], build: 'proto-1' })).status === 409, 'an old build was taken');
  check((await send(jaan, 'Jaan', F[0][1])).status === 409, "a copy of Mari's taps was taken");
  const crash = play(CAVES[A - 1].seed, 2, -1, 180, (x) => ((x.mode = 'home'), (x.caveNo = A)));
  check(!crash.homeRecord, 'a crash made a record to send');
  check((await send(jaan, 'Jaan', { ...F[0][0], ticks: 200, taps: crash.taps })).status === 422, 'a crash was taken as out');
  check((await send(kati, 'Kati', { ...F[0][0], auto: true })).bot && !(await db.prepare('SELECT 1 AS x FROM way_players WHERE player = ?').bind(kati).first()), 'a scripted flight was stored');

  // Behind, passed, ahead.
  const b = await send(jaan, 'Jaan', F[0][2]);
  check(!b.first && b.next?.name === 'Mari' && b.next.score === F[0][1].score && !b.passed, `Jaan is behind Mari: ${JSON.stringify(b)}`);
  let v = await api('way?since=1', mari);
  check(v.bats.length === 1 && v.bats[0].name === 'Jaan' && v.bats[0].cave === A + 1 && !v.bats[0].friend && v.news === null, `Mari sees Jaan: ${JSON.stringify(v)}`);
  check(!JSON.stringify(v).includes(jaan) && !JSON.stringify(v).includes(mari), 'a player id went out');
  const seen = now;
  now += 60_000;
  const c = await send(jaan, 'Jaan', F[0][0]);
  check(c.passed?.name === 'Mari' && c.passed.score === F[0][1].score && c.next === null, `Jaan beats Mari: ${JSON.stringify(c)}`);
  v = await api(`way?since=${seen}`, mari);
  check(v.news?.kind === 'beat' && v.news.name === 'Jaan' && v.news.cave === A, `news for Mari: ${JSON.stringify(v.news)}`);
  check((await api(`way?since=${now}`, mari)).news === null, 'old news again');
  now += 1000;
  await send(kati, 'Kati', F[0][3]);
  check((await api('way?since=1', kati)).news?.kind !== 'beat', 'somebody who was already ahead "beat" a newcomer');
  await db.batch(['way_players', 'way_runs', 'way_flock'].map((q) => db.prepare(`DELETE FROM ${q} WHERE player = ?`).bind(kati)));
  const d = await send(jaan, 'Jaan', F[1][1]);
  check(d.first && d.passed?.name === 'Mari' && d.passed.score === undefined, `Jaan one cave on: ${JSON.stringify(d)}`);
  const lower = await send(jaan, 'Jaan', F[0][2]);
  check(lower.ok && !lower.passed && !lower.next && (await db.prepare('SELECT score FROM way_runs WHERE player = ? AND seed = ?').bind(jaan, CAVES[A - 1].seed).first<{ score: number }>())!.score === F[0][0].score, `a lower score changed the best: ${JSON.stringify(lower)}`);
  v = await api('way?since=1', mari);
  check(v.far.name === 'Jaan' && v.far.cave === B + 1 && !v.far.me && (await api('way', jaan)).far.me, `furthest: ${JSON.stringify(v.far)}`);

  // Challenge link: opened by Kati, who has flown nothing yet; both become friends once she is out. Guest flights move nobody.
  check((await api('way/link', kati, { seed: CAVES[A - 1].seed })).status === 404, 'a link without a score');
  const link = await api('way/link', mari, { seed: CAVES[A - 1].seed });
  const read = await readWayLink(link.id, 'test');
  check(read?.name === 'Mari' && read.cave === A && read.score === F[0][1].score, `link: ${JSON.stringify(read)}`);
  check(!atob(link.id.split('.')[0].replace(/-/g, '+').replace(/_/g, '/')).includes(mari) && !(await readWayLink(`${link.id.slice(0, -1)}x`, 'test')), 'the link gives the player away, or can be forged');
  const got = await api(`challenge/${link.id}`, kati);
  check(got.cave === A && got.name === 'Mari', `challenge page: ${JSON.stringify(got)}`);
  check((await api('way/friend', kati, { id: link.id })).ok && (await api('way/friend', mari, { id: link.id })).ok, 'friend');
  await send(kati, '', F[2][0], true);
  v = await api('way', mari);
  const k = v.bats.find((x: { friend: boolean }) => x.friend);
  check(k && k.name === null && k.cave === 1 && k.scores[CAVES[G - 1].seed] === F[2][0].score, `Kati as a guest: ${JSON.stringify(v.bats)}`);
  check((await api('way/name', kati, { name: 'fuck' })).status === 400 && (await api('way/name', kati, { name: 'Kati' })).ok && (await api('way', mari)).bats.some((x: { name: string }) => x.name === 'Kati'), 'naming a bat');

  await db.prepare('UPDATE way_players SET name = NULL, no_name = 1 WHERE player = ?').bind(kati).run();
  await api('way/name', kati, { name: 'Kati' });
  await send(kati, 'Kati', F[2][0], true);
  check((await api('way', kati)).me.name === null, 'a name we took away came back');
  // Out of cave 6 on the own way, cave 7 done before as a guest: the bat sits on cave 8.
  await send(kati, 'Kati', flights(6)[0]);
  check((await api('way', kati)).me.cave === 8, `after a guest cave: ${(await api('way', kati)).me.cave}`);
  await db.prepare('UPDATE way_players SET top = 0 WHERE player = ?').bind(kati).run();

  // A crowd: never more than five, friends always in, strangers near me and the same ones the next day.
  const crowd: [string, number, number][] = [];
  for (let i = 0; i < 3000; i++) crowd.push([id(`c${i}`), i % 30, now - (i % 5) * 1000]);
  for (let i = 0; i < crowd.length; i += 100)
    await db.batch(crowd.slice(i, i + 100).map(([p, top, s]) => db.prepare('INSERT INTO way_players (player, tag, name, top, moved_at, seen) VALUES (?,?,?,?,?,?)').bind(p, 'zzzzzz', `Bat ${p.slice(8, 12)}`.replace(/x/g, ''), top, s, s)));
  await db.prepare('INSERT INTO way_players (player, tag, name, top, moved_at, seen) VALUES (?,?,?,?,?,?)').bind(loner, 'lonely', 'Loner', 12, now, now).run();
  const t0 = performance.now();
  const one = await api('way', loner);
  const ms = performance.now() - t0;
  check(one.bats.length === 5 && one.bats.every((x: { cave: number }) => Math.abs(x.cave - 13) <= 2) && one.bats.filter((x: { cave: number }) => x.cave > 13).length === 2, `near cave 13: ${one.bats.map((x: { cave: number }) => x.cave)}`);
  now += DAY;
  await db.prepare("UPDATE way_players SET seen = ? WHERE tag = 'zzzzzz'").bind(now).run();
  const next = await api('way', loner);
  const names = (x: { bats: { name: string }[] }) => x.bats.map((q) => q.name).sort().join();
  check(names(one) === names(next), `strangers changed overnight: ${names(one)} / ${names(next)}`);
  check((await api('way', mari)).bats.length === 5 && (await api('way', mari)).bats.filter((x: { friend: boolean }) => x.friend).length === 1, 'Mari keeps her friend in a crowd');
  now += 8 * DAY; // the crowd has stopped; it stays on show, because nobody else is there
  check((await api('way', loner)).bats.length === 5, 'an empty screen when everybody is quiet');
  check((await api('way', id('newcomer'))).bats.length === 5 && !(await db.prepare('SELECT 1 AS x FROM way_flock WHERE player = ?').bind(id('newcomer')).first()), 'a newcomer sees bats, and leaves no rows');

  const P = (n: number, top: number) => ({ player: `${n}`, name: null, top, moved_at: 0, seen: n });
  check(pickNear(5, [], [P(1, 6), P(2, 7), P(3, 8), P(4, 5), P(5, 4), P(6, 3)], 4).map((p) => p.top).sort().join() === '4,5,6,7', 'two ahead, one beside, one behind');
  check(pickNear(30, [], [P(1, 29), P(2, 28), P(3, 27)], 5).length === 3, 'the one in front of everybody still sees who follows');

  // Limits per connection: a new id for every flight.
  let last = 0;
  for (let i = 0; i < 205 && last !== 429; i++) last = (await api('way', id(`f${i}`), { player: id(`f${i}`), name: 'Flood', run: { ...F[0][0], seed: CAVES[A - 1].seed, taps: [] } }, '10.0.0.9')).status;
  check(last === 429, `new players from one connection: ${last}`);
  await mf.dispose();
  console.log(`way: replay, flock, links, news, a crowd of 3,000 (${Math.round(ms)} ms), ${fails} failures`);
  process.exit(fails ? 1 : 0);
}
main().catch((e) => (console.error(e), process.exit(1)));
