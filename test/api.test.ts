// npm run test:api (with `npm run server` running): real HTTP against the local Worker + D1.
import { play } from './bot';
import { dailySeed } from '../src/game';

const BASE = process.env.API ?? 'http://localhost:8787';
let fails = 0;
const check = (c: boolean, m: string) => {
  if (!c) {
    fails++;
    console.log('FAIL', m);
  }
};
const id = () => Array.from({ length: 24 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('');
const post = (body: unknown) => fetch(`${BASE}/api/score`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });

const today = new Date().toISOString().slice(0, 10);
const players = [id(), id(), id()];
const scores: number[] = [];
for (let i = 0; i < 3; i++) {
  const g = play(100 + i, 2 + i);
  const run = g.lastRecord!;
  scores.push(run.score);
  const res = await post({ player: players[i], name: `Tester ${i}`, run });
  const j = (await res.json()) as { ok?: boolean; ranks?: Record<string, { rank: number }> };
  check(res.ok && j.ok === true, `honest endless run ${i}: ${res.status} ${JSON.stringify(j)}`);
}
// Daily run
{
  const g = play(dailySeed(today), 3);
  const run = { ...g.lastRecord!, mode: 'daily' as const, day: today };
  const res = await post({ player: players[0], name: 'Tester 0', run });
  check(res.ok, `daily run: ${res.status} ${await res.text()}`);
  const bad = await post({ player: players[0], name: 'Tester 0', run: { ...run, day: '2020-01-01' } });
  check(bad.status === 400, `old daily accepted: ${bad.status}`);
}
// Cheats and bad input
{
  const run = play(7, 2).lastRecord!;
  const r1 = await post({ player: id(), name: 'Cheater', run: { ...run, score: run.score * 10 } });
  check(r1.status === 422, `inflated score: ${r1.status}`);
  const r2 = await post({ player: id(), name: 'fuckface', run });
  check(r2.status === 400, `rude name: ${r2.status}`);
  const r3 = await post({ player: 'x', name: 'Ok', run });
  check(r3.status === 400, `bad player id: ${r3.status}`);
  const r4 = await post({ player: id(), name: 'Old', run: { ...run, build: 'proto-0' } });
  check(r4.status === 409, `old build: ${r4.status}`);
  const r5 = await fetch(`${BASE}/api/score`, { method: 'POST', body: 'not json' });
  check(r5.status === 400, `bad json: ${r5.status}`);
}
// Lower score does not replace a higher one; board ordering; my rank
{
  const weak = play(500, 1).lastRecord!;
  await post({ player: players[2], name: 'Renamed', run: weak });
  const b = (await (await fetch(`${BASE}/api/board?b=all&p=${players[2]}`)).json()) as {
    top: { name: string; score: number; me: boolean }[];
    me: { rank: number; score: number } | null;
  };
  const mine = b.top.find((r) => r.me);
  check(!!mine && mine.score >= scores[2] && mine.name === 'Renamed', `best kept + rename: ${JSON.stringify(mine)}`);
  check(b.top.every((r, i) => i === 0 || b.top[i - 1].score >= r.score), 'board sorted');
  check(!!b.me && b.me.rank >= 1, 'my rank');
  const d = await fetch(`${BASE}/api/board?b=daily:${today}`);
  check(d.ok, 'daily board');
  const bad = await fetch(`${BASE}/api/board?b=drop table`);
  check(bad.status === 400, 'bad board name');
  const page = await fetch(`${BASE}/`);
  check(page.ok && (await page.text()).includes('<canvas'), 'game page served');
}
console.log(`api: ${fails} failures`);
process.exit(fails ? 1 : 0);
