// npm run dev   -> watch + serve on http://localhost:5173
// npm run build -> dist/index.html (single self-contained file to share)
import * as esbuild from 'esbuild';
import fs from 'node:fs';
import { createHash } from 'node:crypto';

const serve = process.argv.includes('--serve');
const icon = fs.readFileSync('art/icon.svg', 'utf8').trim();
// Portal builds (PING_PORTAL=crazygames) load the portal's SDK and go to dist-<portal>/ with a zip for upload.
// PING_PORTAL=portal: the same without any SDK, for Kongregate and as the base for Y8 (docs/portals.md).
const portal = process.env.PING_PORTAL ?? '';
const SDK_TAGS = { crazygames: '<script src="https://sdk.crazygames.com/crazygames-sdk-v3.js"></script>' };
// Display font (Chakra Petch 600/700, SIL OFL, art/fonts/OFL.txt), subset to Basic Latin and inlined as data URLs:
// portal builds may not load anything from another origin, and the page stays one file.
const fontFaces = [600, 700]
  .map((w) => `@font-face { font-family: "Chakra Petch"; font-style: normal; font-weight: ${w}; font-display: swap; src: url(data:font/woff2;base64,${fs.readFileSync(`art/fonts/chakra-petch-${w}.woff2`).toString('base64')}) format("woff2"); }`)
  .join('\n      ');
const template = fs
  .readFileSync('index.html', 'utf8')
  .replace('/*FONTS*/', () => fontFaces)
  .replace('ICONSVG', encodeURIComponent(icon))
  .replace('<!--PORTAL-->', () => SDK_TAGS[portal] ?? '');
// Leaderboard API base: '' = same origin (game served by the Cloudflare Worker), 'off' = no leaderboard,
// or a full URL for builds hosted elsewhere (itch.io, CrazyGames): PING_API=https://... npm run build
const api = process.env.PING_API ?? (serve ? 'http://localhost:8787' : '');
// Home-screen app: only the page on our own site (same-origin API) links the manifest (src/install.ts).
const PWA = `<link rel="manifest" href="/manifest.webmanifest" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent" />
    <meta name="apple-mobile-web-app-title" content="Echo Pup" />`;
// Portals allow no links to our own site: the share-preview and home-screen lines go (nobody shares a portal's inner page).
const head = portal ? template.replace(/^.*https:\/\/echopup\.pages\.dev.*\n/gm, '') : template;
const page = head.replace('<!--PWA-->', () => (!portal && api === '' ? PWA : ''));
const opts = { entryPoints: ['src/main.ts'], bundle: true, format: 'iife', target: 'es2019', minify: !serve, define: { __ESCAPE_FROM__: JSON.stringify(process.env.PING_ESCAPE_FROM ?? ''), __API__: JSON.stringify(api), __TELEMETRY__: JSON.stringify(process.env.PING_TELEMETRY ?? 'on'), __PORTAL__: JSON.stringify(portal), __ADS__: JSON.stringify(process.env.PING_ADS ?? 'off') } };

if (serve) {
  fs.mkdirSync('www', { recursive: true });
  fs.writeFileSync('www/index.html', page.replace('<!--GAME-->', () => '<script src="game.js"></script>'));
  const ctx = await esbuild.context({ ...opts, outfile: 'www/game.js', sourcemap: true });
  await ctx.watch();
  const { port } = await ctx.serve({ servedir: 'www', port: Number(process.env.PORT) || 5173 }); // PORT=5199 npm run dev: a second worktree
  console.log(`PING dev server: http://localhost:${port}`);
} else {
  const res = await esbuild.build({ ...opts, write: false });
  const js = res.outputFiles[0].text.replace(/<\/script/gi, '<\\/script');
  const out = portal ? `dist-${portal}` : 'dist';
  fs.mkdirSync(out, { recursive: true });
  // The page knows its version and asks version.txt for the newest one (src/update.ts).
  const v = createHash('sha256').update(page).update(js).digest('hex').slice(0, 12);
  fs.writeFileSync(`${out}/index.html`, page.replace('<!--GAME-->', () => `<script data-v="${v}">${js}</script>`));
  if (!portal) fs.writeFileSync('dist/version.txt', v);
  // Share image and icons, served next to the page by the Worker (wrangler.toml [assets] = ./dist).
  if (!portal) for (const f of ['og.png', 'icon-180.png', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'manifest.webmanifest', 'sw.js']) fs.copyFileSync(`art/${f}`, `dist/${f}`);
  console.log(`${out}/index.html  ${(fs.statSync(`${out}/index.html`).size / 1024).toFixed(1)} KB`);
}
