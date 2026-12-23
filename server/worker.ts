// Cloudflare Worker entry: static game files come from dist/ (assets), /api/* goes to the handler,
// /g/* and /c/* (group and challenge links) get the game page with per-link Open Graph tags.
// Public address: echopup.pages.dev, a thin Pages project (edge/pages) that forwards here, so this Worker's secret
// (which seeds the daily cave), database and limits stay as they were. The old workers.dev addresses move pages there;
// their /api keeps working for open tabs and older builds.
import { cleanErrors } from './errors';
import { Env, handle } from './api';
import { sweepBots } from './bots';
import { cleanQuota } from './quota';
import { linkPage } from './pages';

const OLD_HOSTS = ['ping.sellinmargus.workers.dev', 'echopup.sellinmargus.workers.dev'];
const PUBLIC_ORIGIN = 'https://echopup.pages.dev';

/** Runs on the old address: puts this browser's saved game data after # (never sent to a server) and moves on. */
function movePage(to: string): Response {
  const target = JSON.stringify(to).replace(/</g, '\\u003c');
  const html = `<!DOCTYPE html><html><head><meta charset="utf-8"><meta name="referrer" content="origin"><title>Echo Pup</title><style>body{background:#000}</style></head><body><script>
var to=${target},h=location.hash;try{var d={},n=0;for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);if(k.indexOf('ping.')===0&&k!=='ping.runs.v1'){d[k]=localStorage.getItem(k);n++}}
if(n){var b=new TextEncoder().encode(JSON.stringify(d)),s='';for(var j=0;j<b.length;j++)s+=String.fromCharCode(b[j]);s=btoa(s).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,'');if(s.length<200000)h=(h?h+'&':'#')+'m='+s}}catch(e){}
location.replace(to+h)</script></body></html>`;
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (OLD_HOSTS.includes(url.hostname) && !url.pathname.startsWith('/api/')) {
      const to = PUBLIC_ORIGIN + url.pathname + url.search;
      // A person's browser gets a page that carries their saved data over (src/move.ts); link previews, images and
      // everything else get a plain redirect.
      return req.method === 'GET' && req.headers.get('sec-fetch-dest') === 'document' ? movePage(to) : Response.redirect(to, 301);
    }
    if (/^\/(api|g|c)\//.test(url.pathname) || (url.pathname === '/' && url.searchParams.get('lang') === 'et')) return (await linkPage(req, env)) ?? handle(req, env);
    return env.ASSETS ? env.ASSETS.fetch(req) : new Response('not found', { status: 404 });
  },
  /** Every 5 minutes: label scores made by a script. */
  async scheduled(_event: unknown, env: Env): Promise<void> {
    await Promise.all([sweepBots(env.DB), cleanQuota(env.DB), cleanErrors(env.DB)]);
  },
};
