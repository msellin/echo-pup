// The new submit flow against a real local server (npm run server): an honest tapping autopilot plays to 100+, then submits.
// node dev/tools/flow-real.cjs [http://localhost:8787]
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/play-names.cjs', 'utf8');
const exe = eval('(()=>{' + src.slice(src.indexOf('const fs='), src.indexOf('(async()=>')).replace(/;\s*$/, '') + ';return exe})()');
const flyBody = src.slice(src.indexOf('const fly='), src.indexOf('const S=k'));
const { chromium } = require('/Users/margussellin/www/codename/node_modules/playwright-core');
setTimeout(() => { console.error('timed out'); process.exit(2); }, 70000).unref();
(async () => {
  const b = await chromium.launch({ executablePath: exe, headless: true });
  const p = await (await b.newContext({ viewport: { width: 390, height: 844 } })).newPage(); p.setDefaultTimeout(5000);
  const errs = [], posts = []; p.on('pageerror', (e) => errs.push(e.message));
  p.on('response', async (r) => r.url().includes('/api/score') && posts.push([r.status(), (await r.text()).slice(0, 220)]));
  await p.goto((process.argv[2] || 'http://localhost:8787') + '/'); await p.waitForTimeout(1500);
  const fly = eval('(()=>{' + flyBody + ';return fly})()');
  const st = () => p.evaluate(() => [document.querySelector('#dp .card').dataset.screen, document.querySelector('#dp .status').innerText.replace(/\n/g, ' ')]);
  const out = {}; out.score = await fly(); await p.waitForTimeout(1500); out.before = await st();
  await p.locator('#dpname').fill('FlowTest'); await p.waitForTimeout(400); await p.locator('#dp .send').click(); await p.waitForTimeout(1500); out.after = await st();
  await p.locator('#dp .board').click(); await p.waitForTimeout(900); out.board = await p.locator('#lb .pc .n, #lb li .n').allInnerTexts();
  console.log(JSON.stringify({ ...out, posts, errs })); await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
