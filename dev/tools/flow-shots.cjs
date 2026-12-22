// Screenshots of the start, submit and result screens at 4 sizes, with a fake leaderboard server (nothing leaves this machine).
// PORT=5199 npm run dev, then: node dev/tools/flow-shots.cjs <output folder> [en|et]
const { chromium } = require('/Users/margussellin/www/codename/node_modules/playwright-core');
const fs = require('fs'), path = require('path'), os = require('os');
const c = os.homedir() + '/Library/Caches/ms-playwright';
const find = (p, n = 0) => { if (n > 6) return null; for (const e of fs.readdirSync(p, { withFileTypes: true })) { const q = path.join(p, e.name); if (e.isFile() && /^(Google Chrome for Testing|Chromium)$/.test(e.name) && q.includes('MacOS')) return q; if (e.isDirectory() && !/Frameworks|Resources/.test(e.name)) { const r = find(q, n + 1); if (r) return r; } } return null; };
const exe = fs.readdirSync(c).filter((d) => d.startsWith('chromium-')).sort((a, b) => b.split('-')[1] - a.split('-')[1]).map((d) => find(path.join(c, d))).find(Boolean);
const out = process.argv[2], lang = process.argv[3] || 'en';
const sizes = [[390, 844], [320, 568], [844, 390], [1440, 900]];
setTimeout(() => { console.error('timed out'); process.exit(2); }, 75000).unref();
(async () => {
  const b = await chromium.launch({ executablePath: exe, headless: true });
  await Promise.all(sizes.map(async ([w, h]) => {
    const n = `${w}x${h}${lang === 'en' ? '' : '-' + lang}`;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: w < 1000 ? 2 : 1, hasTouch: w < 1000, isMobile: w < 1000 });
    const p = await ctx.newPage(); p.setDefaultTimeout(6000); const errs = [], posts = []; let mode = 'ok', best = 0;
    p.on('pageerror', (e) => errs.push(e.message));
    await p.route('**/api/**', async (r) => {
      const u = new URL(r.request().url()); const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' };
      const send = (o) => r.fulfill({ status: 200, headers: cors, contentType: 'application/json', body: JSON.stringify(o) });
      if (r.request().method() === 'OPTIONS') return r.fulfill({ status: 204, headers: cors });
      const day = new Date().toISOString().slice(0, 10);
      if (u.pathname === '/api/ticket') { const m = u.searchParams.get('mode'); return send({ ticket: Buffer.from(JSON.stringify({ p: 'x'.repeat(20) })).toString('base64') + '.' + Math.random(), seed: 7 + Math.floor(Math.random() * 1e6) * 0, day: m === 'daily' ? day : null, build: 'proto-7' }); }
      if (u.pathname === '/api/score') { const d = r.request().postDataJSON(); posts.push(d.name + ':' + d.run.score); if (mode === 'offline') return r.abort(); if (mode === 'slow') await new Promise((s) => setTimeout(s, 2500)); best = Math.max(best, d.run.score); const k = { score: best, total: 9 }; return send({ ok: true, ranks: d.run.mode === 'daily' ? { ['daily:' + day]: { rank: 3, ...k } } : { 'week:x': { rank: 4, ...k }, all: { rank: 9, ...k } } }); }
      return send({ top: [], me: null });
    });
    const s = (k) => p.screenshot({ path: path.join(out, `${k}-${n}.png`) });
    const over = async (k) => { const o = await p.evaluate(() => [...document.querySelectorAll('#dp .card, #dp .card *:not(.score, .score *), #modebar, #modebar *')].filter((e) => e.offsetParent).filter((e) => { const q = e.getBoundingClientRect(); return q.width && (q.left < 0 || q.top < 0 || q.right > innerWidth + 0.5 || q.bottom > innerHeight + 0.5 || (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).display !== 'inline')); }).map((e) => e.className || e.id || e.tagName)); if (o.length) errs.push(k + ' overflow: ' + o.join(',')); };
    const die = (score) => p.evaluate((score) => new Promise((res, no) => { setTimeout(() => no(new Error('no run started')), 9000); const g = window.__ping; const f = () => { if (g.phase === 'run') { if (g.px > 700) { g.score = score; g.py = -100; return res(); } g.py = 300; g.vy = 0; } requestAnimationFrame(f); }; f(); }), score);
    const go = async (score, wait = 1400) => { await p.waitForTimeout(550); await p.keyboard.press('Space'); await die(score); await p.waitForTimeout(wait); };
    const click = async (q) => { await p.waitForTimeout(350); await p.locator(q).click(); };
    const phase = () => p.evaluate(() => window.__ping.phase);
    await p.goto('http://localhost:5199/?lang=' + lang); await p.waitForTimeout(1800); await s('1-start-first'); await over('start');
    await click('#mode [data-mode=daily]'); await p.waitForTimeout(500); await s('2-start-daily'); const still = await phase();
    await go(117); await s('3-submit-noname'); await over('noname');
    await click('#dp .send'); await p.waitForTimeout(200); await s('4-submit-empty-error'); await over('err');
    await p.locator('#dpname').fill('Mari'); await click('#dp .send'); await p.waitForTimeout(800);
    await go(157); await s('5-submit-newbest'); await over('newbest'); await p.keyboard.press('Space'); await p.mouse.click(5, h - 5); const blocked = await phase();
    if (w < 1000) { // the on-screen keyboard: headless has none, so shrink the visual viewport and draw a grey block
      const kb = h > w ? Math.round(h * 0.42) : Math.round(h * 0.5);
      await p.evaluate((kb) => { window.__vh = visualViewport.height; Object.defineProperty(visualViewport, 'height', { configurable: true, get: () => innerHeight - kb }); const d = document.createElement('div'); d.id = 'kb'; d.style.cssText = `position:fixed;left:0;right:0;bottom:0;height:${kb}px;background:#3a3d42;color:#9aa;z-index:99;display:grid;place-items:center;font:16px sans-serif`; d.textContent = 'keyboard'; document.body.append(d); document.querySelector('#dpname').focus(); }, kb);
      await p.waitForTimeout(250); await s('5b-submit-typing'); await over('typing');
      const hidden = await p.evaluate((kb) => document.querySelector('#dp .send').getBoundingClientRect().bottom > innerHeight - kb, kb); if (hidden) errs.push('Submit is under the keyboard');
      await p.evaluate(() => { delete visualViewport.height; document.querySelector('#kb').remove(); document.activeElement.blur(); }); await p.waitForTimeout(200);
    }
    mode = 'slow'; await click('#dp .send'); await p.waitForTimeout(400); await s('6-result-sending'); await p.waitForTimeout(2600); mode = 'ok'; await s('7-result-sent'); await over('sent');
    await go(131); await click('#dp .send'); await p.waitForTimeout(700); await s('8-result-notbest'); await over('notbest');
    await go(140); await click('#dp .decline'); await p.waitForTimeout(300); const n1 = posts.length; await s('9-result-declined'); await over('declined');
    await go(140); mode = 'offline'; await click('#dp .send'); await p.waitForTimeout(700); await s('A-result-offline'); await over('offline'); mode = 'ok';
    await p.waitForTimeout(600); await click('#dp .other'); await p.waitForTimeout(600); await s('B-start-returning'); await over('start2');
    await go(23); await s('C-result-short'); await over('short'); await click('#dp .late'); await p.waitForTimeout(300); const re = await p.evaluate(() => document.querySelector('#dp .card').dataset.screen);
    await click('#dp .decline'); await p.waitForTimeout(700); await p.keyboard.press('Space'); await p.waitForTimeout(100); const again = await phase();
    await go(150); best = 0; await p.locator('#dpname').fill('WWWWMMMMWWWWMM'); await s('E-submit-longname'); await over('long name form'); await click('#dp .send'); await p.waitForTimeout(700); await s('D-result-endless'); await over('endless'); mode = 'offline'; await go(160); await click('#dp .send'); await p.waitForTimeout(600); await s('F-offline-longname'); await over('offline long name');
    console.log(n, JSON.stringify({ still, blocked, posts, afterDecline: n1, re, again, errs }));
  }));
  await Promise.race([b.close(), new Promise((r) => setTimeout(r, 3000))]); // closing sometimes hangs; the exit ends the browser
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
