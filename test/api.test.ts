// npm run test:api (with `npm run server` running): real HTTP against the local Worker + D1, including attacks.
import { play } from './bot';

const BASE = process.env.API ?? 'http://localhost:8787';
let fails = 0;
const check = (c: boolean, m: string) => {
  if (!c) {
    fails++;
    console.log('FAIL', m);
  }
};
const id = () => Array.from({ length: 24 }, () => 'abcdefghijklmnopqrstuvwxyz0123456789'[Math.floor(Math.random() * 36)]).join('');
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const post = (body: unknown) => fetch(`${BASE}/api/score`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
async function ticket(mode: 'endless' | 'daily') {
  const r = await fetch(`${BASE}/api/ticket?mode=${mode}`, { method: 'POST' });
  return (await r.json()) as { ticket: string; seed: number; day: string | null };
}
// A short honest run: the bot stops tapping after ~1.5 s and falls (keeps the required real-time wait short).
const shortRun = (seed: number, mode: 'endless' | 'daily', day: string | null, tk: string) => ({
  ...play(seed, 2, -1, 180).lastRecord!,
  mode,
  day,
  ticket: tk,
});

// 1. Honest endless run: rejected if posted faster than it could have been played, accepted after.
const p1 = id();
const t1 = await ticket('endless');
const run1 = shortRun(t1.seed, 'endless', null, t1.ticket);
const early = await post({ player: p1, name: 'Tester One', ticket: t1.ticket, run: run1 });
check(early.status === 400 && (await early.json()).error === 'too fast', `instant post accepted: ${early.status}`);
await sleep((run1.ticks / 120) * 1000 + 300);
const ok1 = await post({ player: p1, name: 'Tester One', ticket: t1.ticket, run: run1 });
const j1 = await ok1.json();
check(ok1.ok && j1.ok === true && typeof j1.tag === 'string', `honest run: ${ok1.status} ${JSON.stringify(j1)}`);

// 2. The same run (same ticket) under another id: refused.
const dup = await post({ player: id(), name: 'Clone', ticket: t1.ticket, run: run1 });
check(dup.status === 409, `same ticket reused by another id: ${dup.status}`);

// 3. A run on a seed the server didn't issue (seed shopping): refused.
const t3 = await ticket('endless');
await sleep(2500);
const shopped = await post({ player: id(), name: 'Shopper', ticket: t3.ticket, run: shortRun(12345, 'endless', null, t3.ticket) });
check(shopped.status === 400, `self-chosen seed accepted: ${shopped.status}`);

// 4. Forged ticket (payload edited, signature kept): refused.
const [body, sig] = t3.ticket.split('.');
const forgedBody = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(body, 'base64url').toString()), iat: 0 })).toString('base64url');
const forged = await post({ player: id(), name: 'Forger', ticket: `${forgedBody}.${sig}`, run: shortRun(t3.seed, 'endless', null, t3.ticket) });
check(forged.status === 400, `forged ticket accepted: ${forged.status}`);

// 5. Inflated score with a valid ticket: replay refuses it (and the ticket is spent).
const run3 = shortRun(t3.seed, 'endless', null, t3.ticket);
const inflated = await post({ player: id(), name: 'Inflator', ticket: t3.ticket, run: { ...run3, score: run3.score * 10 } });
check(inflated.status === 422, `inflated score: ${inflated.status}`);

// 6. Daily run with a daily ticket.
const td = await ticket('daily');
const runD = shortRun(td.seed, 'daily', td.day, td.ticket);
await sleep((runD.ticks / 120) * 1000 + 300);
const okD = await post({ player: p1, name: 'Tester One', ticket: td.ticket, run: runD });
check(okD.ok, `daily run: ${okD.status} ${await okD.text()}`);

// 7. Bad input never crashes and always answers JSON with CORS.
for (const [what, init] of [
  ['null body', { method: 'POST', body: 'null' }],
  ['not json', { method: 'POST', body: 'not json' }],
  ['array body', { method: 'POST', body: '[1,2]' }],
] as const) {
  const r = await fetch(`${BASE}/api/score`, init);
  check(r.status === 400 && r.headers.get('access-control-allow-origin') === '*', `${what}: ${r.status} cors=${r.headers.get('access-control-allow-origin')}`);
}
const big = await fetch(`${BASE}/api/score`, { method: 'POST', body: 'x'.repeat(150_000) });
check(big.status === 413, `huge body: ${big.status}`);
const rude = await post({ player: id(), name: 'fuсk' /* Cyrillic с */, ticket: t1.ticket, run: run1 });
check(rude.status === 400 && (await rude.json()).error === 'name', `look-alike insult name: ${rude.status}`);
const oldB = await post({ player: id(), name: 'Old Timer', ticket: t1.ticket, run: { ...run1, build: 'proto-0' } });
check(oldB.status === 409, `old build: ${oldB.status}`);

// 8. Boards: sorted, my rank via header (not URL), tags shown, ids never exposed.
const b = await (await fetch(`${BASE}/api/board?b=all`, { headers: { 'x-player': p1 } })).json();
check(!!b.me && b.me.rank >= 1 && typeof b.me.tag === 'string', `my rank via header: ${JSON.stringify(b.me)}`);
check(b.top.every((r: { player?: string; tag: string }) => r.player === undefined && typeof r.tag === 'string'), 'board rows carry tags, not ids');
check(b.top.every((r: { score: number }, i: number) => i === 0 || b.top[i - 1].score >= r.score), 'board sorted');
check((await fetch(`${BASE}/api/board?b=drop table`)).status === 400, 'bad board name');
const page = await fetch(`${BASE}/`);
check(page.ok && (await page.text()).includes('<canvas'), 'game page served');

// 9. Rate limit on tickets (60/min per IP).
let limited = 0;
for (let i = 0; i < 75; i++) if ((await fetch(`${BASE}/api/ticket?mode=endless`, { method: 'POST' })).status === 429) limited++;
check(limited > 0, `75 tickets in a burst, none limited`);
console.log(`api: ${fails} failures (rate-limited ${limited}/75 ticket requests)`);
process.exit(fails ? 1 : 0);
