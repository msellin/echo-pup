// The game kept open for days (home-screen app) loads a new version when it comes back: node dev/tools/update-check.cjs [port].
// Needs a copy of `dist` served on that port. The version file is faked; nothing is stored.
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/play-names.cjs', 'utf8');
const exe = eval('(()=>{' + src.slice(src.indexOf('const fs='), src.indexOf('(async()=>')).replace(/;\s*$/, '') + ';return exe})()');
const { chromium } = require('/Users/margussellin/www/codename/node_modules/playwright-core');
(async () => {
  const b = await chromium.launch({ executablePath: exe, headless: true });
  const bad = [];
  const run = async (k, reply, doing, want) => {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'block' })).newPage(); let loads = 0, asks = 0;
    p.on('load', () => loads++);
    await p.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true,"top":[],"bots":[],"me":null}' }));
    await p.route('**/version.txt', (r) => { asks++; return reply === 'same' ? r.continue() : reply === 'offline' ? r.abort() : r.fulfill({ status: 200, body: reply }); });
    await p.addInitScript(() => { const n = performance.now.bind(performance); window.__skip = 0; performance.now = () => n() + window.__skip; });
    await p.goto(`http://localhost:${process.argv[2] || 8790}/?lang=en`); await p.waitForTimeout(1200);
    const back = async (ms) => { await p.evaluate((ms) => { const h = (v) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => v }); document.dispatchEvent(new Event('visibilitychange')); }; h(true); window.__skip += ms; h(false); }, ms); await p.waitForTimeout(1500); };
    const got = [];
    await doing(p, back, () => got.push(loads));
    got.push(loads); if (got.join() !== want) bad.push(`${k}: page loads ${got}, wanted ${want}`); console.log(k, got.join(), 'asked', asks);
  };
  const fly = async (p) => { await p.click('#mode [data-mode=home]'); await p.waitForFunction(() => __ping.phase === 'run'); };
  await Promise.all([
    run('new version, start screen', '0123456789ab', async (p, back) => back(3e5), '2'),
    run('same version', 'same', async (p, back) => back(3e5), '1'),
    run('back after 5 s', '0123456789ab', async (p, back) => back(5e3), '1'),
    run('offline', 'offline', async (p, back) => back(3e5), '1'),
    run('odd answer', '<html>', async (p, back) => back(3e5), '1'),
    run('during a flight, then Home', '0123456789ab', async (p, back, mark) => {
      await fly(p); await back(3e5); mark();
      await p.evaluate(() => { __ping.paused = false; __ping.py = -100; }); await p.waitForTimeout(1800); await back(3e5); mark();
      await p.click('#home'); await p.waitForTimeout(1500);
    }, '1,1,2'),
  ]);
  await b.close(); console.log(bad.length ? 'FAIL ' + bad.join(' | ') : 'update-check ok'); process.exit(bad.length ? 1 : 0);
})().catch((e) => { console.error(e.message.slice(0, 400)); process.exit(1); });
