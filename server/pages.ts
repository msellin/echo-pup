// /g/<code> (group invite) and /c/<id> (challenge): the normal game page with per-link Open Graph tags, because
// Facebook, WhatsApp and Messenger read the preview from the HTML the server sends (they run no JavaScript).
// og:image stays the site's og.png. An unknown code or id gets the default page; the game then says what happened.
import { Env, utcDay } from './api';
import { CODE_RE, groupName, readChallenge } from './groups';

const TAGLINE = 'Same cave for everyone today. One button. No sign-up.';

export async function linkPage(req: Request, env: Env, now = Date.now()): Promise<Response | null> {
  const url = new URL(req.url);
  const g = /^\/g\/([^/]+)\/?$/.exec(url.pathname);
  const c = /^\/c\/([^/]+)\/?$/.exec(url.pathname);
  if ((!g && !c) || (req.method !== 'GET' && req.method !== 'HEAD') || !env.ASSETS) return null;
  let title: string | null = null;
  let desc = TAGLINE;
  try {
    if (g && CODE_RE.test(g[1])) {
      const name = await groupName(env.DB, g[1]);
      if (name) {
        title = `${name}: today's Echo Pup board`;
        desc = `Join ${name} on Echo Pup. ${TAGLINE}`;
      }
    } else if (c) {
      const ch = await readChallenge(c[1], env.TICKET_SECRET);
      if (ch) {
        title = `${ch.name} flew ${ch.score.toLocaleString('en-US')}. Beat that.`;
        if (ch.day !== utcDay(now)) desc = `That cave has closed, but today's is open. One button. No sign-up.`;
      }
    }
  } catch {
    /* database down: still serve the game */
  }
  const page = await env.ASSETS.fetch(new Request(new URL('/', url), { headers: { accept: 'text/html' } }));
  if (!title) return page;
  const set = (v: string) => ({ element: (el: Element) => void el.setAttribute('content', v) });
  const out = new HTMLRewriter()
    .on('title', { element: (el) => void el.setInnerContent(title!) })
    .on('meta[property="og:title"]', set(title))
    .on('meta[name="twitter:title"]', set(title))
    .on('meta[property="og:description"]', set(desc))
    .on('meta[name="twitter:description"]', set(desc))
    .on('meta[name="description"]', set(desc))
    .on('meta[property="og:url"]', set(url.origin + url.pathname))
    .transform(page);
  const res = new Response(out.body, out);
  res.headers.delete('etag'); // the body differs from the asset's
  res.headers.set('cache-control', 'no-cache'); // a new deploy must not leave link pages on an old build

  return res;
}
