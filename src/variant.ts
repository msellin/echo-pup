// Playtest variants, fixed per browser so a player always sees the same one (owner 2026-12-22: "test 2-3 in playtest").
// Both are logged with every run (src/game.ts) and compared by `npm run results`.
//   ?tag=0|1|2 forces a tagline, ?arrow shows the old arrow instead of the bat.
export const TAGLINES = ['Ping to see. The dark comes back.', 'Tap to fly. Ping to see.', 'The less you tap, the more you score.'];

// The server's replay imports this too (no `location` there): read it through globalThis.
const loc = (globalThis as { location?: { search: string } }).location;
const params = new URLSearchParams(loc ? loc.search : '');
function pickTagline(): number {
  const forced = Number(params.get('tag'));
  if (params.has('tag') && Number.isInteger(forced) && forced >= 0 && forced < TAGLINES.length) return forced;
  try {
    if (!loc) return 0; // server replay: the tagline is not used
    const saved = Number(localStorage.getItem('ping.tagline'));
    if (localStorage.getItem('ping.tagline') !== null && saved >= 0 && saved < TAGLINES.length) return saved;
    const pick = Math.floor(Math.random() * TAGLINES.length);
    localStorage.setItem('ping.tagline', String(pick));
    return pick;
  } catch {
    return Math.floor(Math.random() * TAGLINES.length);
  }
}
export const TAGLINE = pickTagline();
export const ARROW = params.has('arrow');

/** Touch phone/tablet held upright: suggest landscape (shows more cave ahead). Shown for the first 5 visits only.
 *  Uses the pointer media query, not touch events (CrazyGames asks games not to sniff ontouchstart/maxTouchPoints). */
export const ROTATE_HINT = (() => {
  const mm = (globalThis as { matchMedia?: (q: string) => { matches: boolean } }).matchMedia;
  if (!loc || !mm) return false;
  try {
    if (!mm.call(globalThis, '(pointer: coarse)').matches) return false;
    const n = Number(localStorage.getItem('ping.rotateHint') ?? 0);
    localStorage.setItem('ping.rotateHint', String(n + 1));
    return n < 5;
  } catch {
    return false;
  }
})();
