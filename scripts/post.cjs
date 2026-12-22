// Community post pictures (1080x1350, ET and EN) with the current top three of a leaderboard.
//   node scripts/post.cjs [all|week:2026-W52|daily:2026-12-22] [out-dir]
const { chromium } = require('/Users/margussellin/www/codename/node_modules/playwright-core');
const path = require('path');
const [board = 'all', out = 'art'] = process.argv.slice(2);
(async () => {
  const r = await fetch(`https://echopup.pages.dev/api/board?b=${encodeURIComponent(board)}`, { headers: { 'x-player': 'posterposterposter00' } });
  const top = (await r.json()).top.slice(0, 3).map((t) => [t.name, t.score]);
  console.log(board, JSON.stringify(top));
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  for (const l of ['et', 'en']) {
    const p = await b.newPage({ viewport: { width: 1080, height: 1350 } });
    p.on('pageerror', (e) => console.error(e.message));
    await p.goto(`file://${path.resolve(__dirname, '../art/poster.html')}?w=1080&h=1350&v=post-${l}&b=${encodeURIComponent(JSON.stringify(top))}`);
    await p.waitForFunction(() => document.title === 'done', null, { timeout: 8000 });
    await p.screenshot({ path: path.join(out, `post-${l}.png`) });
  }
  process.exit(0);
})().catch((e) => { console.error(e.message); process.exit(1); });
