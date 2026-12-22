// Cloudflare Worker entry: static game files come from dist/ (assets), /api/* goes to the handler,
// /g/* and /c/* (group and challenge links) get the game page with per-link Open Graph tags.
import { Env, handle } from './api';
import { linkPage } from './pages';

export default {
  async fetch(req: Request, env: Env): Promise<Response> {
    return (await linkPage(req, env)) ?? handle(req, env);
  },
};
