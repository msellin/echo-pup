// The Daily cave with a way out: stars, daylight, the flight out, the win and crash cards, at 5 sizes, with a fake server.
// Needs a build with the switch on, served on port 8790 (dev/tools/README.md), then:
//   node dev/tools/finish-shots.cjs <folder for pictures> [en|et] [WxH] [port 8790]
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(__dirname + '/play-names.cjs', 'utf8');
const exe = eval('(()=>{' + src.slice(src.indexOf('const fs='), src.indexOf('(async()=>')).replace(/;\s*$/, '') + ';return exe})()');
const { chromium } = require('/Users/margussellin/www/codename/node_modules/playwright-core');
const [out, lang = 'en', only = '', PORT = 8790] = process.argv.slice(2);
const sizes = [[390, 844], [320, 568], [320, 460], [568, 320], [820, 1180], [1180, 820], [1440, 900]].filter(([w, h]) => !only || only === `${w}x${h}`);
fs.mkdirSync(out, { recursive: true });
setTimeout(() => { console.error('timed out'); process.exit(2); }, 280000).unref();
(async () => {
  const b = await chromium.launch({ executablePath: exe, headless: true });
  await Promise.all(sizes.map(async ([w, h]) => {
    const n = `${w}x${h}-${lang}`, phone = w < 1400, errs = []; let best = 0, sent = 0, last = 0;
    const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone })).newPage(); p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => errs.push(e.message));
    const day = process.env.DAY || new Date().toISOString().slice(0, 10); // DAY=2026-12-25: as if it were that day
    if (process.env.DAY) await p.clock.install({ time: day + 'T10:00:00Z' });
    // Earlier days of this week, for the week row.
    await p.addInitScript(() => { if (localStorage.getItem('ping.caves.v1')) return; const t = Date.now(), d = (k) => new Date(t - k * 864e5).toISOString().slice(0, 10); localStorage.setItem('ping.caves.v1', JSON.stringify({ days: { [d(1)]: { m: 380, stars: 2, score: 1500, out: false, quiet: false }, [d(2)]: { m: 500, stars: 3, score: 4100, out: true, quiet: true } }, out: 0, quiet: 0 })); });
    await p.route('**/api/**', (r) => {
      const u = new URL(r.request().url()), send = (o) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
      if (u.pathname === '/api/ticket') { const m = u.searchParams.get('mode'); return send({ ticket: Buffer.from(JSON.stringify({ p: 'x'.repeat(20) })).toString('base64') + '.' + Math.random(), seed: 7, day: m === 'daily' ? day : null, quiet: m === 'daily' ? 3870 : undefined, build: 'proto-11' }); }
      if (u.pathname === '/api/score') { const s = (best = Math.max(best, (last = r.request().postDataJSON().run.score))); return send({ ok: true, ranks: { ['daily:' + day]: { score: s, total: 12, rank: 3 } }, next: { name: lang === 'et' ? 'Maximilian-Aleksander' : 'Jaanika', gap: 38 }, points: { total: 70, added: !sent++ } }); }
      if (u.pathname === '/api/board') return send({ top: [], bots: [], me: sent ? { rank: 3, score: best, total: 12, tag: 'ab' } : null });
      return send({ ok: true });
    });
    const s = (k) => p.screenshot({ path: path.join(out, `${k}-${n}.png`) });
    const press = async (q) => { await p.waitForTimeout(400); const l = p.locator(q); if (phone) await l.tap(); else await l.click(); };
    const check = async (k) => {
      const bad = await p.evaluate(() => {
        const vis = (e) => e.offsetParent && getComputedStyle(e).visibility !== 'hidden';
        const c = document.querySelector('#dp .card'), r = c.getBoundingClientRect(), o = [];
        if (r.top < -0.5 || r.left < -0.5 || r.bottom > innerHeight + 0.5 || r.right > innerWidth + 0.5) o.push(`card ${Math.round(r.top)}..${Math.round(r.bottom)} of ${innerHeight}`);
        for (const e of c.querySelectorAll('*')) { if (!vis(e) || e.closest('svg') || e.closest('.score')) continue; const q = e.getBoundingClientRect(); if (q.width && (q.left < r.left - 0.5 || q.right > r.right + 0.5 || q.top < r.top - 0.5 || q.bottom > r.bottom + 0.5)) o.push('outside card: ' + (e.className || e.tagName)); if (e.tagName === 'BUTTON' && q.height < 43.5) o.push('small: ' + e.className); if (e.scrollWidth > e.clientWidth + 1 && e.tagName === 'BUTTON') o.push('cut text: ' + e.className); }
        return o;
      });
      if (k !== 'save' && await p.evaluate(() => { const m = document.querySelector('#mute').getBoundingClientRect(), c = document.querySelector('#dp .card').getBoundingClientRect(); return m.width && c.left < m.right && c.right > m.left && c.top < m.bottom && c.bottom > m.top; })) bad.push('covers the sound button');
      if (k !== 'save' && await p.evaluate(() => { const m = document.querySelector('#home').getBoundingClientRect(), c = document.querySelector('#dp .card').getBoundingClientRect(); return !m.width || (c.left < m.right && c.right > m.left && c.top < m.bottom && c.bottom > m.top); })) bad.push('Home button missing or covered');
      if (bad.length) errs.push(k + ': ' + [...new Set(bad)].join(', '));
    };
    // Put the bat `m` metres in, in the middle of the cave, and let it fly there on its own.
    const to = (m, score) => p.evaluate(([m, score]) => new Promise((res) => {
      const g = window.__ping; const mid = () => { let c = 0, f = 600; for (const s of g.cave.segs) if (s.minX <= g.px && s.maxX >= g.px) { const y = (s.y1 + s.y2) / 2; if (s.kind === 'ceiling' || (s.kind === 'spike' && s.feat.top)) c = Math.max(c, y); else f = Math.min(f, y); } return (c + f) / 2; };
      window.__hold = true; g.score = score;
      const f = () => { if (!window.__hold || g.phase !== 'run') return; g.py = mid(); g.vy = 0; requestAnimationFrame(f); };
      g.px = m * 20 - 150; g.cave.ensure(g.px + 2400); f(); const w = () => (g.px >= m * 20 || g.phase !== 'run' ? res() : requestAnimationFrame(w)); w();
    }), [m, score]);
    const crash = async () => { await p.evaluate(() => { window.__hold = false; __ping.py = -100; }); await p.waitForTimeout(1600); };
    const run = async (q) => { await press(q); await p.waitForFunction(() => __ping.phase === 'run'); };
    const tap = () => (phone ? p.touchscreen.tap(w / 2, 90) : p.mouse.click(w / 2, 90));
    await p.goto(`http://localhost:${PORT}/?lang=${lang}`); await p.waitForTimeout(1500); await s('01-start');
    await press('#help'); await p.waitForTimeout(300); await s('02-help'); await press('#hp .x');
    await run('#mode [data-mode=daily]'); await to(162, 240); await crash(); await s('03-crash-no-star'); await check('no star');
    await run('#dp .again'); await to(192, 420); await tap(); await p.waitForTimeout(120); await s('04-star-ahead'); await p.waitForTimeout(700); await s('05-star-got'); await to(312, 900); await crash(); await s('06-crash-one-star'); await check('one star');
    await press('#dp .save'); await p.waitForTimeout(700); await s('07-save'); await check('save'); await p.locator('#dpname').fill('Mari'); await press('#dp .send'); await p.waitForTimeout(900); await s('08-crash-saved'); await check('saved');
    await run('#dp .again'); await to(300, 850); await tap(); await p.waitForTimeout(250); await s('09-best-mark'); await to(438, 1150); await tap(); await p.waitForTimeout(100); await s('10-daylight'); await to(484, 1290); await tap(); await p.waitForTimeout(150); await s('11-way-out');
    await p.waitForFunction(() => __ping.escaped); await p.waitForTimeout(450); await s('12-out-1'); await tap(); await p.waitForTimeout(500); await s('13-out-2'); await tap(); await p.waitForTimeout(250);
    if (await p.evaluate(() => __ping.phase !== 'dead')) errs.push('a tap skipped the win');
    await p.waitForTimeout(1900); await s('14-win-first'); await check('win first');
    await run('#dp .again'); await to(497, 1210); await p.waitForFunction(() => __ping.escaped); await p.waitForTimeout(3200); await s('15-win-second'); await check('win second');
    await press('#dp .save'); await p.waitForTimeout(600); await press('#dp .send'); await p.waitForTimeout(900); await s('16-win-saved'); await check('win saved'); if (last < 3800) errs.push('the skipped better run was not sent: ' + last);
    // Share: the poster and its buttons fit; Home: back to the start screen, both caves to choose from.
    await press('#dp .share'); await p.waitForTimeout(900); await s('16-share');
    const share = await p.evaluate(() => { const c = document.querySelector('#gp .wb').getBoundingClientRect(), i = document.querySelector('#gp .poster'), b = [...document.querySelectorAll('#gp .row button')]; return { fits: c.top >= 0 && c.bottom <= innerHeight, seen: b.length > 1 && b.every((e) => !e.disabled && e.getBoundingClientRect().bottom <= innerHeight), pic: i.naturalWidth + 'x' + i.naturalHeight, src: i.src }; });
    if (!share.fits || !share.seen || share.pic !== '1080x1350') errs.push('share panel ' + JSON.stringify({ ...share, src: '' }));
    fs.writeFileSync(path.join(out, `poster-${n}.jpg`), Buffer.from(share.src.split(',')[1], 'base64'));
    await press('#gp .x'); await p.waitForTimeout(300); await press('#home'); await p.waitForTimeout(600); await s('16-home');
    if (await p.evaluate(() => __ping.phase !== 'ready' || !document.querySelector('#mode [data-mode=endless]').offsetParent)) errs.push('Home does not lead to the start screen');
    // The same from the leaderboard, opened on the end screen.
    await run('#mode [data-mode=daily]'); await to(60, 200); await crash(); await p.evaluate(() => document.querySelector('#lbbtn').click()); await p.waitForTimeout(600); await s('16-board-home'); await press('#lb .tohome'); await p.waitForTimeout(600);
    if (await p.evaluate(() => __ping.phase !== 'ready' || document.querySelector('#lb').classList.contains('open') || !document.querySelector('#mode [data-mode=endless]').offsetParent)) errs.push('leaderboard Home does not lead to the start screen');
    await run('#mode [data-mode=daily]'); await to(497, 2000); await p.waitForFunction(() => __ping.escaped); await p.waitForTimeout(3200); await s('17-win-crown'); await check('win crown');
    await run('#dp .again'); await to(255, 700); await crash(); await s('18-crash-after-win'); await check('crash after win');
    await press('#dp .other'); await p.waitForTimeout(800); await s('19-start-after-win');
    await press('#lbbtn'); await p.waitForTimeout(500); await press('#lb .mine'); await p.waitForTimeout(300); await s('20-mystats');
    // The quiet win (over 4,000) was not submitted. An Endless score in between must not lose it.
    await press('#lb .close'); await p.waitForTimeout(400); await run('#mode [data-mode=endless]'); await to(60, 300); await crash(); await press('#dp .send'); await p.waitForTimeout(900);
    if (last > 1000) errs.push('the Endless submit sent ' + last);
    await s('21-endless-end'); await check('endless end');
    await press('#dp .other'); await p.waitForTimeout(800); await run('#mode [data-mode=daily]'); await to(60, 200); await crash(); await press('#dp .save'); await p.waitForTimeout(700); await press('#dp .send'); await p.waitForTimeout(900);
    if (last < 4000) errs.push('an Endless submit lost the skipped Daily run: ' + last);
    // A win with no star: from the cave of 25 December, getting out alone gives none.
    if (day >= '2026-12-25') {
      await p.evaluate(() => localStorage.removeItem('ping.caves.v1')); await p.reload(); await p.waitForTimeout(1500);
      await run('#mode [data-mode=daily]'); await to(497, 100); await p.waitForFunction(() => __ping.escaped); await p.waitForTimeout(3200); await s('22-win-no-star'); await check('win no star');
      const no = await p.evaluate(() => ({ stars: __ping.stars, lit: document.querySelectorAll('#dp .stars .on').length, won: !!document.querySelector('#dp .card.won') }));
      if (no.stars || no.lit || !no.won) errs.push('a win with no star: ' + JSON.stringify(no));
    }
    console.log(n, errs.length ? 'FAIL' : 'ok', errs.join(' | '));
  }));
  process.exit(0);
})().catch((e) => { console.error(e.message.slice(0, 400)); process.exit(1); });
