// npm run test:api (with `npm run server` running): real HTTP against the local Worker + D1, including attacks.
import { play } from './bot';
import { dailySeed } from '../src/game';
import { isoWeek } from '../src/boards';
import { escapeRule } from '../src/escape';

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

// The visit counter takes a bare POST (sendBeacon), with or without a run.
for (const q of ['', '?ran=1']) check((await fetch(`${BASE}/api/visit${q}`, { method: 'POST' })).ok, `visit ${q}`);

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
// Arcade names: a friend's name on this device posts with its own id and `by` = the id the ticket was issued to; a spent
// ticket stays spent, and a wrong `by` is refused.
const dupBy = await post({ player: id(), by: p1, name: 'Clone', ticket: t1.ticket, run: run1 });
check(dupBy.status === 409, `spent ticket under another name: ${dupBy.status}`);
const host = id();
const friend = id();
const tf = await ticket('endless', host);
const runF = shortRun(tf.seed, 'endless', null, tf.ticket);
await waitFor(runF);
check((await post({ player: friend, by: id(), name: 'Friend', ticket: tf.ticket, run: runF })).status === 400, 'wrong `by` accepted');
const okF = await post({ player: friend, by: host, name: 'Friend', ticket: tf.ticket, run: runF });
check(okF.ok, `friend's name on the same device: ${okF.status}`);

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
await sleep(Math.max(0, (run3.ticks * 1000) / 120 - 2500)); // soft walls: even an untapped run lasts until the first rock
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

// 6b. A run played by a script: accepted, listed under `bots`, no rank; the same player's hand-played run then replaces it.
const pb = id();
const board = async () => (await fetch(`${BASE}/api/board?b=all`, { headers: { 'x-player': pb } })).json() as Promise<{ top: { me: boolean }[]; bots: { me: boolean }[]; me: unknown }>;
const [tb, tl, th] = [await ticket('endless', pb), await ticket('endless', pb), await ticket('endless', pb)];
const runB = { ...shortRun(tb.seed, 'endless', null, tb.ticket), auto: true };
const runL = shortRun(tl.seed, 'endless', null, tl.ticket);
const runH = shortRun(th.seed, 'endless', null, th.ticket);
await waitFor({ ticks: Math.max(runB.ticks, runL.ticks, runH.ticks) });
const okB = await (await post({ player: pb, name: 'Robot', ticket: tb.ticket, run: runB })).json();
check(okB.ok && okB.bot === true && Object.values(okB.ranks).every((r) => r === null), `scripted run: ${JSON.stringify(okB)}`);
const b1 = await board();
check(!b1.top.some((r) => r.me) && b1.me === null, 'scripted run is ranked');
// A short run that happens to match a scripted one is a person's until shown otherwise (server/bots.ts has a minimum score).
await fetch(`${BASE}/api/run`, { method: 'POST', body: JSON.stringify({ player: id(), log: { session: 'abc123', run: 1, build: runL.build, input: 'script', score: runL.score, durS: +(runL.ticks / 120).toFixed(1) } }) });
const okL = await (await post({ player: id(), by: pb, name: 'Person', ticket: tl.ticket, run: runL })).json();
check(okL.ok && !okL.bot, `short run that matches a scripted one: ${JSON.stringify(okL)}`);
await fetch(`${BASE}/api/run`, { method: 'POST', body: JSON.stringify({ player: pb, log: { session: 'abc123', run: 1, build: runH.build, input: 'touch', score: runH.score, durS: +(runH.ticks / 120).toFixed(1) } }) });
const okH = await (await post({ player: pb, name: 'Robot', ticket: th.ticket, run: runH })).json();
check(okH.ok && !okH.bot && okH.ranks.all?.rank > 0 && okH.ranks.all?.score === runH.score, `hand-played run after a bot run: ${JSON.stringify(okH)}`);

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

// 11. Groups (local wrangler dev passes cf-connecting-ip through; a random one per call keeps the per-IP limits out of
// the way here; section 14 tests them).
const rnd = () => Math.floor(Math.random() * 250);
const ip = () => `10.${rnd()}.${rnd()}.${rnd()}`;
const gcall = (method: string, path: string, opts: { player?: string; body?: unknown; admin?: string; ip?: string } = {}) =>
  fetch(`${BASE}${path}`, {
    method,
    headers: {
      'cf-connecting-ip': opts.ip ?? ip(),
      ...(opts.player ? { 'x-player': opts.player } : {}),
      ...(opts.admin ? { 'x-admin': opts.admin } : {}),
      ...(opts.body !== undefined ? { 'content-type': 'application/json' } : {}),
    },
    body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
  });
