// Cloudflare Worker entry: static game files come from dist/ (assets), /api/* goes to the handler.
import { Env, handle } from './api';

export default {
  fetch(req: Request, env: Env): Promise<Response> {
    return handle(req, env);
  },
};
