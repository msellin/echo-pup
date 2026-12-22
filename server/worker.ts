// Cloudflare Worker entry: static game files come from dist/ (assets), /api/* goes to the handler,
// /g/* and /c/* (group and challenge links) get the game page with per-link Open Graph tags.
// Public address: echopup.sellinmargus.workers.dev, a thin Worker (edge/echopup) that forwards here, so this Worker's
// secret (which seeds the daily cave), database and limits stay as they were. The old ping.… address redirects
// pages there; its /api keeps working for open tabs and older builds.
import { Env, handle } from './api';
import { linkPage } from './pages';

const OLD_HOST = 'ping.sellinmargus.workers.dev';
const PUBLIC_ORIGIN = 'https://echopup.sellinmargus.workers.dev';

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    const url = new URL(req.url);
    if (url.hostname === OLD_HOST && !url.pathname.startsWith('/api/')) return Response.redirect(PUBLIC_ORIGIN + url.pathname + url.search, 301);
    if (/^\/(api|g|c)\//.test(url.pathname) || (url.pathname === '/' && url.searchParams.get('lang') === 'et')) return (await linkPage(req, env)) ?? handle(req, env);
    return env.ASSETS ? env.ASSETS.fetch(req) : new Response('not found', { status: 404 });
  },
};