for (const bad of ['Fuck Club', 'x'.repeat(25), '<b>x</b>', 'Admin Team', 42]) check((await gcall('POST', '/api/group', { body: { name: bad } })).status === 400, `bad group name accepted: ${bad}`);
check((await gcall('POST', '/api/group', { body: 'nope' })).status === 400, 'group: non-object body');
const g1 = await (await gcall('POST', '/api/group', { body: { name: 'Night Owls' } })).json();
check(/^[a-hjkmnp-z2-9]{14}$/.test(g1.code) && /^[A-Za-z0-9_-]{22}$/.test(g1.admin) && !g1.admin.includes(g1.code), `group codes: ${JSON.stringify(g1)}`);
const g2 = await (await gcall('POST', '/api/group', { body: { name: 'Office 4th Floor' } })).json();
check(g1.code !== g2.code && g1.admin !== g2.admin, 'two groups share a code or secret');
// Join: needs a player id and a clean name; unknown and malformed codes are 404.
check((await gcall('POST', `/api/group/${g1.code}/join`, { body: { name: 'Tester One' } })).status === 400, 'join without player id');
check((await gcall('POST', `/api/group/${g1.code}/join`, { player: p1, body: { name: 'ꜰᴜᴄᴋ' } })).status === 400, 'join with a rude name');
check((await gcall('POST', `/api/group/zzzzzzzzzzzzzz/join`, { player: p1, body: { name: 'Tester One' } })).status === 404, 'join unknown group');
check((await gcall('GET', `/api/group/'or 1=1`)).status === 404, 'malformed code');
check((await gcall('POST', `/api/group/${g1.code}/join`, { player: p1, body: { name: 'Tester One' } })).ok, 'p1 joins');
const p11 = id();
check((await gcall('POST', `/api/group/${g1.code}/join`, { player: p11, body: { name: 'Second' } })).ok, 'p11 joins');
let gb = await (await gcall('GET', `/api/group/${g1.code}`, { player: p1 })).json();
check(gb.name === 'Night Owls' && gb.member === true && gb.members === 2 && gb.played === 1, `group board: ${JSON.stringify(gb)}`);
check(gb.today.length === 1 && gb.today[0].me && gb.today[0].name === 'Tester One' && gb.today[0].tries >= 1 && gb.today[0].player === undefined, `group today: ${JSON.stringify(gb.today)}`);
check(gb.points.length === 1 && gb.points[0].points === 4 && gb.admin === false && gb.hidden === undefined, `group points: ${JSON.stringify(gb.points)}`);
// One group per player: joining another leaves the first.
check((await gcall('POST', `/api/group/${g2.code}/join`, { player: p11, body: { name: 'Second' } })).ok, 'p11 joins group 2');
gb = await (await gcall('GET', `/api/group/${g1.code}`, { player: p11 })).json();
check(gb.members === 1 && gb.member === false, `one group per player: ${JSON.stringify(gb)}`);
// Admin: wrong or missing secret refused; rename; hide (and only the admin sees who is hidden).
check((await gcall('POST', `/api/group/${g1.code}/admin`, { body: { secret: g2.admin, name: 'Taken Over' } })).status === 403, 'other group admin secret');
check((await gcall('POST', `/api/group/${g1.code}/admin`, { body: { name: 'Taken Over' } })).status === 403, 'admin without secret');
check((await gcall('POST', `/api/group/${g1.code}/admin`, { body: { secret: g1.admin, name: 'Shit Club' } })).status === 400, 'admin rename to a rude name');
check((await gcall('POST', `/api/group/${g1.code}/admin`, { body: { secret: g1.admin, name: 'Early Birds' } })).ok, 'admin rename');
const tag1 = gb.today.find((r: { name: string }) => r.name === 'Tester One')?.tag;
check((await gcall('POST', `/api/group/${g1.code}/admin`, { body: { secret: g1.admin, hide: { tag: 'DROP', hidden: true } } })).status === 400, 'admin hide bad tag');
check((await gcall('POST', `/api/group/${g1.code}/admin`, { body: { secret: g1.admin, hide: { tag: tag1, hidden: true } } })).ok, 'admin hide');
gb = await (await gcall('GET', `/api/group/${g1.code}`, { player: p1 })).json();
check(gb.name === 'Early Birds' && gb.today.length === 0 && gb.members === 0 && gb.hidden === undefined, `hidden entry still shown: ${JSON.stringify(gb)}`);
const ga = await (await gcall('GET', `/api/group/${g1.code}`, { admin: g1.admin })).json();
check(ga.admin === true && ga.hidden?.length === 1 && ga.hidden[0].tag === tag1, `admin view of hidden: ${JSON.stringify(ga)}`);
// Leave and join again: a hide stays.
check((await gcall('POST', '/api/group/leave', { player: p1 })).ok, 'leave');
await gcall('POST', `/api/group/${g1.code}/join`, { player: p1, body: { name: 'Tester One' } });
gb = await (await gcall('GET', `/api/group/${g1.code}`, { player: p1 })).json();
check(gb.today.length === 0, 'leave + join undid the admin hide');
check((await gcall('POST', `/api/group/${g1.code}/admin`, { body: { secret: g1.admin, hide: { tag: tag1, hidden: false } } })).ok, 'admin unhide');
check((await gcall('POST', '/api/group/leave', { player: p11 })).ok && (await gcall('POST', '/api/group/leave', { player: p11 })).ok, 'leave twice is fine');

