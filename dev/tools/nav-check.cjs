// Every way between the modes, the leaderboard and the start screen, clicked for real on phones, tablets and a desktop.
// node dev/tools/nav-check.cjs <folder> [en|et] [WxH] [port]: needs `dist` served; the API is faked, nothing is stored.
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(__dirname + '/play-names.cjs', 'utf8');
const exe = eval('(()=>{' + src.slice(src.indexOf('const fs='), src.indexOf('(async()=>')).replace(/;\s*$/, '') + ';return exe})()');
const { chromium } = require('/Users/margussellin/www/codename/node_modules/playwright-core');
const [out, lang = 'en', only = '', PORT = 8790] = process.argv.slice(2);
const sizes = [[390, 844], [320, 568], [568, 320], [820, 1180], [1180, 820], [1440, 900]].filter(([w, h]) => !only || only === `${w}x${h}`);
fs.mkdirSync(out, { recursive: true });
setTimeout(() => { console.error('timed out'); process.exit(2); }, 200000).unref();
let failed = false;
(async () => {
  const b = await chromium.launch({ executablePath: exe, headless: true });
  await Promise.all(sizes.map(async ([w, h]) => {
    const n = `${w}x${h}-${lang}`, touch = w < 1400, errs = [], posts = [];
    const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch })).newPage(); p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => errs.push('page error: ' + e.message));
    let step = '';
    await p.route('**/api/**', (r) => {
      const q = r.request(), u = new URL(q.url());
      posts.push([step, q.method(), u.pathname, (q.postData() || '').slice(0, 400)]);
      const day = new Date().toISOString().slice(0, 10);
      const m = u.searchParams.get('mode');
      const body = u.pathname === '/api/ticket' ? { ticket: Buffer.from(JSON.stringify({ p: 'x'.repeat(20) })).toString('base64') + '.' + Math.random(), seed: 7, day: m === 'daily' ? day : null, build: 'proto-11' } : { ok: true, top: [], bots: [], me: null };
      return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    });
    const press = async (q) => { await p.waitForTimeout(350); const l = p.locator(q); if (touch) await l.tap(); else await l.click(); };
    const at = () => p.evaluate(() => ({ phase: __ping.phase, mode: __ping.mode, lb: document.querySelector('#lb').classList.contains('open'), wh: document.querySelector('#wh').classList.contains('open'), dp: document.querySelector('#dp').classList.contains('open'), start: !!document.querySelector('#mode').offsetParent }));
    const want = async (k, o) => {
      step = k; let a; const ok = () => Object.entries(o).every(([x, v]) => a[x] === v);
      for (let i = 0; i < 25; i++) { a = await at(); if (ok()) break; await p.waitForTimeout(100); }
      if (!ok()) errs.push(`${k}: wanted ${JSON.stringify(o)}, got ${JSON.stringify(a)}`);
      if (o.lb || o.wh) { // really on screen, not only switched on
        await p.waitForTimeout(500);
        const q = o.lb ? '#lb .panel' : '#wh .panel';
        if (!(await p.evaluate((q) => { const e = document.querySelector(q), r = e.getBoundingClientRect(), t = document.elementFromPoint(r.left + r.width / 2, r.top + 20); let v = 1; for (let x = e; x; x = x.parentElement) v *= +getComputedStyle(x).opacity; return r.width > 100 && v > 0.95 && e.contains(t); }, q))) errs.push(`${k}: ${q} is not visible`);
      }
      await p.screenshot({ path: path.join(out, `${k}-${n}.png`) });
    };
    const START = { phase: 'ready', start: true, lb: false, wh: false, dp: false };
    const fly = async (m) => { await press(`#mode [data-mode=${m}]`); await want(`fly-${m}`, { phase: 'run', mode: m, lb: false }); };
    const crash = async (m) => {
      await p.evaluate(() => { __ping.score = 0; __ping.py = -100; }); // no points: the card offers the leaderboard, not "Submit score"
      await p.waitForTimeout(1700);
      if (await p.locator('#dp .decline').isVisible()) await press('#dp .decline');
      await want(`crash-${m}`, { phase: 'dead', mode: m, dp: true });
    };
    await p.goto(`http://localhost:${PORT}/?lang=${lang}`); await p.waitForTimeout(1500);
    await want('start', START);
    const seen = await p.evaluate(() => ['daily', 'endless', 'home'].map((m) => { const r = document.querySelector(`#mode [data-mode=${m}]`).getBoundingClientRect(); return r.width > 0 && r.top >= 0 && r.left >= 0 && r.bottom <= innerHeight && r.right <= innerWidth; }));
    if (seen.includes(false)) errs.push('a mode button is off screen: ' + seen);
    // Each mode, and back to the start screen with Home.
    for (const m of ['daily', 'endless', 'home']) {
      await fly(m); await crash(m);
      await press('#home'); await want(`home-after-${m}`, START);
      if ((await at()).mode === 'home') errs.push('still in Way home on the start screen');
    }
    // Leaderboard from the crash card: closing it returns to the card, Home leads to the start screen.
    for (const m of ['daily', 'endless']) {
      await fly(m); await crash(m);
      await press('#dp .board'); await want(`board-after-${m}`, { lb: true });
      await press('#lb .close'); await want(`card-after-board-${m}`, { lb: false, dp: true, phase: 'dead', mode: m });
      await press('#dp .board'); await press('#lb .tohome'); await want(`board-home-${m}`, START);
    }
    // The other mode straight from the card.
    for (const [m, o] of [['daily', 'endless'], ['endless', 'daily']]) {
      await fly(m); await crash(m);
      if (await p.locator('#dp .other').isVisible()) { await press('#dp .other'); await p.waitForTimeout(500); const a = await at(); if (a.mode !== o) errs.push(`the card's other button after ${m} led to ${a.mode}`); step = 'other'; if (a.phase === 'run') await crash(o); }
      if ((await at()).phase === 'dead') await press('#home');
      await want(`other-after-${m}`, START);
    }
    // Leaderboard from the start screen: both lists, my stats, closing; its own Play button starts that mode.
    await press('#lbbtn'); await want('board', { lb: true, phase: 'ready' });
    for (const m of ['daily', 'endless']) {
      await press(`#lb .sw [data-mode=${m}]`); await want(`board-${m}`, { lb: true });
      await press('#lb .list .play, #lb ol .play'); await want(`board-play-${m}`, { lb: false, phase: 'run', mode: m });
      await crash(m); await press('#home'); await want(`home-after-board-play-${m}`, START); await press('#lbbtn'); await want('board', { lb: true });
    }
    await press('#lb .mine'); await p.waitForTimeout(300); await p.screenshot({ path: path.join(out, `my-stats-${n}.png`) });
    await press('#lb .close'); await p.waitForTimeout(300); if ((await at()).lb) await press('#lb .close'); await want('board-closed', START);
    // Way home: its list, a cave from the list, the list from the card, and the Daily right after.
    await press('#mode .caves'); await want('caves', { wh: true }); await press('#wh .x'); await want('caves-closed', START);
    await press('#mode .caves'); await press('#wh .grid button:nth-child(1)'); await want('fly-cave-1', { phase: 'run', mode: 'home', wh: false }); await crash('home');
    if (await p.locator('#dp .board').isVisible()) errs.push('the leaderboard button shows on a Way home card');
    await press('#dp .list'); await want('caves-from-card', { wh: true }); await press('#wh .x'); await want('card-after-caves', { wh: false, dp: true, mode: 'home' });
    await press('#dp .again'); await want('again-home', { phase: 'run', mode: 'home' }); await crash('home');
    await press('#home'); await want('home-after-caves', START); await fly('daily'); await crash('daily'); await press('#home'); await want('end', START);
    // After Way home a reload shows the start screen, and the keyboard never starts Way home by itself.
    await fly('home'); await crash('home'); await p.reload(); await p.waitForTimeout(1500); await want('reload', START);
    if (!touch) {
      await p.keyboard.press('Space'); await want('space', { phase: 'run' }); const m = (await at()).mode; if (m === 'home') errs.push('Space started Way home');
      await crash(m); await p.keyboard.press('Escape'); await want('escape', START);
      await fly('home'); await crash('home'); await p.keyboard.press('Escape'); await want('escape-home', START);
    }
    // Nothing of a Way home flight goes to the scores.
    const bad = posts.filter(([, , u, d]) => /score/.test(u) && /"mode":"home"/.test(d)); if (bad.length) errs.push('a Way home score was sent: ' + bad[0]);
    console.log(n, errs.length ? 'FAIL' : 'ok', errs.join(' | ').slice(0, 900)); if (errs.length) failed = true;
  }));
  await b.close(); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e.message.slice(0, 500)); process.exit(1); });
