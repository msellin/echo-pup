# Start, submit and result screens (2026-12-22)
**State: approved by the owner ("Deploy now", scores 8.6-9.0) and deployed 2026-12-22.**

## Why
- Owner: "too much info on that screen, even I got lost"; every try should ask for a name; the player must know whether the score was
  submitted; the biggest button submits score + name; the choice of Endless or Daily is not clear.
- Bug found: the old name was filled in and Play again posted the run under it without asking.
- Stats: of 16 players (not the owner, not "Test"), all started in Endless and 1 ever played Daily (64 runs to 2).

## Update 2026-12-23 (three review rounds, every screen 9.0 or more from all five)
- **Submit:** score, one line (the place it would get, or "Add your name for 10 points"), the name with an x in the field, "Submit score", "Don't submit",
  one privacy line. While typing: only the score, the field and Submit. "Not you?", "as Mari" and "reached x4" are gone.
- **Result:** the place is always the big line, with one small line (week race points, who is next, or today's best). No goal line on a new best; under 100
  points only the next goal. "Keep it on your phone" left this screen: it is on the start screen after five runs, and in My stats.
- **Help:** three pictures with one line each, "Fewer taps, more points.", then the two caves.
The steps below are the first version.

## The flow
1. **Start:** "Choose your cave": Endless ("New every run, weekly ranking") or Daily cave ("Same cave for all, daily ranking", countdown). A card
   only selects; the filled button below names the chosen cave; a tap elsewhere starts. The same screen shows after a mode switch.
2. **Submit** (opens by itself from 100 points, `ASK_FROM`): score, "Name for today's board" (last name filled in, "Not you?" empties it),
   "Submit score / 157 as Mari", "Don't submit". A tap outside or Space does nothing; buttons ignore taps for the first 0.6 s.
3. **Result:** the score, then the state right under it: "157 submitted as Mari, 3rd place today" / Sending / Not sent yet / Not submitted
   (with a Submit button). Then Play again, Leaderboard, Share, the other cave. Under 100 points it opens directly.

Only the Submit button posts a run. A submitted run is stored on the device before it is sent.

## Owner decision (2026-12-22)
Runs under 100 points skip the submit screen and go straight to the result, with a small "Submit score" button. Approved: "Yes, skip it".
This is how it is built (`ASK_FROM` in src/leaderboard.ts).

## Reviews (0-10; the owner wants 9 or more from all four before it goes live)
| Round | UX flow | Visual design | Older player | Arcade designer |
|---|---|---|---|---|
| 1 | 8.2 | 7.9 | 7.6 | 7.8 |
| 2 | 8.5 | 8.5 | 8.5 | 7.9 |
| 3 | 8.6 | 8.3 | 8.4 | 8.7 |
| 4 | 8.7 | 8.6 | 8.7 | 8.1 |
| 5 | 8.9 | 8.8 | 8.3 | 8.7 |
| 6 | 9.1 | 8.6 | 8.8 | 8.4 |
| 7 | 8.8 | 8.7 | 8.5 | 8.5 |
| 8 | 8.9 | 8.7 | 9.0 | 8.6 |

After round 5 the owner said "Keep improving"; after round 8 "Deploy now". The average was level at 8.6-8.8 from round 5: fresh reviewers
ask for opposite things ("Don't submit" with or without an outline, "New cave in" or "Ends in", long names cut or wrapped).

Changed after round 1: the play button names the cave and is the only filled one; "Choose your cave" heading; countdown on the Daily card;
Leaderboard moved to the top right; rings and walls fade behind the text; "Tap anywhere" and the first-visit rotate hint removed; the cave
name above every score; "You flew too high" instead of "Too high"; "17 short of your best"; the status strip has one height, with the late
"Submit score" inside it; the error replaces the label so nothing jumps; larger card on desktop. Not done: simpler words such as "Skip"
(the owner asked for "submit").

Final sheets: `docs/death-flow/*.png`.
Rules: fresh reviewers each round, independent of each other, do NOT tell them the target (it would push the scores up). Ask for a score,
the three worst problems and what would raise it. Suggested four: UX flow, visual design, older or first-time player and accessibility,
mobile arcade designer. Fix, retake, score again. Report real scores to the owner, also if one stays under 9.

## Test
Real server: `npm run test:api` 0 failures; `node dev/tools/flow-real.cjs` plays to 100+ and submits (round 1 build: 124 points, listed as #4; final build: 125 points, "4th this week").
`PORT=5199 npm run dev` (restart it after editing index.html), then `node dev/tools/flow-shots.cjs <dir>/shots [et]` and
`python3 dev/tools/flow-sheets.py <dir>`. Last run: 8 of 8 (4 sizes, English and Estonian) without errors, typecheck clean.
Rerun `npm test` (it passed before the last display changes). Not checked: a real phone, the on-screen keyboard, a real server
(`npm run test:api`), the CrazyGames build.
