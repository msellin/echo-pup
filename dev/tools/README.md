# Browser check scripts (used 2026-12-22)
Headless Chromium via a local playwright-core (its path is on line 1 of each file; change it if it moved). Run from a
folder with a `shots/` subfolder.
- `screens.cjs`: screenshots of title, run, death, pause and leaderboard at 4 sizes from `PORT=5199 npm run dev`
  (moves the bat by script: for looks only, such runs are never valid scores).
- `play-names.cjs`: an honest tapping autopilot (score 100+) and the names flow, against `npx wrangler dev --port 8791 --local`.
- `live-check.cjs`: plays the live site as a phone in the Facebook app and as a desktop, with score and stats posts blocked.
- `flow-shots.cjs`: every start, submit, result, leaderboard and My stats screen at 5 sizes with a fake leaderboard, plus overflow, tap-size,
  row-count and keyboard checks. `npm run server`, then `node dev/tools/flow-shots.cjs <folder> [en|et] [WxH]`.
- `flow-real.cjs`: an honest autopilot plays to 100+ and submits to a real local server (`npx wrangler dev --port 8787`).
- `screens.cjs` and `play-names.cjs` use the selectors from before the new screens; flow-real reuses the autopilot of play-names.
- `board-size.cjs`: the leaderboard keeps one size on every tab (5199 dev server). `flow-bot.cjs`, `flow-hand.cjs`: a bot is labelled, real input never (8787).
- `play-many.cjs`: our own bots play many whole games (500 by default) with real touch, mouse and key input against a real local server and check every
  step; one page cheats and must be labelled. Usage is at the top of the file. Run it on a copy of `dist/` (`--assets`), or a rebuild changes the page under it.
- `finish-shots.cjs`: the Daily cave with a way out: 20 pictures at 5 sizes with a fake server, plus layout checks. Needs a build with the switch on:
  `PING_ESCAPE_FROM=2026-01-01 npm run build`, copy `dist/` to a folder, `npm run build` again, then serve that folder on port 8790.
  `play-many.cjs` with `out` as the last argument plays that build (server: `npx wrangler dev ... --define "__ESCAPE_FROM__:'2026-01-01'"`).
- `wayhome-shots.cjs`: Way home: start screen, list of caves, crash, win and ending cards, a 120 m and a 1,200 m cave, at 4 sizes in en and et, plus layout checks
  and a contact sheet per size. `npm run build`, serve `dist/` on port 8790, then `node dev/tools/wayhome-shots.cjs <folder> [en|et] [WxH]`.
- `nav-check.cjs <folder> [en|et] [WxH] [port]`: clicks every way between the modes, the leaderboard, the cave list and the start screen (phones, tablets, desktop).
- `update-check.cjs [port]`: a game kept open for days loads the new version when it comes back (src/update.ts, dist/version.txt).
- `health.sh [days]`: the live game, read-only: visits, games and smoothness by device, errors on players' devices.
- `flow-shots`, `flow-hand` and `flow-bot` play the Daily with the old rule (the submit screen opens by itself): build with `PING_ESCAPE_FROM=2099-01-05`,
  serve that folder on 8787, then `npm run build` again. The Daily with a way out is covered by `finish-shots`.
- After `test:api`, wait a minute before the flow checks: it uses up the ticket limit, and runs without a ticket cannot be submitted.
- `flock-shots.cjs <folder> [en|et] [WxH] [port 8790]`: the others in Way home (list, cards, challenge link), API faked. Server side: `npm run test:way`.
