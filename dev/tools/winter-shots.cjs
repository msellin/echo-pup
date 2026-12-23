// The holiday layer (src/season.ts) as it looks on 30 December: start, crash and win with a few, half and all lamps, with and
// without a friend, and the poster. Needs a build served on port 8790: node dev/tools/winter-shots.cjs <folder> [WxH] [date]
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(__dirname + '/play-names.cjs', 'utf8');
const exe = eval('(()=>{' + src.slice(src.indexOf('const fs='), src.indexOf('(async()=>')).replace(/;\s*$/, '') + ';return exe})()');
const { chromium } = require('/Users/margussellin/www/codename/node_modules/playwright-core');
const [out, only = '390x844', date = '2026-12-30'] = process.argv.slice(2);
const [w, h] = only.split('x').map(Number), phone = w < 1000, PORT = 8790;
fs.mkdirSync(out, { recursive: true });
setTimeout(() => { console.error('timed out'); process.exit(2); }, 100000).unref();
// name, lamps from earlier days, metres reached, friend's lamps
const CASES = [['crash1', 0, 62, 0], ['win7', 3, 497, 0], ['win7friend', 3, 497, 5], ['crash5friend', 4, 62, 9], ['win12', 8, 497, 0], ['crash12', 11, 62, 0]];
(async () => {
  const b = await chromium.launch({ executablePath: exe, headless: true });
  await Promise.all(CASES.map(async ([name, before, reach, pal], n) => {
    const errs = []; let best = 0, sent = 0, last = 0;
    const p = await (await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: phone ? Number(process.env.DPR ?? 2) : 1, hasTouch: phone, isMobile: phone })).newPage(); p.setDefaultTimeout(15000);
    p.on('pageerror', (e) => errs.push(e.message));
    await p.clock.install({ time: date + 'T10:00:00Z' });
    const day = date;
    await p.addInitScript(([before, pal, day]) => { if (localStorage.getItem('ping.caves.v1')) return; const days = {}; for (let i = 0, left = before; left > 0; i++) { const s = Math.min(3, left - 1); days[new Date(Date.parse('2026-12-24') + i * 864e5).toISOString().slice(0, 10)] = { m: 300, stars: s, score: 900, out: s === 3, quiet: false }; left -= 1 + s; } localStorage.setItem('ping.caves.v1', JSON.stringify({ days, out: 0, quiet: 0 })); localStorage.setItem('ping.name.v1', 'Mari'); if (pal) localStorage.setItem('ping.challenge.v1', JSON.stringify({ name: 'Martin', score: 3282, day, lamps: pal })); }, [before, pal, day]);
    await p.route('**/api/**', (r) => {
      const u = new URL(r.request().url()), send = (o) => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
      if (u.pathname === '/api/ticket') { const m = u.searchParams.get('mode'); return send({ ticket: Buffer.from(JSON.stringify({ p: 'x'.repeat(20) })).toString('base64') + '.' + Math.random(), seed: 7, day: m === 'daily' ? day : null, quiet: m === 'daily' ? 3870 : undefined, build: 'proto-11' }); }
      if (u.pathname === '/api/score') { const s = (best = Math.max(best, (last = r.request().postDataJSON().run.score))); return send({ ok: true, ranks: { ['daily:' + day]: { score: s, total: 12, rank: 3 } }, next: { name: lang === 'et' ? 'Maximilian-Aleksander' : 'Jaanika', gap: 38 }, points: { total: 70, added: !sent++ } }); }
      if (u.pathname === '/api/board') return send({ top: [], bots: [], me: sent ? { rank: 3, score: best, total: 12, tag: 'ab' } : null });
      return send({ ok: true });
    });
    const s = (k) => p.screenshot({ path: path.join(out, `${k}-${w}x${h}.png`) });
    const press = async (q) => { await p.waitForTimeout(400); const l = p.locator(q); if (phone) await l.tap(); else await l.click(); };
    const to = (m, score) => p.evaluate(([m, score]) => new Promise((res) => {
      const g = window.__ping; const mid = () => { let c = 0, f = 600; for (const s of g.cave.segs) if (s.minX <= g.px && s.maxX >= g.px) { const y = (s.y1 + s.y2) / 2; if (s.kind === 'ceiling' || (s.kind === 'spike' && s.feat.top)) c = Math.max(c, y); else f = Math.min(f, y); } return (c + f) / 2; };
      window.__hold = true; g.score = score;
      const f = () => { if (!window.__hold || g.phase !== 'run') return; g.py = mid(); g.vy = 0; requestAnimationFrame(f); };
      g.px = m * 20 - 150; g.cave.ensure(g.px + 2400); f(); const w = () => (g.px >= m * 20 || g.phase !== 'run' ? res() : requestAnimationFrame(w)); w();
    }), [m, score]);
    await p.goto(`http://localhost:${PORT}/?lang=en`); await p.waitForTimeout(1800); if (!n) await s('start');
    await press('#mode [data-mode=daily]'); await p.waitForFunction(() => __ping.phase === 'run');
    await to(reach, reach > 400 ? 1210 : 240);
    if (reach > 400) { await p.waitForFunction(() => __ping.escaped); await p.waitForTimeout(900); if (name === 'win7') await s('flying-out'); await p.waitForTimeout(3200); }
    else { await p.evaluate(() => { window.__hold = false; __ping.py = -100; }); await p.waitForTimeout(3000); }
    if (await p.locator('#dp .card[data-screen=submit]').isVisible()) { await press('#dp .send'); await p.waitForTimeout(900); }
    await s(name);
    if (name === 'win7' || name === 'crash12') { if (name === 'win7') { await press('#dp .share'); await p.waitForTimeout(900); const src = await p.evaluate(() => document.querySelector('#gp .poster').src); fs.writeFileSync(path.join(out, 'poster.jpg'), Buffer.from(src.split(',')[1], 'base64')); } }
    console.log(name, errs.length ? 'FAIL ' + errs.join(' | ') : 'ok');
  }));
  process.exit(0);
})().catch((e) => { console.error(e.message.slice(0, 400)); process.exit(1); });
