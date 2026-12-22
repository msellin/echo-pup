// A real bot against a local server (npm run server): taps with made-up PointerEvents that claim to be a mouse. It must be told
// "Nice bot!", get no rank, and stand at the end of the leaderboard. node dev/tools/flow-bot.cjs [folder for a screenshot]
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/play-names.cjs', 'utf8');
const exe = eval('(()=>{' + src.slice(src.indexOf('const fs='), src.indexOf('(async()=>')).replace(/;\s*$/, '') + ';return exe})()');
const { chromium } = require('/Users/margussellin/www/codename/node_modules/playwright-core');
setTimeout(() => { console.error('timed out'); process.exit(2); }, 60000).unref();
(async () => {
  const b = await chromium.launch({ executablePath: exe, headless: true });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); p.setDefaultTimeout(5000);
  const errs = []; p.on('pageerror', (e) => errs.push(e.message));
  await p.goto('http://localhost:8787/'); await p.waitForTimeout(1500);
  const score = await p.evaluate(() => new Promise((done) => {
    const g = window.__ping, c = document.querySelector('#c');
    const tap = () => c.dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'mouse', bubbles: true }));
    // The first tap goes to a start button: the background starts nothing.
    document.querySelector('#mode [data-mode=endless]').dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'mouse', bubbles: true }));
    const f = () => { if (g.phase === 'dead') return done(Math.floor(g.score)); if (g.score < 130 && g.vy > 0 && g.py > 330) tap(); requestAnimationFrame(f); }; f();
  }));
  await p.waitForTimeout(1500); const st = () => p.evaluate(() => document.querySelector('#dp .status').innerText.replace(/\n/g, ' '));
  if (await p.evaluate(() => document.querySelector('#dp .card').dataset.screen === 'result')) await p.locator('#dp .late').click();
  await p.locator('#dpname').fill('Robo Test'); await p.waitForTimeout(400); await p.locator('#dp .send').click(); await p.waitForTimeout(1500); const status = await st();
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/bot-result.png' });
  await p.locator('#dp .board').click(); await p.waitForTimeout(900);
  const rows = await p.locator('#lb li').allInnerTexts();
  await p.evaluate(() => (document.querySelector('#lb .body').scrollTop = 1e6)); await p.waitForTimeout(300);
  if (process.argv[2]) await p.screenshot({ path: process.argv[2] + '/bot-board.png' });
  console.log(JSON.stringify({ score, status, end: rows.slice(-3), errs })); process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
