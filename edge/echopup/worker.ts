// Forward the request unchanged (URL, headers, client IP) to the game Worker.
export default {
  fetch(req: Request, env: { GAME: { fetch(r: Request): Promise<Response> } }): Promise<Response> {
    return env.GAME.fetch(req);
  },
};
