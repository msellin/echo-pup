// Trailer recorder: a bot flies one Daily cave in the real page, frame by frame (62.5 a second), with the game's own sound.
// No server: tickets are faked with a test seed (never a seed from the cave pool). Smooth however slow the computer is.
//   npm run build && python3 -m http.server 8790 -d dist &
//   node dev/tools/record.cjs find  <from> <to>                      which test seeds the bot gets out of, with score
//   node dev/tools/record.cjs film  <folder> <seed> wide|tall "0-8,16-22,34-99"   seconds of the flight to keep -> trailer-<shape>.mp4
//   node dev/tools/record.cjs shots <folder> <seed> wide|tall "0.6,5,20"          still pictures at these seconds, and the win card
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const src = fs.readFileSync(__dirname + '/play-names.cjs', 'utf8');
const exe = eval('(()=>{' + src.slice(src.indexOf('const fs='), src.indexOf('(async()=>')).replace(/;\s*$/, '') + ';return exe})()');
const { chromium } = require('/Users/margussellin/www/codename/node_modules/playwright-core');
const [cmd, A, B, shape = 'wide', list = ''] = process.argv.slice(2);
const FRAME = 16, URL_ = 'http://localhost:8790/?lang=en';
const CAPTIONS = [[0.9, 3.3, 'Tap to flap. Every tap is a ping.'], [3.5, 6, 'It lights the cave. Then it goes dark.'], [11, 15, 'Fly by what you remember.'], [27.2, 31.3, 'Stay quiet: your score grows up to x5.'], [35.8, 40, 'Can you get out?']];

