// /g/<code> (group invite) and /c/<id> (challenge): the normal game page with per-link Open Graph tags, because
// Facebook, WhatsApp and Messenger read the preview from the HTML the server sends (they run no JavaScript).
// og:image stays the site's og.png. An unknown code or id gets the default page; the game then says what happened.
import { Env, utcDay } from './api';
import { CODE_RE, groupName, readChallenge } from './groups';
import { readWayLink } from './way';

const TAGLINE = 'Same cave for everyone today. One button. No sign-up.';
// Links shared from an Estonian game carry ?lang=et (src/i18n.ts withLang): their preview is in Estonian too.
const TAGLINE_ET = 'Täna on kõigil sama koobas. Üks nupp, kontot pole vaja.';
const HOME_ET = 'Ühe nupuga koopalend. Iga puudutus on nahkhiire hüüd, mis valgustab hetkeks koobast, siis on jälle pime. Mida vähem puudutad, seda rohkem punkte.';

export async function linkPage(req: Request, env: Env, now = Date.now()): Promise<Response | null> {
  const url = new URL(req.url);
  const g = /^\/g\/([^/]+)\/?$/.exec(url.pathname);
  const c = /^\/c\/([^/]+)\/?$/.exec(url.pathname);
  const et = url.searchParams.get('lang') === 'et';
  const home = et && url.pathname === '/';
  if ((!g && !c && !home) || (req.method !== 'GET' && req.method !== 'HEAD') || !env.ASSETS) return null;
  let title: string | null = home ? 'Echo Pup' : null;
  let desc = home ? HOME_ET : et ? TAGLINE_ET : TAGLINE;
  try {
    if (g && CODE_RE.test(g[1])) {
      const name = await groupName(env.DB, g[1]);
      if (name) {
        title = et ? `${name}: tänane Echo Pupi tabel` : `${name}: today's Echo Pup board`;
        desc = et ? `Tule Echo Pupis gruppi ${name}. ${TAGLINE_ET}` : `Join ${name} on Echo Pup. ${TAGLINE}`;
      }
    } else if (c) {
      const w = await readWayLink(c[1], env.TICKET_SECRET);
      if (w) {
        title = et ? `${w.name} sai koopast ${w.cave} välja ja ${w.score} punkti. Kas sina saad?` : `${w.name} got out of cave ${w.cave} with ${w.score} points. Can you?`;
        desc = et ? 'Üks nupp ja pime koobas. Link avab sama koopa.' : 'One button and a dark cave. The link opens the same cave.';
      }
      const ch = w ? null : await readChallenge(c[1], env.TICKET_SECRET);
      if (ch) {
        title = et ? `${ch.name} sai ${ch.score.toLocaleString('en-US')} punkti. Löö see üle!` : `${ch.name} flew ${ch.score.toLocaleString('en-US')}. Beat that.`;
        if (ch.day !== utcDay(now)) desc = et ? 'See koobas on suletud, aga tänane on avatud. Üks nupp, kontot pole vaja.' : `That cave has closed, but today's is open. One button. No sign-up.`;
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
    .on('meta[property="og:url"]', set(url.origin + url.pathname + (et ? '?lang=et' : '')))
    .on('meta[property="og:locale"]', set(et ? 'et_EE' : 'en_GB'))
    .transform(page);
  const res = new Response(out.body, out);
  res.headers.delete('etag'); // the body differs from the asset's
  res.headers.set('cache-control', 'no-cache'); // a new deploy must not leave link pages on an old build

  return res;
}
