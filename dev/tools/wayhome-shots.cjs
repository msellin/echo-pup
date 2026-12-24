// Way home: the start screen, the list of caves, crash and win cards, at 4 sizes in en and et; checks that nothing is cut off.
// Needs a build served on port 8790 (dev/tools/README.md), then:
//   node dev/tools/wayhome-shots.cjs <folder for pictures> [en|et] [WxH] [port 8790]
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(__dirname + '/play-names.cjs', 'utf8');
const exe = eval('(()=>{' + src.slice(src.indexOf('const fs='), src.indexOf('(async()=>')).replace(/;\s*$/, '') + ';return exe})()');
const { chromium } = require('/Users/margussellin/www/codename/node_modules/playwright-core');
const [out, onlyLang = '', only = '', PORT = 8790] = process.argv.slice(2);
const sizes = [[390, 844], [320, 568], [568, 320], [1440, 900]].filter(([w, h]) => !only || only === `${w}x${h}`);
const langs = ['en', 'et'].filter((l) => !onlyLang || l === onlyLang);
fs.mkdirSync(out, { recursive: true });
setTimeout(() => { console.error('timed out'); process.exit(2); }, 280000).unref();
let failed = false;
(async () => {
  const b = await chromium.launch({ executablePath: exe, headless: true });
  for (const lang of langs) await Promise.all(sizes.map(async ([w, h]) => {
    const n = `${w}x${h}-${lang}`, phone = w < 1000, errs = [], shots = [];
    const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: phone, isMobile: phone })).newPage(); p.setDefaultTimeout(8000);
    p.on('pageerror', (e) => errs.push(e.message));
    await p.route('**/api/**', (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '{}' }));
    const s = async (k) => { const f = path.join(out, `${k}-${n}.png`); await p.screenshot({ path: f }); shots.push(f); };
    const press = async (q) => { await p.waitForTimeout(400); const l = p.locator(q); if (phone) await l.tap(); else await l.click(); };
    // Everything visible inside `box` is inside it and on screen, buttons are big enough and no text is cut.
    const check = async (k, box, apart) => {
      const bad = await p.evaluate(([box, apart]) => {
        const vis = (e) => e.getClientRects().length && getComputedStyle(e).visibility !== 'hidden';
        const c = document.querySelector(box), r = c.getBoundingClientRect(), o = [];
        if (r.top < -0.5 || r.left < -0.5 || r.bottom > innerHeight + 0.5 || r.right > innerWidth + 0.5) o.push(`${box} ${Math.round(r.top)}..${Math.round(r.bottom)} of ${innerHeight}`);
        for (const e of c.querySelectorAll('*')) {
          if (!vis(e) || e.closest('svg, .score, .nudge, #links')) continue; // #links sits in the top corner
          const q = e.getBoundingClientRect(), name = `${e.tagName}.${e.className} ${(e.textContent || '').slice(0, 30)}`;
          if (q.width && (q.left < r.left - 0.5 || q.right > r.right + 0.5 || q.top < r.top - 0.5 || q.bottom > r.bottom + 0.5)) o.push('outside: ' + name);
          if (e.tagName === 'BUTTON' && q.height < 43.5) o.push('small: ' + name);
          if (['BUTTON', 'B', 'SMALL', 'P', 'H2', 'H3'].includes(e.tagName) && (e.scrollWidth > e.clientWidth + 1 && e.clientWidth)) o.push('cut text: ' + name);
          if (e.tagName === 'BUTTON' && e.scrollHeight > e.clientHeight + 1) o.push('cut text (height): ' + name);
        }
        const rects = apart.map((q) => [...document.querySelectorAll(q)].filter(vis).map((e) => [q, e.getBoundingClientRect()])).flat();
        for (let i = 0; i < rects.length; i++) for (let j = i + 1; j < rects.length; j++) {
          const [a, x] = rects[i], [d, y] = rects[j];
          if (x.width && y.width && x.left < y.right - 0.5 && x.right > y.left + 0.5 && x.top < y.bottom - 0.5 && x.bottom > y.top + 0.5) o.push(`${a} covers ${d}`);
        }
        return o;
      }, [box, apart]);
      if (bad.length) errs.push(k + ': ' + [...new Set(bad)].join(', '));
    };
    const start = async (k) => { await p.waitForTimeout(500); await s(k); await check(k, '#modebar', ['#mode button', '#mute', '#help', '#lang', '#links button', '#keep', '#notice']); };
    const card = async (k) => { await p.waitForTimeout(500); await s(k); await check(k, '#dp .card', ['#dp .card', '#mute', '#home']); await check(k, '#dp .card', ['#dp .acts button']); };
    const list = async (k) => { await p.waitForTimeout(300); await s(k); await check(k, '#wh .panel', ['#wh .panel button']); if (await p.evaluate(() => { const e = document.querySelector('#wh .panel'); return e.scrollHeight > e.clientHeight + 1; })) errs.push(k + ': the list scrolls'); };
    // Put the bat `m` metres in, in the middle of the cave, and let it fly there on its own.
    const to = (m, score) => p.evaluate(([m, score]) => new Promise((res) => {
      const g = window.__ping; const mid = () => { let c = 0, f = 600; for (const s of g.cave.segs) if (s.minX <= g.px && s.maxX >= g.px) { const y = (s.y1 + s.y2) / 2; if (s.kind === 'ceiling' || (s.kind === 'spike' && s.feat.top)) c = Math.max(c, y); else f = Math.min(f, y); } return (c + f) / 2; };
      window.__hold = true; g.score = score;
      const f = () => { if (!window.__hold || g.phase !== 'run') return; g.py = mid(); g.vy = 0; requestAnimationFrame(f); };
      g.px = m * 20 - 150; g.cave.ensure(g.px + 2400); f(); const w = () => (g.px >= m * 20 || g.phase !== 'run' ? res() : requestAnimationFrame(w)); w();
    }), [m, score]);
    const crash = async () => { await p.evaluate(() => { window.__hold = false; __ping.py = -100; }); await p.waitForTimeout(1600); };
    const running = () => p.waitForFunction(() => __ping.phase === 'run');
    const getOut = async (score) => { await to(await p.evaluate(() => __ping.finishM - 4), score); await p.waitForFunction(() => __ping.escaped); await p.waitForTimeout(3000); };
    const cave = () => p.evaluate(() => __ping.caveNo);
    const expect = async (k, what) => { if (!(await p.evaluate(what))) errs.push(k); };
    const store = (caves) => p.evaluate((c) => localStorage.setItem('ping.wayhome.v1', JSON.stringify({ caves: c })), caves);
    const done = (o = {}) => ({ score: 700, stars: 2, m: 300, out: true, skipped: false, crashes: 1, ...o });

    await p.goto(`http://localhost:${PORT}/?wayhome=1&lang=${lang}`); await p.waitForTimeout(1200);
    await start('01-start-new');
    await press('#mode .caves'); await list('02-list-new'); await press('#wh .x');
    await press('#mode [data-mode=home]'); await running();
    await to(120, 130); await crash(); await card('03-crash'); await expect('skip too early', () => document.querySelector('#dp .skip').offsetParent === null);
    for (let i = 0; i < 2; i++) { await press('#dp .again'); await running(); await to(120, 130); await crash(); }
    await card('04-crash-skip'); await expect('no skip after three crashes', () => !!document.querySelector('#dp .skip').offsetParent);
    await press('#dp .again'); await running(); await to(200, 420); await p.waitForTimeout(100); await s('05-daylight');
    await getOut(100); await card('06-win-no-star'); if (await cave() !== 1) errs.push('the win card left its cave');
    await press('#dp .redo'); await running(); if (await cave() !== 1) errs.push('"more stars" flew another cave');
    await getOut(900); await card('07-win-crown');
    await press('#dp .again'); await running(); if (await cave() !== 2) errs.push('"Next cave" did not fly cave 2');
    // Skip cave 2 from the crash card.
    await crash(); for (let i = 0; i < 2; i++) { await press('#dp .again'); await running(); await crash(); }
    await press('#dp .skip'); await running(); if (await cave() !== 3) errs.push('skip did not open cave 3');
    await crash(); await press('#dp .list'); await list('08-list-some'); await press('#wh .grid button:nth-child(1)'); await running(); if (await cave() !== 1) errs.push('the list did not fly cave 1');
    await crash(); await card('09-crash-after-out');
    await press('#home'); await start('10-start-progress'); await expect('Home leaves Way home on screen', () => __ping.phase === 'ready' && __ping.mode !== 'home');
    // The last cave with one still dark, then the ending.
    await store(Object.fromEntries([1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => [i, i === 6 ? done({ out: false, skipped: true, stars: 0, score: 0 }) : done()])));
    await p.reload(); await p.waitForTimeout(1200);
    await press('#mode .caves'); await list('11-list-dark'); await press('#wh .grid button:nth-child(10)'); await running(); await getOut(1000); await card('12-win-dark-left');
    await press('#dp .again'); await running(); if (await cave() !== 6) errs.push('"Next cave" did not lead back to the dark cave'); await getOut(800); await card('13-you-are-home');
    await press('#home'); await start('14-start-all'); await press('#mode .caves'); await list('15-list-all');
    console.log(n, errs.length ? 'FAIL' : 'ok', errs.join(' | '));
    if (errs.length) failed = true;
    // One small contact sheet per size and language.
    const sheet = await b.newPage({ viewport: { width: 1200, height: 800 } });
    await sheet.setContent(`<body style="margin:0;background:#444;display:grid;grid-template-columns:repeat(${w > h ? 3 : 5},1fr);gap:4px">${shots.map((f) => `<figure style="margin:0;font:11px sans-serif;color:#fff"><img style="width:100%;display:block" src="data:image/png;base64,${fs.readFileSync(f).toString('base64')}">${path.basename(f, '.png')}</figure>`).join('')}</body>`);
    await sheet.screenshot({ path: path.join(out, `sheet-${n}.jpg`), fullPage: true, quality: 70, type: 'jpeg' });
    await sheet.close();
  }));
  await b.close();
  process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e.message.slice(0, 400)); process.exit(1); });