async function open(b, seed, view, sound) {
  const ctx = await b.newContext(view), p = await ctx.newPage(); p.setDefaultTimeout(20000);
  p.on('pageerror', (e) => console.log('page error', e.message));
  await p.route('**/api/**', (r) => {
    const u = new URL(r.request().url()), day = new Date().toISOString().slice(0, 10), m = u.searchParams.get('mode');
    const o = u.pathname === '/api/ticket' ? { ticket: Buffer.from('{"p":"x"}').toString('base64') + '.x', seed, mode: m, day: m === 'daily' ? day : null, quiet: 3900, build: BUILD } : u.pathname === '/api/board' ? { top: [], bots: [], me: null } : { ok: true };
    return r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(o) });
  });
  await p.clock.install();
  await p.addInitScript((sound) => {
    localStorage.setItem('ping.best.v1', JSON.stringify({ score: 900, silence: 1 })); // not a first run: no help and no slow motion
    if (!sound) return;
    // The game's sound, rendered in step with the frames instead of in real time.
    window.AudioContext = function () {
      const ac = new OfflineAudioContext(2, 48000 * 75, 48000), stop = OfflineAudioContext.prototype.suspend.bind(ac), go = OfflineAudioContext.prototype.resume.bind(ac);
      Object.defineProperty(ac, 'state', { get: () => 'running' }); ac.resume = ac.suspend = async () => {};
      let k = 1, next = stop((768 * k) / 48000); window.__done = ac.startRendering();
      window.__sound = async () => { await next; k++; next = stop((768 * k) / 48000); void go(); };
      window.__soundEnd = async () => { await next; const f = window.__done; void go(); const buf = await f, n = Math.min(buf.length, 768 * k), out = new Int16Array(n * 2);
        for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) out[i * 2 + c] = Math.max(-1, Math.min(1, d[i])) * 32767; }
        const by = new Uint8Array(out.buffer); let s = ''; for (let i = 0; i < by.length; i += 32768) s += String.fromCharCode(...by.subarray(i, i + 32768)); return btoa(s); };
      return ac;
    };
  }, sound);
  await p.goto(URL_); await p.clock.pauseAt(Date.now() + 1500); /* from here time moves only with runFor */ for (let i = 0; i < 90; i++) await p.clock.runFor(FRAME);
  await p.evaluate(() => {
    let r = 7; const rnd = () => ((r = (r * 16807) % 2147483647) / 2147483647); let last = -1, aim = 0.12;
    window.__steer = () => {
      const g = window.__ping; if (g.phase !== 'run') return { over: g.phase === 'dead', out: g.escaped, score: Math.floor(g.score), m: g.px / 20, taps: g.taps.length };
      const X = g.px + 45; let c = -1e9, f = 1e9;
      for (const s of g.cave.segs) { if (s.maxX < g.px - 20 || s.minX > X + 40) continue; const hi = Math.max(s.y1, s.y2), lo = Math.min(s.y1, s.y2); if (s.kind === 'ceiling' || (s.kind === 'spike' && s.feat.top)) c = Math.max(c, hi); else f = Math.min(f, lo); }
      if (g.py > (c + f) / 2 + (f - c) * aim && g.vy > -40 && g.time - last > 0.14) { last = g.time; aim = 0.06 + rnd() * 0.12; g.input(); }
      return { over: false, m: g.px / 20 };
    };
  });
  return p;
}
let BUILD = '';
(async () => {
  BUILD = (await (await fetch(URL_)).text()).match(/proto-\d+/)[0];
  const b = await chromium.launch({ executablePath: exe });
  const small = { viewport: { width: 1280, height: 720 } };
  const start = async (p) => { await p.locator('#mode [data-mode=daily]').click(); for (let i = 0; i < 40 && (await p.evaluate(() => __ping.phase)) !== 'run'; i++) await p.clock.runFor(FRAME); };
  if (cmd === 'find') {
    const seeds = []; for (let s = +A; s <= +B; s++) seeds.push(s);
    await Promise.all([0, 1, 2, 3].map(async () => { while (seeds.length) { const s = seeds.shift(), p = await open(b, s, small, false); await start(p); let r; for (let i = 0; i < 3500; i++) { r = await p.evaluate(() => __steer()); if (r.over) break; await p.clock.runFor(FRAME); } console.log(s, r.out ? 'OUT' : 'crash', Math.round(r.m) + ' m', r.score, r.taps + ' taps'); await p.context().close(); } }));
    return b.close();
  }
  fs.mkdirSync(A, { recursive: true });
  const view = shape === 'tall' ? { viewport: { width: 432, height: 768 }, deviceScaleFactor: 2.5, hasTouch: true, isMobile: true } : { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1.5 };
  const film = cmd === 'film', p = await open(b, +B, view, film), tmp = path.join(A, 'frames-' + shape);
  if (film) { fs.rmSync(tmp, { recursive: true, force: true }); fs.mkdirSync(tmp); }
  const parts = film ? list.split(',').map((x) => x.split('-').map(Number)) : [], at = film ? [] : list.split(',').map(Number);
  if (film) await p.evaluate(async () => { const st = document.createElement('style'); st.textContent = '#cap{position:fixed;left:0;right:0;bottom:7%;text-align:center;font:700 34px "Chakra Petch",sans-serif;color:#fff;text-shadow:0 0 12px #000,0 0 4px #000;z-index:9;pointer-events:none;padding:0 20px}@media(max-width:600px){#cap{font-size:27px;bottom:14%}}'; const d = document.createElement('div'); d.id = 'cap'; document.body.append(st, d); });
  if (!film) await p.screenshot({ path: path.join(A, `${shape}-start.png`) });
  await start(p);
  let n = 0, over = -1, r;
  for (let i = 0; i < 4200; i++) {
    const t = (i * FRAME) / 1000; r = await p.evaluate(() => __steer()); if (r.over && over < 0) over = i;
    await p.clock.runFor(FRAME); if (film) await p.evaluate(() => window.__sound?.());
    if (film && parts.some(([a, z]) => t >= a && t < z)) {
      const cap = r.over ? '' : (CAPTIONS.find(([a, z]) => t >= a && t < z) ?? [])[2] ?? ''; await p.evaluate((c) => { const d = document.querySelector('#cap'); if (d.textContent !== c) d.textContent = c; }, cap);
      await p.screenshot({ path: path.join(tmp, String(n++).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 93 });
    }
    while (at.length && t >= at[0]) await p.screenshot({ path: path.join(A, `${shape}-${at.shift()}s.png`) });
    if (over >= 0 && (i - over) * FRAME > 5200) break;
  }
  console.log(shape, r.out ? 'OUT' : 'crash', Math.round(r.m) + ' m', r.score, n + ' frames');
  if (!film) await p.screenshot({ path: path.join(A, `${shape}-card.png`) });
  else {
    const raw = path.join(A, `sound-${shape}.pcm`); fs.writeFileSync(raw, Buffer.from(await p.evaluate(() => __soundEnd()), 'base64'));
    const cut = parts.map(([a, z], i) => `[1:a]atrim=${a}:${z},asetpts=PTS-STARTPTS,afade=t=in:d=0.05[a${i}]`).join(';') + ';' + parts.map((_, i) => `[a${i}]`).join('') + `concat=n=${parts.length}:v=0:a=1,loudnorm=I=-16:TP=-1.5[a]`;
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '62.5', '-i', path.join(tmp, '%05d.jpg'), '-f', 's16le', '-ar', '48000', '-ac', '2', '-i', raw, '-filter_complex', cut, '-map', '0:v', '-map', '[a]', '-r', '60', '-c:v', 'libx264', '-crf', '17', '-preset', 'medium', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', path.join(A, `trailer-${shape}.mp4`)]);
    fs.rmSync(tmp, { recursive: true }); fs.rmSync(raw);
  }
  await b.close();
})().catch((e) => { console.error(e.message.slice(0, 600)); process.exit(1); });
