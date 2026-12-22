// npm run dev   -> watch + serve on http://localhost:5173
// npm run build -> dist/index.html (single self-contained file to share)
import * as esbuild from 'esbuild';
import fs from 'node:fs';

const serve = process.argv.includes('--serve');
const icon = fs.readFileSync('art/icon.svg', 'utf8').trim();
// Portal builds (PING_PORTAL=crazygames) load the portal's SDK and go to dist-<portal>/ with a zip for upload.
const portal = process.env.PING_PORTAL ?? '';
const SDK_TAGS = { crazygames: '<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>' };
const template = fs
  .readFileSync('index.html', 'utf8')
  .replace('ICONSVG', encodeURIComponent(icon))
  .replace('<!--PORTAL-->', () => SDK_TAGS[portal] ?? '');
// Leaderboard API base: '' = same origin (game served by the Cloudflare Worker), 'off' = no leaderboard,
// or a full URL for builds hosted elsewhere (itch.io, CrazyGames): PING_API=https://... npm run build
const api = process.env.PING_API ?? (serve ? 'http://localhost:8787' : '');
const opts = { entryPoints: ['src/main.ts'], bundle: true, format: 'iife', target: 'es2019', minify: !serve, define: { __API__: JSON.stringify(api), __TELEMETRY__: JSON.stringify(process.env.PING_TELEMETRY ?? 'on'), __PORTAL__: JSON.stringify(portal), __ADS__: JSON.stringify(process.env.PING_ADS ?? 'off') } };

if (serve) {
  fs.mkdirSync('www', { recursive: true });
  fs.writeFileSync('www/index.html', template.replace('<!--GAME-->', () => '<script src="game.js"></script>'));
  const ctx = await esbuild.context({ ...opts, outfile: 'www/game.js', sourcemap: true });
  await ctx.watch();
  const { port } = await ctx.serve({ servedir: 'www', port: 5173 });
  console.log(`PING dev server: http://localhost:${port}`);
} else {
  const res = await esbuild.build({ ...opts, write: false });
  const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const out = portal ? `dist-${portal}` : 'dist';
  fs.mkdirSync(out, { recursive: true });
  fs.writeFileSync(`${out}/index.html`, template.replace('<!--GAME-->', () => `<script>${js}</script>`));
  // Share image and icons, served next to the page by the Worker (wrangler.toml [assets] = ./dist).
  if (!portal) for (const f of ['og.png', 'icon-180.png', 'icon-512.png']) fs.copyFileSync(`art/${f}`, `dist/${f}`);
  console.log(`${out}/index.html  ${(fs.statSync(`${out}/index.html`).size / 1024).toFixed(1)} KB`);
}
