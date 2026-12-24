# The holiday layer (winter 2026)

Drawing only: nothing in flight, score, replay or server changes. `src/season.ts` holds the dates, colours, hat, snow,
trees and lamp count. On from 23 December 2026 to 6 January 2027 (UTC days, like the caves), then off by itself, also in
the itch.io copy.

- **Lamps:** each Daily cave day flown = 1 lamp, each gate passed that day (200 m, 350 m, the way out) = 1 more; counted from `days.ts` (keeps 16 days,
  so a season may not be longer). 12 lamps finish the tree and light its star.
- **Where:** hill behind the card after a win (`finishview.ts`), strip on the crash card (`deathpanel.ts`, `.xtree` in
  `index.html`), Share poster (`sharecard.ts`), hat on the title bat and after a win (`render.ts`), never in flight.
- **A friend's tree:** the challenge link carries `?tree=N` (`groups.ts`), capped at 56; no server data.
- **Next season:** new `FROM`/`UNTIL`, palette, `hat()`, `drawTree()`, `drawSnow()`. **Remove:** delete `season.ts` and
  what the compiler then complains about, plus `.xtree`.
- **Check:** `node dev/tools/winter-shots.cjs <folder> [WxH] [date]` (build served on 8790; `DPR=3` for new iPhones).

Reviewed by four agents (game design, player, art, marketing), final pictures 9.1 / 9.0 / 9.0 / 8.6.
