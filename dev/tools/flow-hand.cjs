// Real input (touch, mouse, keyboard) against a local server (npm run server): must never be called a bot. Two runs each: the
// second starts from the Play again button. node dev/tools/flow-hand.cjs
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/play-names.cjs', 'utf8');
const exe = eval('(()=>{' + src.slice(src.indexOf('const fs='), src.indexOf('(async()=>')).replace(/;\s*$/, '') + ';return exe})()');
const { chromium } = require('/Users/margussellin/www/codename/node_modules/playwright-core');
setTimeout(() => { console.error('timed out'); process.exit(2); }, 70000).unref();
(async () => {
  const b = await chromium.launch({ executablePath: exe, headless: true });
  await Promise.all(['touch', 'mouse', 'keyboard'].map(async (how) => {
    const p = await (await b.newContext({ viewport: { width: 390, height: 844 }, hasTouch: how === 'touch', isMobile: how === 'touch' })).newPage(); p.setDefaultTimeout(6000);
    const sent = [], got = []; p.on('request', (r) => r.url().endsWith('/api/score') && sent.push([r.postDataJSON().run.taps.length, r.postDataJSON().run.auto ?? false]));
    p.on('response', async (r) => r.url().endsWith('/api/score') && got.push([r.status(), (await r.json()).bot ?? false]));
    await p.goto('http://localhost:8787/'); await p.waitForTimeout(1500);
    const tap = () => (how === 'touch' ? p.touchscreen.tap(200, 300) : how === 'mouse' ? p.mouse.click(200, 300) : p.keyboard.press('Space'));
    // The first run starts from a start-screen button (a tap on the background starts nothing).
    const start = () => (how === 'touch' ? p.locator('#mode [data-mode=endless]').tap() : how === 'mouse' ? p.locator('#mode [data-mode=endless]').click() : p.keyboard.press('Space'));
    const status = [];
    for (let i = 0; i < 2; i++) {
      if (i && how !== 'keyboard') await p.locator('#dp .again').click(); else if (i) await tap(); else await start();
      for (let k = 0; k < 8; k++) { await p.waitForTimeout(700); await tap(); }
      await p.waitForFunction(() => __ping.phase === 'dead', null, { timeout: 25000 }); await p.waitForTimeout(1500);
      if (await p.evaluate(() => document.querySelector('#dp .card').dataset.screen === 'result')) await p.locator('#dp .late').click();
      await p.locator('#dpname').fill('Hand ' + how); await p.waitForTimeout(400); await p.locator('#dp .send').click(); await p.waitForTimeout(1500);
      status.push(await p.evaluate(() => document.querySelector('#dp .status').innerText.replace(/\n/g, ' ')));
      await p.evaluate(() => document.activeElement.blur());
    }
    console.log(how, JSON.stringify({ sent, got, status }));
  }));
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
