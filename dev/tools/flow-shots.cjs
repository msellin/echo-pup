// Every start, submit, result, leaderboard and My stats screen at 5 sizes, with a fake leaderboard server (nothing leaves this
// machine), plus checks: nothing outside the screen, rows visible in each list, tap targets 44 px, Submit above the keyboard.
// npm run server, then: node dev/tools/flow-shots.cjs <output folder> [en|et] [WxH]
const { chromium } = require('/Users/margussellin/www/codename/node_modules/playwright-core');
const fs = require('fs'), path = require('path'), os = require('os');
const c = os.homedir() + '/Library/Caches/ms-playwright';
const find = (p, n = 0) => { if (n > 6) return null; for (const e of fs.readdirSync(p, { withFileTypes: true })) { const q = path.join(p, e.name); if (e.isFile() && /^(Google Chrome for Testing|Chromium)$/.test(e.name) && q.includes('MacOS')) return q; if (e.isDirectory() && !/Frameworks|Resources/.test(e.name)) { const r = find(q, n + 1); if (r) return r; } } return null; };
const exe = fs.readdirSync(c).filter((d) => d.startsWith('chromium-')).sort((a, b) => b.split('-')[1] - a.split('-')[1]).map((d) => find(path.join(c, d))).find(Boolean);
const out = process.argv[2], lang = process.argv[3] || 'en';
const sizes = [[390, 844], [320, 568], [320, 460], [568, 320], [820, 1180], [1180, 820], [1440, 900]].filter(([w, h]) => !process.argv[4] || process.argv[4] === `${w}x${h}`);
const MIN_ROWS = { '320x568': 5, '320x460': 3, '568x320': 3 };
const IPHONE = 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1';
fs.mkdirSync(out, { recursive: true });
setTimeout(() => { console.error('timed out'); process.exit(2); }, 150000).unref();
const names = ['Eveli', 'Kristi', 'Martin', 'Leiff', 'WWWWMMMMWWWWMM', 'Jaanika', 'Mari', 'Rasmus', 'Liisa', 'Siim', 'Karl', 'Anu'];
const rows = (points, mine) => names.map((name, i) => ({ name, tag: 'ab' + i, rank: i + 1, score: points ? 118 - i * 8 : i < 6 ? mine + (6 - i) * (6 - i) * 23 + 14 : mine - (i - 6) * 19, ...(points ? { days: Math.max(1, 5 - (i >> 1)) } : {}), me: i === 6 }));
(async () => {
  const b = await chromium.launch({ executablePath: exe, headless: true });
  await Promise.all(sizes.map(async ([w, h]) => {
    const size = `${w}x${h}`, n = `${size}-${lang}`, phone = w < 1400;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, hasTouch: phone, isMobile: phone, ...(phone ? { userAgent: IPHONE } : {}) });
    const p = await ctx.newPage(); p.setDefaultTimeout(8000); const errs = [], rowsSeen = {};
    let lower = false, empty = false, days = 0; const sent = {};
    p.on('pageerror', (e) => errs.push(e.message));
    await p.route('**/api/**', async (r) => {
      const u = new URL(r.request().url()); if (u.pathname === '/api/score') sent[r.request().postDataJSON().run.mode] = true; const send = (o) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
      const day = new Date().toISOString().slice(0, 10);
      if (u.pathname === '/api/ticket') { const m = u.searchParams.get('mode'); return send({ ticket: Buffer.from(JSON.stringify({ p: 'x'.repeat(20) })).toString('base64') + '.' + Math.random(), seed: 7, day: m === 'daily' ? day : null, build: 'proto-11' }); }
      if (u.pathname === '/api/score') { const d = r.request().postDataJSON(); const daily = d.run.mode === 'daily'; const k = { score: daily ? 317 : 512, total: 12, rank: 7 }; return send({ ok: true, ranks: d.run.mode === 'daily' ? { ['daily:' + day]: k } : { 'week:x': k, all: k }, next: { name: 'Jaanika', gap: 38 }, ...(d.run.mode === 'daily' ? { points: { total: 70, added: !days++ } } : {}) }); }
      if (u.pathname === '/api/board') {
        const id = u.searchParams.get('b'), points = id.startsWith('points');
        const top = empty ? [] : rows(points, id.startsWith('daily') ? 317 : 512);
        return send({ top, bots: id === 'all' && !empty ? [{ name: 'Robo', tag: 'r', score: 9000, me: false }] : [], me: empty || (!points && !(id.startsWith('daily') ? sent.daily : sent.endless)) ? null : { rank: 7, score: top[6].score, total: 12, tag: 'ab6' }, ...(points ? { last: { name: 'Eveli', score: 164 } } : {}), ...(u.searchParams.get('score') ? { preview: { rank: 7, total: 12 } } : {}) });
      }
      return send({ ok: true });
    });
    const s = (k) => p.screenshot({ path: path.join(out, `${k}-${n}.png`) });
    const over = async (k) => { const o = await p.evaluate(() => [...document.querySelectorAll('#dp.open .card, #dp.open .card *:not(.score, .score *), #modebar, #modebar *, #lb.open .panel, #lb.open .panel *')].filter((e) => e.offsetParent && !e.closest('.body, .statsbox, ol, .typing') && !e.matches('.tabnote button, .clear')).filter((e) => { const q = e.getBoundingClientRect(); return q.width && (q.left < -0.5 || q.top < -0.5 || q.right > innerWidth + 0.5 || q.bottom > innerHeight + 0.5 || (e.scrollWidth > e.clientWidth + 1 && e.clientWidth && getComputedStyle(e).display !== 'inline' && getComputedStyle(e).textOverflow !== 'ellipsis' && !e.matches('.panel'))); }).map((e) => `${e.tagName}.${e.className}#${e.id}`)); if (o.length) errs.push(k + ' outside: ' + [...new Set(o)].join(' ')); };
    const small = async (k) => { const o = await p.evaluate(() => [...document.querySelectorAll('#modebar button, #dp.open .send, #dp.open .again, #lb.open .sw button, #lb.open .tabs button, #lb.open .close, #lb.open .mine, #keep button')].filter((e) => e.offsetParent).filter((e) => { const q = e.getBoundingClientRect(); return q.height < 43.5 || q.width < 43.5; }).map((e) => `${e.textContent.trim() || e.className} ${Math.round(e.getBoundingClientRect().width)}x${Math.round(e.getBoundingClientRect().height)}`)); if (o.length) errs.push(k + ' small: ' + o.join(', ')); };
    const die = (score) => p.evaluate((score) => new Promise((res, no) => { setTimeout(() => no(new Error('no run started')), 6000); const g = window.__ping; const f = () => { if (g.phase === 'run') { if (g.px > 500) { g.score = score; g.py = -100; return res(); } g.py = 300; g.vy = 0; } requestAnimationFrame(f); }; f(); }), score);
    const press = async (q) => { await p.waitForTimeout(400); const l = p.locator(q); if (phone) await l.tap(); else await l.click(); };
    // In a cave with a way out the name field opens with "Submit score" on the card.
    const form = async () => { if (await p.locator('#dp .save').isVisible()) { await press('#dp .save'); await p.waitForTimeout(500); } };
    const submit = async (name) => { if (!(await p.locator('#dp .send').isVisible())) await form(); if (name) await p.locator('#dpname').fill(name); await press('#dp .send'); await p.waitForTimeout(700); };
    const lists = async (prefix) => {
      for (const [mode, tab] of [['daily', 'daily'], ['daily', 'points'], ['endless', 'week'], ['endless', 'all']]) {
        await press(`#lb .sw [data-mode=${mode}]`); await press(`#lb .tabs [data-tab=${tab}]`); await p.waitForTimeout(700);
        await s(prefix + tab); await over(tab); await small(tab);
        rowsSeen[tab] = await p.evaluate(() => { const a = document.querySelector('#lb .body').getBoundingClientRect(); return [...document.querySelectorAll('#lb .pc, #lb li:not(.gap)')].filter((e) => { const q = e.getBoundingClientRect(); return q.top >= a.top - 1 && q.bottom <= a.bottom + 1; }).length; });
      }
    };
    await p.goto('http://localhost:8787/?lang=' + lang); await p.waitForTimeout(1600); await s('01-start-first'); await over('start'); await small('start');
    await press('#help'); await p.waitForTimeout(400); await s('02-help'); await press('#hp .x');
    await press('#mode [data-mode=daily]'); await die(317); await p.waitForTimeout(1500); await form(); await s('03-submit'); await over('submit'); await small('submit');
    if (phone) { // the on-screen keyboard: headless has none, so shrink the visual viewport and draw a grey block
      const kb = h > w ? Math.round(h * 0.42) : Math.round(h * 0.5);
      await p.evaluate((kb) => { Object.defineProperty(visualViewport, 'height', { configurable: true, get: () => innerHeight - kb }); const d = document.createElement('div'); d.id = 'kb'; d.style.cssText = `position:fixed;left:0;right:0;bottom:0;height:${kb}px;background:#3a3d42;color:#9aa;z-index:99;display:grid;place-items:center;font:16px sans-serif`; d.textContent = 'keyboard'; document.body.append(d); document.querySelector('#dpname').focus(); }, kb);
      await p.waitForTimeout(400); await s('04-submit-typing');
      if (await p.evaluate((kb) => ['.send', '#dpname', 'label'].some((q) => document.querySelector('#dp ' + q).getBoundingClientRect().bottom > innerHeight - kb), kb)) errs.push('line, field or Submit under the keyboard');
      await p.evaluate(() => { delete visualViewport.height; document.querySelector('#kb').remove(); document.activeElement.blur(); }); await p.waitForTimeout(300);
    }
    await press('#dp .send'); await p.waitForTimeout(300); await s('04b-no-name'); await over('no name');
    await press('#dp .decline'); await p.waitForTimeout(700); await s('04c-not-submitted'); await over('not submitted'); if (await p.locator('#dp .late').isVisible()) await press('#dp .late'); else await form(); await p.waitForTimeout(500);
    await p.locator('#dpname').fill('Mari'); await p.evaluate(() => document.activeElement.blur()); await p.waitForTimeout(200); await s('04d-name-typed'); await over('name typed');
    await submit('Mari'); await s('05-sent-daily'); await over('sent'); await small('sent');
    await press('#dp .board'); await p.waitForTimeout(700); await s('06-board-after-run'); await lists('1-list-');
    await press('#lb .tabs [data-tab=week]').catch(() => {}); await press('#lb .sw [data-mode=daily]'); await press('#lb .tabs [data-tab=points]'); await press('#lb .tabnote button'); await p.waitForTimeout(400); if (!(await p.evaluate(() => { const b = document.querySelector('#lb .body').getBoundingClientRect(), q = document.querySelector('#lb li.me').getBoundingClientRect(); return (q.top < b.bottom - 10 && q.bottom > b.top) || document.querySelector('#lb .you').offsetParent; }))) errs.push('own place not visible with ? open'); await s('07-points-how'); await over('how');
    await press('#lb .mine'); await p.waitForTimeout(300); await s('08-mystats'); await over('stats');
    await press('#lb .close');
    lower = true; await press('#dp .again'); await die(250); await p.waitForTimeout(1500); await submit(); await s('09-sent-lower'); await over('lower'); lower = false;
    await press('#dp .other'); await p.waitForTimeout(900); await s('10-start-returning'); await over('returning'); await small('returning');
    await press('#mode [data-mode=endless]'); await die(512); await p.waitForTimeout(1500); await s('11-submit-endless'); await submit(); await s('12-sent-endless'); await over('endless');
    await p.waitForTimeout(400); await press('#dp .again'); await die(40); await p.waitForTimeout(1500); await s('13-result-short'); await over('short');
    empty = true; await press('#dp .board'); await p.waitForTimeout(700); await s('14-list-empty'); await over('empty');
    const min = MIN_ROWS[size]; if (min) for (const [k, v] of Object.entries(rowsSeen)) if (v < min) errs.push(`${k}: ${v} rows, at least ${min}`);
    console.log(n, errs.length ? 'FAIL' : 'ok', JSON.stringify({ rowsSeen, errs }));
    await ctx.close().catch(() => {});
  }));
  await Promise.race([b.close(), new Promise((r) => setTimeout(r, 3000))]);
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
