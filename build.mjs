// npm run dev   -> watch + serve on http://localhost:5173
// npm run build -> dist/index.html (single self-contained file to share)
import * as esbuild from 'esbuild';
import fs from 'node:fs';

const serve = process.argv.includes('--serve');
const icon = fs.readFileSync('www/static/icon.svg', 'utf8').trim();
const template = fs.readFileSync('index.html', 'utf8').replace('ICONSVG', encodeURIComponent(icon));
// Leaderboard API base: '' = same origin (game served by the Cloudflare Worker), 'off' = no leaderboard,
// or a full URL for builds hosted elsewhere (itch.io, CrazyGames): PING_API=https://... npm run build
const api = process.env.PING_API ?? (serve ? 'http://localhost:8787' : '');
const opts = { entryPoints: ['src/main.ts'], bundle: true, format: 'iife', target: 'es2019', minify: !serve, define: { __API__: JSON.stringify(api), __TELEMETRY__: JSON.stringify(process.env.PING_TELEMETRY ?? 'on') } };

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
  fs.mkdirSync('dist', { recursive: true });
  fs.writeFileSync('dist/index.html', template.replace('<!--GAME-->', () => `<script>${js}</script>`));
  // Share image and icons, served next to the page by the Worker (wrangler.toml [assets] = ./dist).
  for (const f of ['og.png', 'icon-180.png', 'icon-512.png']) fs.copyFileSync(`www/static/${f}`, `dist/${f}`);
  console.log(`dist/index.html  ${(fs.statSync('dist/index.html').size / 1024).toFixed(1)} KB`);
}
