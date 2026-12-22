# Browser check scripts (used 2026-12-22)
Headless Chromium via a local playwright-core (its path is on line 1 of each file; change it if it moved). Run from a
folder with a `shots/` subfolder.
- `screens.cjs`: screenshots of title, run, death, pause and leaderboard at 4 sizes from `PORT=5199 npm run dev`
  (moves the bat by script: for looks only, such runs are never valid scores).
- `play-names.cjs`: an honest tapping autopilot (score 100+) and the names flow, against `npx wrangler dev --port 8791 --local`.
- `live-check.cjs`: plays the live site as a phone in the Facebook app and as a desktop, with score and stats posts blocked.
