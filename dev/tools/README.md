# Browser check scripts (used 2026-12-22)
Headless Chromium via a local playwright-core (its path is on line 1 of each file; change it if it moved). Run from a
folder with a `shots/` subfolder.
- `screens.cjs`: screenshots of title, run, death, pause and leaderboard at 4 sizes from `PORT=5199 npm run dev`
  (moves the bat by script: for looks only, such runs are never valid scores).
- `play-names.cjs`: an honest tapping autopilot (score 100+) and the names flow, against `npx wrangler dev --port 8791 --local`.
- `live-check.cjs`: plays the live site as a phone in the Facebook app and as a desktop, with score and stats posts blocked.
- `flow-shots.cjs`: every start, submit and result state at 4 sizes with a fake leaderboard, plus overflow, blocked-tap and keyboard checks.
  `PORT=5199 npm run dev`, then `node dev/tools/flow-shots.cjs <dir>/shots [et]`; `flow-sheets.py <dir>` makes contact sheets.
- `flow-real.cjs`: an honest autopilot plays to 100+ and submits to a real local server (`npx wrangler dev --port 8787`).
- `screens.cjs` and `play-names.cjs` use the selectors from before the new screens; flow-real reuses the autopilot of play-names.
- `board-size.cjs`: the leaderboard keeps one size on every tab (5199 dev server). `flow-bot.cjs`, `flow-hand.cjs`: a bot is labelled, real input never (8787).
