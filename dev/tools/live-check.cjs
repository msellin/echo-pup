const { chromium } = require('/Users/margussellin/www/codename/node_modules/playwright-core');
const fs=require('fs'),path=require('path'),os=require('os');
const c=os.homedir()+'/Library/Caches/ms-playwright';
const exe=fs.readdirSync(c).filter(d=>d.startsWith('chromium-')).sort((a,b)=>b.split('-')[1]-a.split('-')[1]).map(d=>{const f=(p,n)=>{if(n>6)return null;for(const e of fs.readdirSync(p,{withFileTypes:true})){const q=path.join(p,e.name);if(e.isFile()&&/^(Google Chrome for Testing|Chromium)$/.test(e.name)&&q.includes('MacOS'))return q;if(e.isDirectory()&&!/Frameworks|Resources/.test(e.name)){const r=f(q,n+1);if(r)return r;}}return null;};return f(path.join(c,d),0)}).find(Boolean);
// The live site as a phone in the Facebook app, an iPhone and a desktop: start, crash, play again, lists, My stats, help.
// Scores, play stats and the visit counter are blocked: nothing is stored. (Until 25 Dec 2026 each check left two "players" in runlog.)
(async () => {
  const b = await chromium.launch({ executablePath: exe, headless: true });
  const UA = { fbAndroid: 'Mozilla/5.0 (Linux; Android 14; SM-S911B; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/140.0.0.0 Mobile Safari/537.36 [FB_IAB/FB4A;FBAV/500.0.0.0;]', iphone: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1', desktop: undefined };
  await Promise.all(Object.entries(UA).map(async ([n, ua], i) => {
    const m = n !== 'desktop', mode = i % 2 ? 'endless' : 'daily';
    const p = await (await b.newContext({ viewport: m ? { width: 390, height: 700 } : { width: 1440, height: 900 }, userAgent: ua, hasTouch: m, isMobile: m, locale: i ? 'et-EE' : 'en-GB', serviceWorkers: 'block' })).newPage(); p.setDefaultTimeout(15000);
    const errs = [], bad = [], tickets = []; p.on('pageerror', (e) => errs.push(e.message));
    p.on('response', (r) => { if (r.status() >= 400) bad.push(r.status() + ' ' + r.url()); if (r.url().includes('/api/ticket')) tickets.push(r.status()); });
    await p.addInitScript(() => { navigator.sendBeacon = () => true; }); // the last one of a closing page gets past the route below
    await p.route(/\/api\/(score|run|visit)/, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{"ok":true}' }));
    const press = (q) => (m ? p.locator(q).tap() : p.locator(q).click()), text = (q) => p.locator(q).innerText();
    // A few taps, then none: a first run is slowed down until the second tap.
    const crash = async () => { for (let k = 0; k < 40 && !(await p.locator('#dp.open').count()); k++) { if (k < 4) await (m ? p.touchscreen.tap(195, 200) : p.mouse.click(700, 200)); await p.waitForTimeout(700); } await p.waitForTimeout(1500); };
    await p.goto('https://echopup.pages.dev/'); await p.waitForTimeout(2500);
    await press('#help'); await p.waitForTimeout(300); const help = await p.locator('#hp .ok').isVisible(); await press('#hp .ok');
    await press(`#mode [data-mode=${mode}]`); await crash();
    const first = await text('#dp .score'); if (await p.locator('#dp .decline').isVisible()) await press('#dp .decline'); await p.waitForTimeout(700); await press('#dp .again'); await p.waitForTimeout(600); const again = !(await p.locator('#dp .card').isVisible());
    await crash(); if (await p.locator('#dp .decline').isVisible()) await press('#dp .decline'); await p.waitForTimeout(700); const card = await p.locator('#dp').innerText();
    if (await p.locator('#dp .board').isVisible()) await press('#dp .board'); else { console.log(n, 'card:', JSON.stringify(card.replace(/\s+/g, ' ').slice(0, 170))); await p.reload(); await p.waitForTimeout(1500); await press('#lbbtn'); } // the Daily card has Submit there
    await p.waitForTimeout(1200);
    const lists = {}; for (const [md, t] of [['daily', 'daily'], ['daily', 'points'], ['endless', 'week'], ['endless', 'all']]) { await press(`#lb .sw [data-mode=${md}]`); await press(`#lb .tabs [data-tab=${t}]`); await p.waitForTimeout(1200); lists[t] = await p.locator('#lb .pc, #lb li:not(.gap)').count(); }
    await press('#lb .mine'); const stats = await p.locator('#lb dl div').count();
    console.log(n, mode, JSON.stringify({ tickets, help, first: first.replace(/\s/g, ''), again, lists, stats, lang: await p.evaluate(() => document.documentElement.lang), errs, bad }));
  }));
  await b.close();
})().catch((e) => { console.error(e.message); process.exit(1); });
