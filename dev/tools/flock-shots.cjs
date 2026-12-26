// The others in Way home (src/way.ts): list, start screen, win and crash cards, the challenge link and its panels. The API is faked; nothing is stored.
// Needs a copy of `dist` served, then: node dev/tools/flock-shots.cjs <folder> [en|et] [WxH] [port]
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(__dirname + '/play-names.cjs', 'utf8');
const exe = eval('(()=>{' + src.slice(src.indexOf('const fs='), src.indexOf('(async()=>')).replace(/;\s*$/, '') + ';return exe})()');
const { chromium } = require('/Users/margussellin/www/codename/node_modules/playwright-core');
const [out, lang = 'en', size = '390x844', PORT = 8790] = process.argv.slice(2);
const [w, h] = size.split('x').map(Number);
fs.mkdirSync(out, { recursive: true });
const SEEDS = [...fs.readFileSync(__dirname + '/../../src/wayhome-caves.ts', 'utf8').matchAll(/seed: (\d+)/g)].map((m) => +m[1]);
const bat = (name, cave, friend, scores = {}) => ({ name, cave, friend, scores });
const WAY = { me: { cave: 6, name: 'Margus' }, bats: [bat('Wwwwwwwwwwwwww', 9, false), bat('Mari', 8, true, { [SEEDS[5]]: 730 }), bat('Jaan', 7, true), bat(null, 6, false), bat('Kati', 5, false)], far: { name: 'Wwwwwwwwwwwwww', cave: 23, me: false, home: false }, news: { kind: 'beat', name: 'Wwwwwwwwwwwwww', cave: 3, score: 700, mine: 300 }, now: 2e12 };
(async () => {
  const b = await chromium.launch({ executablePath: exe, headless: true });
  const bad = [];
  const page = async (saved, url, way = WAY, reply = { ok: true, first: false, passed: { name: 'Jaan' }, next: { name: 'Mari', score: 730 } }) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 1400, isMobile: w < 1400, serviceWorkers: 'block' })).newPage(); p.setDefaultTimeout(9000);
    p.sent = [];
    p.on('pageerror', (e) => bad.push(e.message));
    await p.route('**/c/**', async (r) => r.fulfill({ status: 200, contentType: 'text/html', body: fs.readFileSync(__dirname + '/../../dist/index.html', 'utf8') }));
    await p.route('**/api/**', (r) => {
      const q = r.request(), u = new URL(q.url()).pathname, json = (o, s = 200) => r.fulfill({ status: s, contentType: 'application/json', body: JSON.stringify(o) });
      if (q.method() === 'POST') p.sent.push(u + ' ' + (q.postData() || '').slice(0, 60));
      if (u === '/api/way') return q.method() === 'POST' ? json(reply) : json(way);
      if (u === '/api/way/link') return json({ id: 'd3x0ZXN0dGVzdHRlc3Q.abcdefghijkl', score: 640 });
      if (u.startsWith('/api/challenge/')) return json({ cave: 8, seed: SEEDS[7], name: 'Mari', score: 640, open: true });
      return json({});
    });
    await p.addInitScript((s) => { if (sessionStorage.x) return; sessionStorage.x = 1; for (const k in s) localStorage.setItem(k, typeof s[k] === 'string' ? s[k] : JSON.stringify(s[k])); }, saved);
    await p.goto(`http://localhost:${PORT}${url}${url.includes('?') ? '&' : '?'}lang=${lang}`); await p.waitForTimeout(1200);
    return p;
  };
  const shot = (p, k) => p.screenshot({ path: path.join(out, `${k}-${size}-${lang}.png`) });
  const fits = async (p, k, box) => {
    const o = await p.evaluate((box) => {
      const c = document.querySelector(box), r = c.getBoundingClientRect(), o = [];
      if (!r.width) return [box + ' is not there'];
      if (r.top < -0.5 || r.left < -0.5 || r.bottom > innerHeight + 0.5 || r.right > innerWidth + 0.5) o.push(`${box} ${Math.round(r.top)}..${Math.round(r.bottom)} of ${innerHeight}`);
      for (const e of c.querySelectorAll('button, p, h2, span, input')) {
        const q = e.getBoundingClientRect(); if (!q.width || e.closest('.score, .nudge')) continue; // the nudge's ribbon hangs over the edge on purpose
        const scrolled = e.closest('#wh .grid'); if (innerHeight <= 380 && e.closest('#wh .crowd')) continue; // one row that scrolls sideways
        if (q.left < r.left - 0.5 || q.right > r.right + 0.5 || (!scrolled && (q.top < r.top - 0.5 || q.bottom > r.bottom + 0.5))) o.push('outside: ' + e.className + ' ' + e.textContent.slice(0, 30));
        if (e.tagName === 'BUTTON' && (q.height < 43.5 || e.scrollWidth > e.clientWidth + 1 || e.scrollHeight > e.clientHeight + 1)) o.push('button: ' + e.className + ' ' + e.textContent.slice(0, 30));
      }
      const g = document.querySelector('#wh.open .grid'); if (g && g.clientHeight < 130) o.push('caves in view only ' + g.clientHeight + ' px');
      return o;
    }, box);
    if (o.length) bad.push(`${k}: ${[...new Set(o)].join(', ')}`);
  };
  const want = async (p, k, q, re) => { const s = await p.evaluate((q) => { const e = document.querySelector(q); return e && e.getClientRects().length ? e.textContent : '(hidden)'; }, q); if (lang === 'en' && !re.test(s)) bad.push(`${k}: ${q} says "${s}"`); return s; };
  // A flight that ends now: `out` through the way out, else into the floor.
  const end = async (p, out) => { await p.waitForFunction(() => __ping.phase === 'run'); await p.evaluate((out) => { const g = __ping; if (out) { g.px = g.finishM * 20 - 2; g.escaped = true; g.score = 640; g.end(null); } else { g.score = 40; g.py = -100; } }, out); await p.waitForTimeout(2600); };
  const press = (p, q) => (w < 1400 ? p.locator(q).tap() : p.locator(q).click());
  const caves = Object.fromEntries(SEEDS.slice(0, 5).map((s) => [s, { score: [270, 290, 340, 370, 430][SEEDS.indexOf(s)], stars: 2, m: 300, out: true, skipped: false, crashes: 3 }]));
  const mine = { 'ping.wayhome.v3': { caves, far: 6 }, 'ping.name.v1': 'Margus', 'ping.way.seen.v1': 1 };
  await Promise.all([
    (async () => { // the start screen's news, the list, then a win with all lines
      const p = await page(mine, '/'); await shot(p, 'start'); await want(p, 'start', '#mode [data-mode=home] small', /Wwwwwwwww… beat your 300 in cave 3/);
      await fits(p, 'start', '#mode');
      await press(p, '#mode .caves'); await p.waitForTimeout(500); await shot(p, 'list'); await fits(p, 'list', '#wh .panel');
      await want(p, 'list', '#wh .far', /Furthest so far: Wwwwwwwwwwwwww, cave 23/); await want(p, 'list', '#wh .crowd', /^Friends.*Mari: cave 8.*Near you.*a bat with no name: cave 6/);
      await press(p, '#wh .x'); await press(p, '#mode [data-mode=home]'); await p.waitForTimeout(700); await shot(p, 'fly');
      await end(p, true); await shot(p, 'win'); await want(p, 'win', '#dp .rival', /^You passed Jaan! Mari has 730 here\.$/); await fits(p, 'win', '#dp .card');
      if (!p.sent.some((s) => s.startsWith('/api/way '))) bad.push('the flight was not sent: ' + p.sent);
      await press(p, '#dp .share'); await p.waitForTimeout(700); await shot(p, 'send'); await fits(p, 'send', '#gp .wb');
    })(),
    (async () => { // a friend's link, never flown before: straight into cave 8, three crashes, cave 1, then a win there
      const p = await page({}, '/c/d3x0ZXN0dGVzdHRlc3Q.abcdefghijkl'); await shot(p, 'link'); await fits(p, 'link', '#gp .wb'); await want(p, 'link', '#gp .big', /Mari got out with 640 points\. Can you\?/);
      if (!p.sent.some((s) => s.startsWith('/api/way/friend'))) bad.push('friends were not joined');
      await press(p, '#gp .go');
      for (let i = 0; i < 3; i++) { await end(p, false); if (i < 2) await press(p, '#dp .again'); }
      await shot(p, 'crash'); await fits(p, 'crash', '#dp .card'); await want(p, 'crash', '#dp .rival', /Mari got out of here: 640 points/); await want(p, 'crash', '#dp .skip', /Start from cave 1/);
      const cave = await p.evaluate(() => __ping.caveNo); if (cave !== 8) bad.push('the link opened cave ' + cave);
      await press(p, '#dp .again'); await end(p, true); await shot(p, 'guestwin'); await fits(p, 'guestwin', '#dp .card'); await want(p, 'guestwin', '#dp .again', /Beat Mari's 640/); await want(p, 'guestwin', '#dp .redo', /Fly cave 1/);
      const far = await p.evaluate(() => JSON.parse(localStorage['ping.wayhome.v3']).far); if (far !== 1) bad.push('a guest flight opened caves up to ' + far);
      await press(p, '#dp .again'); await p.waitForFunction(() => __ping.phase === 'run'); if (await p.evaluate(() => __ping.caveNo) !== 8) bad.push('beat it: another cave');
      await p.evaluate(() => { const g = __ping; g.px = g.finishM * 20 - 2; g.escaped = true; g.score = 700; g.end(null); }); await p.waitForTimeout(2600); await shot(p, 'guestbeat'); await fits(p, 'guestbeat', '#dp .card'); await want(p, 'guestbeat', '#dp .won', /You beat Mari!/); await want(p, 'guestbeat', '#dp .again', /Send it back to Mari/);
      await press(p, '#dp .again'); await p.waitForTimeout(500); await shot(p, 'name'); await fits(p, 'name', '#gp .wb');
    })(),
    (async () => { // first win, no name: asked once between two caves; both buttons fly on
      const p = await page({}, '/'), at = () => p.evaluate(() => `${__ping.phase} ${__ping.caveNo} ${document.querySelector('#gp').classList.contains('open') ? 'asks' : 'quiet'}`);
      const is = async (k, w2) => { await p.waitForTimeout(700); const s = await at(); if (s !== w2) bad.push(`${k}: ${s}, not ${w2}`); };
      const next = async (k, w2) => { await press(p, '#dp .again'); await is(k, w2); };
      const again = async () => { await p.evaluate(() => { localStorage.removeItem('ping.way.asked.v1'); }); await p.reload(); await p.waitForTimeout(1200); await press(p, '#mode [data-mode=home]'); }; // a new visit, not asked yet
      const start = p.locator('#mode [data-mode=home]'); await (w < 1400 ? start.tap() : start.click()); await end(p, true); await p.waitForTimeout(900);
      await next('ask', 'dead 1 asks'); await shot(p, 'ask'); await fits(p, 'ask', '#gp .wb'); await want(p, 'ask', '#gp h2', /^Pick a name$/);
      await press(p, '#gp .go'); await is('ask empty', 'dead 1 asks');
      await press(p, '#gp .x'); await is('ask closed', 'dead 1 quiet'); await next('ask only once', 'run 2 quiet');
      await again(); await end(p, false); await p.waitForTimeout(900); await next('after a crash', 'run 2 quiet');
      await end(p, true); await p.waitForTimeout(900); await next('ask 2', 'dead 2 asks'); await press(p, '#gp .no'); await is('not now', 'run 3 quiet');
      await again(); await end(p, true); await p.waitForTimeout(900); await next('ask 3', 'dead 3 asks'); await p.locator('#gp .pname').fill('Mari'); await press(p, '#gp .go'); await is('saved', 'run 4 quiet');
      if (!p.sent.some((s) => s.includes('/api/way/name') && s.includes('Mari'))) bad.push('the name was not sent'); await end(p, true); await p.waitForTimeout(900); await next('has a name', 'run 5 quiet');
    })(),
    (async () => { // nobody else, no name yet: no empty boxes, and the name button
      const p = await page({ 'ping.wayhome.v3': mine['ping.wayhome.v3'] }, '/', { me: null, bats: [], far: null, news: null, now: 5 });
      await press(p, '#mode .caves'); await p.waitForTimeout(400); await shot(p, 'alone'); await fits(p, 'alone', '#wh .panel');
      await want(p, 'alone', '#wh .far', /^\(hidden\)$/); await want(p, 'alone', '#wh .crowd', /^\(hidden\)$/); await want(p, 'alone', '#wh .name', /Pick a name/);
    })(),
  ].map((x) => x.catch((e) => bad.push(e.message.slice(0, 300)))));
  await b.close(); console.log(size, lang, bad.length ? 'FAIL ' + bad.join(' | ') : 'ok'); process.exit(bad.length ? 1 : 0);
})();
