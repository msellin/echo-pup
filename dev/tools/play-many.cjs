// Our own bots play many whole games through the real page and a real local server, with trusted touch, mouse and key input, and
// check every step: start, crash, submit or not, place, leaderboard, play again, switch mode. One page cheats with made-up taps.
// npx wrangler dev --port 8788 --persist-to <folder> (after schema.sql on that folder), then:
// node dev/tools/play-many.cjs <folder for pictures> [games 500] [pages 12] [port 8788] [out]
// 'out': the Daily cave has a way out (page built with PING_ESCAPE_FROM, server run with --define __ESCAPE_FROM__): longer flights,
// and the stars, the win card and its buttons are checked too.
const fs = require('fs');
const src = fs.readFileSync(__dirname + '/play-names.cjs', 'utf8');
const exe = eval('(()=>{' + src.slice(src.indexOf('const fs='), src.indexOf('(async()=>')).replace(/;\s*$/, '') + ';return exe})()');
const { chromium } = require('/Users/margussellin/www/codename/node_modules/playwright-core');
const [out, G = 500, P = 12, PORT = 8788, OUT = ''] = process.argv.slice(2);
fs.mkdirSync(out, { recursive: true });
const KINDS = [[390, 844, 'touch', 'en'], [320, 568, 'touch', 'et'], [1440, 900, 'mouse', 'en'], [568, 320, 'touch', 'et'], [1440, 900, 'keyboard', 'et'], [320, 460, 'touch', 'en']];
const NAMES = ['Mari', 'Jaan', 'Kertu', 'Rasmus', 'Liisa', 'Tõnu', 'Anna', 'Oskar', 'Grete', 'Karl', 'Robi', 'Maarja', 'Siim', 'Eva'];
const S = { games: 0, daily: 0, endless: 0, submitted: 0, declined: 0, short: 0, emptyName: 0, boards: 0, again: 0, switched: 0, bot: 0, wins: 0, stars: [0, 0, 0, 0], quiet: 0, best: 0, secs: 0 }, faults = {}, times = [];
const fault = (k, d) => { (faults[k] ??= []).push(d); console.log('FAULT', k, d); };
const t0 = Date.now();
(async () => {
  const b = await chromium.launch({ executablePath: exe, headless: true });
  let left = Number(G);
  const skips = {}; // Daily runs with a way out that were not submitted: the best one goes with the next Submit
  const bests = {}; // player's best per board, as the server should show it
  await Promise.all(Array.from({ length: Number(P) }, async (_, i) => {
    const [w, h, how, lang] = KINDS[i % KINDS.length], cheat = i === Number(P) - 1, name = cheat ? 'Robi' : NAMES[i % NAMES.length], id = `${w}x${h}-${lang}`;
    const ctx = await b.newContext({ viewport: { width: w, height: h }, hasTouch: how === 'touch', isMobile: how === 'touch' });
    const p = await ctx.newPage(); p.setDefaultTimeout(20000);
    p.on('pageerror', (e) => fault('page error', id + ' ' + e.message));
    let reply = null;
    p.on('response', async (r) => { const u = r.url(); if (u.endsWith('/api/score')) reply = { status: r.status(), body: await r.json().catch(() => null), sent: r.request().postDataJSON() }; if (r.status() >= 400 && u.includes('/api/')) fault('server ' + r.status(), u.replace(/.*\/api/, '/api')); });
    const shot = async (k) => { const f = `${out}/${k}-${id}.png`; if (!fs.existsSync(f) && !cheat) await p.screenshot({ path: f }); };
    const press = async (q) => { const l = p.locator(q); if (how === 'touch') await l.tap(); else await l.click(); };
    await p.exposeFunction('realTap', () => (how === 'touch' ? p.touchscreen.tap(w / 2, h * 0.3) : how === 'mouse' ? p.mouse.click(w / 2, h * 0.3) : p.keyboard.press('Space')).catch(() => {}));
    await p.goto(`http://localhost:${PORT}/?lang=${lang}`); await p.waitForTimeout(1500);
    if (how !== 'keyboard') { await p.evaluate(() => window.realTap()); await p.waitForTimeout(300); if ((await p.evaluate(() => __ping.phase)) !== 'ready') fault('background tap started a run', id); }
    let mode = i % 2 ? 'endless' : 'daily', from = 'start';
    while (left > 0) {
      left--; const n = S.games;
      try {
        if (from === 'start') await press(`#mode [data-mode=${mode}]`); else { await press('#dp .again'); S.again++; }
        await p.waitForFunction(() => __ping.phase === 'run', null, { timeout: 20000 });
        const m = await p.evaluate(() => __ping.mode); if (m !== mode) fault('wrong mode', `${m} instead of ${mode}`);
        const until = OUT && mode === 'daily' && Math.random() < 0.7 ? 60 : Math.random() < 0.25 ? 2 + Math.random() * 3 : 6 + Math.random() * 16; // seconds this bot tries to stay alive
        const g = await p.evaluate(([until, cheat]) => new Promise((res) => {
          const g = window.__ping, t0 = performance.now(); let last = 0, aim = 0.12; // a new aim after every tap: no two bots fly the same run (that is what a script looks like)
          const tap = () => (cheat ? document.querySelector('#c').dispatchEvent(new PointerEvent('pointerdown', { pointerType: 'mouse', bubbles: true })) : window.realTap());
          const f = () => {
            const t = performance.now(); if (g.phase === 'dead') return res({ esc: g.escaped, stars: g.stars, score: Math.floor(g.score), m: Math.floor(g.px / 20), s: (t - t0) / 1000 });
            if (t - t0 > 90000) return res(null);
            const X = g.px + 45; let c = -1e9, fl = 1e9;
            for (const s of g.cave.segs) { if (s.maxX < g.px - 20 || s.minX > X + 40) continue; const hi = Math.max(s.y1, s.y2), lo = Math.min(s.y1, s.y2); if (s.kind === 'ceiling' || (s.kind === 'spike' && s.feat.top)) c = Math.max(c, hi); else fl = Math.min(fl, lo); }
            if ((t - t0) / 1000 < until && g.py > (c + fl) / 2 + (fl - c) * aim && g.vy > -40 && t - last > 140) { last = t; aim = 0.06 + Math.random() * 0.12; tap(); }
            requestAnimationFrame(f);
          }; f();
        }), [until, cheat]);
        if (!g) { fault('run never ended', id); break; }
        S.games++; S[mode]++; S.best = Math.max(S.best, g.score); S.secs += g.s; times.push(g.s);
        await p.waitForSelector('#dp.open'); await p.waitForTimeout(1300); const fin = OUT && mode === 'daily';
        if (fin) {
          S.stars[g.stars]++; if (g.esc) S.wins++;
          const f = await p.evaluate(() => ({ won: !!document.querySelector('#dp .card.won'), fin: !!document.querySelector('#dp .card.fin'), line: document.querySelector('#dp .ctx').textContent, on: document.querySelectorAll('#dp .stars .on').length, saved: JSON.parse(localStorage.getItem('ping.caves.v1')), day: __ping.day, quiet: __ping.quiet }));
          if (f.won !== g.esc || !f.fin) fault('wrong card in the Daily cave', JSON.stringify(f)); if (!f.line) fault('no goal line', id); if (g.esc !== (g.m >= 500)) fault('out at the wrong place', g.m);
          if (f.on !== f.saved.days[f.day].stars || f.on < g.stars) fault('wrong stars', JSON.stringify([f.on, g.stars])); if (!f.quiet) fault('no quiet score from the server', id); else if (g.esc && g.score >= f.quiet) S.quiet++;
          await shot(g.esc ? 'win' : 'crash-' + g.stars);
        } else if (OUT && (await p.evaluate(() => !!document.querySelector('#dp .card.fin')))) fault('Daily card in Endless', id);
        const scr = await p.evaluate(() => ({ s: document.querySelector('#dp .card').dataset.screen, score: Number(document.querySelector('#dp .score').textContent.replace(/\D/g, '')), out: (() => { const q = document.querySelector('#dp .card').getBoundingClientRect(); return q.top < -1 || q.bottom > innerHeight + 1 || q.left < -1 || q.right > innerWidth + 1; })() }));
        if (scr.score !== g.score) fault('shown score differs', `${scr.score} vs ${g.score}`);
        if (scr.out) fault('card outside the screen', id + ' ' + scr.s);
        if (scr.s !== (g.score >= 100 && !fin ? 'submit' : 'result')) fault('wrong screen after a crash', `${scr.s} at ${g.score}`);
        if (fin && g.score >= 100 && Math.random() < 0.6) { await press('#dp .save'); await p.waitForTimeout(700); scr.s = 'submit'; if ((await p.evaluate(() => document.querySelector('#dp .card').dataset.screen)) !== 'submit') fault('Submit score did not open the form', id); }
        if (scr.s === 'result') { S.short++; if (fin) (skips[i] ??= []).push(g.score); await shot('crash-short'); }
        else if (!cheat && Math.random() < 0.2) { await shot('submit'); await press('#dp .decline'); S.declined++; if (fin) (skips[i] ??= []).push(g.score); await p.waitForTimeout(700); /* taps are ignored for 0.5 s here, on purpose */ await shot('not-submitted'); if ((await p.evaluate(() => document.querySelector('#dp .card').dataset.screen)) !== 'result') fault("Don't submit did not close the form", id); }
        else {
          const field = p.locator('#dpname'); await shot('submit');
          if (Math.random() < 0.1) { S.emptyName++; reply = null; await field.fill(''); await press('#dp .send'); await p.waitForTimeout(400); await shot('no-name'); if (reply) fault('sent without a name', id); }
          if ((await field.inputValue()) !== name) { await field.fill(name); await shot('name-typed'); }
          reply = null; await press('#dp .send'); for (let k = 0; k < 150 && !reply; k++) await p.waitForTimeout(100); await p.waitForTimeout(500);
          if (!reply) fault('no answer to a submit', id);
          else if (reply.status === 200) {
            S.submitted++; const skipped = fin ? Math.max(0, ...(skips[i] ?? [])) : 0, sent = Math.max(g.score, skipped); if (fin) skips[i] = []; // a better run of today that was not submitted goes instead
            if (reply.body.score !== sent) fault('server score differs', `${reply.body.score} vs ${g.score}`);
            const st = await p.evaluate(() => document.querySelector('#dp .status').innerText.replace(/\n/g, ' '));
            if (cheat) { S.bot++; if (!reply.body.bot) fault('cheat not labelled', g.score); }
            else {
              if (reply.body.bot) fault('real input called a bot', `${id} ${how} ${g.score}`);
              for (const [board, r] of Object.entries(reply.body.ranks)) { const k = i + '|' + board; bests[k] = Math.max(bests[k] ?? 0, sent); if (!r) fault('no place', board); else if (r.score !== bests[k]) fault('best on the board is wrong', `${board} ${r.score} vs ${bests[k]}`); }
              if (!st.includes(name)) fault('name missing after submit', st);
              await shot(mode === 'daily' ? 'sent-daily' : 'sent-endless');
            }
          }
        }
        if (!cheat && Math.random() < 0.3 && (await p.locator('#dp .board').isVisible())) {
          S.boards++; await press('#dp .board'); await p.waitForTimeout(700); await shot('board');
          const tab = mode === 'daily' ? 'daily' : 'week'; await press(`#lb .sw [data-mode=${mode}]`); await press(`#lb .tabs [data-tab=${tab}]`); await p.waitForTimeout(500);
          const order = await p.evaluate(() => { const v = [...document.querySelectorAll('#lb li:not(.gap):not(.bot)')].map((e) => Number((e.innerText.match(/(\d+)\s*$/) || [])[1])).filter((x) => !Number.isNaN(x)); return v; });
          if (order.some((v, k) => k && v > order[k - 1])) fault('list out of order', order.join(','));
          if (mode === 'daily') { await press('#lb .tabs [data-tab=points]'); await p.waitForTimeout(500); await shot('board-week-race'); }
          await press('#lb .mine'); await p.waitForTimeout(250); await shot('my-stats'); await press('#lb .close'); await p.waitForTimeout(250);
        }
        from = 'again';
        if (Math.random() < 0.15 && (await p.locator('#dp .other').isVisible())) { S.switched++; await press('#dp .other'); await p.waitForTimeout(900); await shot('start-returning'); if ((await p.evaluate(() => __ping.phase)) !== 'ready') fault('switch did not go to the start screen', id); mode = mode === 'daily' ? 'endless' : 'daily'; from = 'start'; }
      } catch (e) { fault('stuck', `${id} game ${n}: ${e.message.split('\n')[0]} ${(e.message.match(/locator\('.*?'\)/) || [''])[0]}`); await p.screenshot({ path: `${out}/STUCK-${i}-${n}.png` }).catch(() => {}); skips[i] = []; await p.goto(`http://localhost:${PORT}/?lang=${lang}`).catch(() => {}); await p.waitForTimeout(1500); from = 'start'; }
    }
    await ctx.close();
  }));
  times.sort((a, c) => a - c);
  console.log(JSON.stringify({ ...S, secs: Math.round(S.secs), medianRun: times[times.length >> 1]?.toFixed(1), minutes: ((Date.now() - t0) / 60000).toFixed(1), players: Object.keys(bests).length }));
  console.log('faults', Object.values(faults).flat().length, JSON.stringify(Object.fromEntries(Object.entries(faults).map(([k, v]) => [k, [v.length, ...v.slice(0, 4)]])), null, 1));
  fs.writeFileSync(out + '/bests.json', JSON.stringify(bests)); process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
