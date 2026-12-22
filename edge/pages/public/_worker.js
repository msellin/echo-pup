// Forward the request unchanged (URL, headers, client IP) to the game Worker.
export default { fetch: (req, env) => env.GAME.fetch(req) };
