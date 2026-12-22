// Cloudflare Worker entry: static game files come from dist/ (assets), /api/* goes to the handler.
import { Db, handle } from './api';

interface Env {
  DB: Db;
}
export default {
  fetch(req: Request, env: Env): Promise<Response> {
    return handle(req, env.DB);
  },
};
