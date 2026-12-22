// The leaderboard panel must keep one size on every tab, with 0, 3 or 40 rows. node dev/tools/board-size.cjs [folder] (PORT=5199 npm run dev)
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/play-names.cjs', 'utf8');
const exe = eval('(()=>{' + src.slice(src.indexOf('const fs='), src.indexOf('(async()=>')).replace(/;\s*$/, '') + ';return exe})()');
const { chromium } = require('/Users/margussellin/www/codename/node_modules/playwright-core');
setTimeout(() => { console.error('timed out'); process.exit(2); }, 45000).unref();
const row = (i) => ({ name: 'Player ' + i, tag: 'abc' + i, score: 9000 - i * 100, silence: 1, me: i === 30 });
(async () => {
  const b = await chromium.launch({ executablePath: exe, headless: true });
  await Promise.all([[390, 844, 'en'], [390, 664, 'et'], [320, 568, 'et'], [844, 390, 'en'], [1440, 900, 'en']].map(async ([w, h, l]) => {
    const p = await (await b.newContext({ viewport: { width: w, height: h } })).newPage(); p.setDefaultTimeout(6000);
    await p.route('**/api/**', (r) => { const q = new URL(r.request().url()).searchParams.get('b') || ''; const n = q.startsWith('daily') ? 0 : q === 'all' ? 40 : 12; r.fulfill({ headers: { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*' }, json: { top: Array.from({ length: n }, (_, i) => row(i + 1)), bots: q === 'all' ? [row(1)] : [], me: q === 'all' ? { rank: 30, score: 6000, total: 40, tag: 'x' } : null } }); });
    await p.addInitScript(() => { localStorage['ping.name.v1'] = 'Player 30'; localStorage['ping.records.v1'] = JSON.stringify({ m: 700, silence: 1.9, mult: 4, days: [] }); });
    await p.goto('http://localhost:5199/?lang=' + l); await p.waitForTimeout(1200); await p.locator('#lbbtn').click(); await p.waitForTimeout(700);
    const out = [];
    for (const [m, t] of [['daily', 'daily'], ['daily', 'points'], ['endless', 'week'], ['endless', 'all']]) {
      await p.locator(`#lb .sw [data-mode=${m}]`).click(); await p.locator(`#lb .tabs [data-tab=${t}]`).click(); await p.waitForTimeout(600);
      out.push(await p.evaluate(() => { const r = document.querySelector('#lb .panel').getBoundingClientRect(), y = document.querySelector('#lb .body'); return [Math.round(r.width) + 'x' + Math.round(r.height) + '@' + Math.round(r.top), 'list ' + y.clientHeight, r.top >= 0 && r.bottom <= innerHeight && y.scrollWidth <= y.clientWidth]; }));
      if (process.argv[2]) await p.screenshot({ path: `${process.argv[2]}/B-${t}-${w}x${h}.png` });
    }
    const same = new Set(out.map((o) => o[0])).size === 1, fits = out.every((o) => o[2]);
    console.log(`${w}x${h}`, same && fits ? 'ok' : 'FAIL', JSON.stringify(out));
  }));
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