// 12. Challenge links: signed, today's server-side best only, tamper-proof.
const ch = await (await gcall('POST', '/api/challenge', { player: p1 })).json();
check(typeof ch.id === 'string' && ch.name === 'Tester One' && ch.score > 0, `challenge: ${JSON.stringify(ch)}`);
const chg = await (await gcall('GET', `/api/challenge/${ch.id}`)).json();
check(chg.name === 'Tester One' && chg.score === ch.score && chg.open === true, `challenge read: ${JSON.stringify(chg)}`);
const [cb, cs] = ch.id.split('.');
const fake = Buffer.from(Buffer.from(cb, 'base64url').toString().replace(/\|\d+\|/, '|999999|')).toString('base64url');
check((await gcall('GET', `/api/challenge/${fake}.${cs}`)).status === 404, 'challenge with an edited score');
check((await gcall('POST', '/api/challenge', { player: id() })).status === 404, 'challenge without a score today');

// 13. Link pages: per-link Open Graph tags from the server, og:image unchanged; bad links get the normal page.
const og = (html: string, p: string) => new RegExp(`property="${p}" content="([^"]*)"`).exec(html)?.[1];
const gpage = await (await fetch(`${BASE}/g/${g1.code}`)).text();
check(gpage.includes('<canvas') && og(gpage, 'og:title') === "Early Birds: today's Echo Pup board" && /\/og\.png(\?v=\d+)?$/.test(og(gpage, 'og:image') ?? ''), `group page OG: ${og(gpage, 'og:title')}`);
const cpage = await (await fetch(`${BASE}/c/${ch.id}`)).text();
check(og(cpage, 'og:title') === `Tester One flew ${ch.score.toLocaleString('en-US')}. Beat that.` && og(cpage, 'og:description') === 'Same cave for everyone today. One button. No sign-up.', `challenge page OG: ${og(cpage, 'og:title')}`);
const bogus = await fetch(`${BASE}/c/${fake}.${cs}`);
check(bogus.ok && og(await bogus.text(), 'og:title') === 'Echo Pup', 'tampered challenge page keeps the default tags');
check(og(await (await fetch(`${BASE}/g/zzzzzzzzzzzzzz`)).text(), 'og:title') === 'Echo Pup', 'unknown group page');

// 14. Group creation is limited per IP (5 a day).
const ip2 = `10.250.${rnd()}.${rnd()}`;
const creates: number[] = [];
for (let i = 0; i < 6; i++) creates.push((await gcall('POST', '/api/group', { body: { name: `Spam Group ${i}` }, ip: ip2 })).status);
check(creates.slice(0, 5).every((st) => st === 200) && creates[5] === 429, `group create limit: ${creates}`);

