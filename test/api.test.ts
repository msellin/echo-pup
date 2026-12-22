// npm run test:api (with `npm run server` running): real HTTP against the local Worker + D1, including attacks.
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
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const post = (body: unknown) => fetch(`${BASE}/api/score`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
async function ticket(mode: 'endless' | 'daily', player: string) {
  const r = await fetch(`${BASE}/api/ticket?mode=${mode}`, { method: 'POST', headers: { 'x-player': player } });
  return (await r.json()) as { ticket: string; seed: number; day: string | null };
}
// A short honest run: the bot stops tapping after ~1.5 s and falls (keeps the required real-time wait short).
const shortRun = (seed: number, mode: 'endless' | 'daily', day: string | null, tk: string) => ({ ...play(seed, 2, -1, 180).lastRecord!, mode, day, ticket: tk });
const waitFor = (run: { ticks: number }) => sleep((run.ticks / 120) * 1000 + 300);

// 0. A ticket needs a player id.
check((await fetch(`${BASE}/api/ticket?mode=endless`, { method: 'POST' })).status === 400, 'ticket without player id');

// 1. Honest endless run: rejected if posted faster than it could have been played, accepted after.
const p1 = id();
const t1 = await ticket('endless', p1);
const run1 = shortRun(t1.seed, 'endless', null, t1.ticket);
const early = await post({ player: p1, name: 'Tester One', ticket: t1.ticket, run: run1 });
check(early.status === 400 && (await early.json()).error === 'too fast', `instant post accepted: ${early.status}`);
await waitFor(run1);
const ok1 = await post({ player: p1, name: 'Tester One', ticket: t1.ticket, run: run1 });
const j1 = await ok1.json();
check(ok1.ok && j1.ok === true && /^[0-9a-z]{6}$/.test(j1.tag), `honest run: ${ok1.status} ${JSON.stringify(j1)}`);

// 2. Same player retrying (lost reply): the same success again, not "used".
const again = await post({ player: p1, name: 'Tester One', ticket: t1.ticket, run: run1 });
check(again.ok, `retry by the same player: ${again.status}`);
// ...but another id with that ticket is refused (tickets are bound to the player they were issued to).
const dup = await post({ player: id(), name: 'Clone', ticket: t1.ticket, run: run1 });
check(dup.status === 400 || dup.status === 409, `ticket used by another id: ${dup.status}`);

// 3. A run on a seed the server didn't issue (seed shopping): refused.
const p3 = id();
const t3 = await ticket('endless', p3);
await sleep(2500);
const shopped = await post({ player: p3, name: 'Shopper', ticket: t3.ticket, run: shortRun(12345, 'endless', null, t3.ticket) });
check(shopped.status === 400, `self-chosen seed accepted: ${shopped.status}`);

// 4. Forged ticket (payload edited, signature kept): refused.
const [body, sig] = t3.ticket.split('.');
const forgedBody = Buffer.from(JSON.stringify({ ...JSON.parse(Buffer.from(body, 'base64url').toString()), iat: 0 })).toString('base64url');
const forged = await post({ player: p3, name: 'Forger', ticket: `${forgedBody}.${sig}`, run: shortRun(t3.seed, 'endless', null, t3.ticket) });
check(forged.status === 400, `forged ticket accepted: ${forged.status}`);

// 5. Inflated score with a valid ticket: replay refuses it, and the ticket stays usable for the honest run.
const run3 = shortRun(t3.seed, 'endless', null, t3.ticket);
const inflated = await post({ player: p3, name: 'Inflator', ticket: t3.ticket, run: { ...run3, score: run3.score * 10 } });
check(inflated.status === 422, `inflated score: ${inflated.status}`);
const honest3 = await post({ player: p3, name: 'Inflator', ticket: t3.ticket, run: run3 });
check(honest3.ok, `honest run after a refused one: ${honest3.status}`);

// 6. Daily: the seed is secret-keyed (not the public date hash), and a daily run is accepted.
const td = await ticket('daily', p1);
check(td.seed !== dailySeed(td.day!), 'daily seed is guessable from the date');
const runD = shortRun(td.seed, 'daily', td.day, td.ticket);
await waitFor(runD);
const okD = await post({ player: p1, name: 'Tester One', ticket: td.ticket, run: runD });
check(okD.ok, `daily run: ${okD.status} ${await okD.text()}`);

// 7. Open tickets per player are capped: a 4th newer ticket voids the oldest.
const p7 = id();
const old = await ticket('endless', p7);
for (let i = 0; i < 3; i++) await ticket('endless', p7);
const runOld = shortRun(old.seed, 'endless', null, old.ticket);
await waitFor(runOld);
const voided = await post({ player: p7, name: 'Hoarder', ticket: old.ticket, run: runOld });
check(voided.status === 410, `oldest of 4 open tickets still valid: ${voided.status}`);

// 8. Bad input never crashes and always answers JSON with CORS.
for (const [what, init] of [
  ['null body', { method: 'POST', body: 'null' }],
  ['not json', { method: 'POST', body: 'not json' }],
  ['array body', { method: 'POST', body: '[1,2]' }],
] as const) {
  const r = await fetch(`${BASE}/api/score`, init);
  check(r.status === 400 && r.headers.get('access-control-allow-origin') === '*', `${what}: ${r.status}`);
}
check((await fetch(`${BASE}/api/score`, { method: 'POST', body: 'x'.repeat(150_000) })).status === 413, 'huge body');
const rude = await post({ player: p1, name: 'ꜰᴜᴄᴋ', ticket: t1.ticket, run: run1 });
check(rude.status === 400 && (await rude.json()).error === 'name', `small-caps insult name: ${rude.status}`);
const oldB = await post({ player: p1, name: 'Old Timer', ticket: t1.ticket, run: { ...run1, build: 'proto-0' } });
check(oldB.status === 409, `old build: ${oldB.status}`);

// 9. Boards: sorted, my rank via header, 6-char tags, ids never exposed.
const b = await (await fetch(`${BASE}/api/board?b=all`, { headers: { 'x-player': p1 } })).json();
check(!!b.me && b.me.rank >= 1 && /^[0-9a-z]{6}$/.test(b.me.tag), `my rank via header: ${JSON.stringify(b.me)}`);
check(b.top.every((r: { player?: string; tag: string }) => r.player === undefined && /^[0-9a-z]{6}$/.test(r.tag)), 'board rows carry tags, not ids');
check(b.top.every((r: { score: number }, i: number) => i === 0 || b.top[i - 1].score >= r.score), 'board sorted');
check((await fetch(`${BASE}/api/board?b=drop table`)).status === 400, 'bad board name');
const page = await fetch(`${BASE}/`);
check(page.ok && (await page.text()).includes('<canvas'), 'game page served');

// 10. Rate limits: tickets (60/min) and board reads (120/min) per IP.
let limited = 0;
for (let i = 0; i < 260; i++) if ((await fetch(`${BASE}/api/ticket?mode=endless`, { method: 'POST', headers: { 'x-player': id() } })).status === 429) limited++;
check(limited > 0, '260 tickets in a burst, none limited');
const reads: number[] = [];
for (let b = 0; b < 6; b++) reads.push(...(await Promise.all(Array.from({ length: 100 }, () => fetch(`${BASE}/api/board?b=all`).then((r) => r.status))))); // 600 > the 480/min limit
check(reads.includes(429), '600 board reads in a burst, none limited');
console.log(`api: ${fails} failures (rate-limited ${limited}/260 tickets, ${reads.filter((s) => s === 429).length}/600 board reads)`);
process.exit(fails ? 1 : 0);