// 15. The week race, the place preview and "next up" (docs/leaderboard-plan.md). Two names on one device, one on another.
const dev = `dev${id()}`;
const week = isoWeek(Date.now());
const daily: { player: string; score: number; body: Record<string, unknown> }[] = [];
for (const [name, d] of [['Week One', dev], ['Week Two', dev], ['Week Three', `dev${id()}`]]) {
  const player = id();
  const t = await ticket('daily', player);
  const run = shortRun(t.seed, 'daily', t.day, t.ticket);
  await waitFor(run);
  const r = await (await post({ player, name, ticket: t.ticket, run, dev: d })).json();
  check(r.ok && r.points?.added === true && r.points.total >= 10 && 'next' in r, `daily reply with points: ${JSON.stringify(r)}`);
  daily.push({ player, score: run.score, body: r });
}
// A second run the same day adds nothing.
const rerun = await ticket('daily', daily[0].player);
const againRun = shortRun(rerun.seed, 'daily', rerun.day, rerun.ticket);
await waitFor(againRun);
const r2 = await (await post({ player: daily[0].player, name: 'Week One', ticket: rerun.ticket, run: againRun, dev })).json();
check(r2.ok && r2.points?.added === false, `second daily run adds no 10: ${JSON.stringify(r2.points)}`);
const pts = await (await fetch(`${BASE}/api/board?b=points:${week}`, { headers: { 'x-player': daily[1].player } })).json();
check(pts.me?.days === 1 && pts.me.score >= 10 && pts.top.every((r: { rank: number; days: number; score: number }) => r.rank >= 1 && r.days >= 1 && r.score >= 10), `points list: ${JSON.stringify(pts.me)}`);
check(!JSON.stringify(pts).includes(daily[0].player), 'points list leaks ids');
const today = daily[0].body.ranks as Record<string, unknown>;
const boardName = Object.keys(today)[0];
const pre = await (await fetch(`${BASE}/api/board?b=${boardName}&score=999999`, { headers: { 'x-player': daily[2].player } })).json();
check(pre.preview?.rank === 1 && pre.preview.total >= 3, `preview of a huge score: ${JSON.stringify(pre.preview)}`);
const low = await (await fetch(`${BASE}/api/board?b=${boardName}&score=1`, { headers: { 'x-player': daily[2].player } })).json();
check(low.preview?.rank === low.preview?.total, `preview of a tiny score is last: ${JSON.stringify(low.preview)}`);

// 16. The finishable Daily cave, only when the switch in src/config.ts is on for today (the server must be built with it).
if (escapeRule('daily', new Date().toISOString().slice(0, 10))) {
  const player = id();
  const t = await ticket('daily', player);
  // Some pilot in the list gets out of most caves; if none does, say so rather than pass quietly.
  let run;
  for (let skill = 1; skill <= 8 && !run; skill++) {
    const g = play(t.seed, skill, -1, Infinity, (x) => ((x.mode = 'daily'), (x.day = t.day!)));
    if (g.escaped) run = { ...g.lastRecord!, ticket: t.ticket };
  }
  check(!!run, "no test pilot gets out of today's cave: escape not tested");
  if (run) {
    await waitFor(run);
    const short = await post({ player, name: 'Way Out', ticket: t.ticket, run: { ...run, ticks: run.ticks - 120, taps: run.taps.filter((x) => x <= run.ticks - 120) } });
    check(short.status === 422, `a run that stops before the way out: ${short.status}`);
    const r = await (await post({ player, name: 'Way Out', ticket: t.ticket, run })).json();
    check(r.ok && r.score === run.score && r.score > 2500, `escaped daily run: ${JSON.stringify(r)}`);
  }
  console.log('api: daily finish tested');
}

// 10. Rate limits: tickets (60/min) and board reads (120/min) per IP.
let limited = 0;
for (let i = 0; i < 260; i++) if ((await fetch(`${BASE}/api/ticket?mode=endless`, { method: 'POST', headers: { 'x-player': id() } })).status === 429) limited++;
check(limited > 0, '260 tickets in a burst, none limited');
const reads: number[] = [];
for (let b = 0; b < 6; b++) reads.push(...(await Promise.all(Array.from({ length: 100 }, () => fetch(`${BASE}/api/board?b=all`).then((r) => r.status))))); // 600 > the 480/min limit
check(reads.includes(429), '600 board reads in a burst, none limited');
console.log(`api: ${fails} failures (rate-limited ${limited}/260 tickets, ${reads.filter((s) => s === 429).length}/600 board reads)`);
process.exit(fails ? 1 : 0);
