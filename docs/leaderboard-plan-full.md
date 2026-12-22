# Leaderboard and stats, the full version 3 (parked; the plan to build is docs/leaderboard-plan.md)
Reviews so far: version 1 averaged 6.6, version 2 7.5 (five reviewers each).

## The game and its players
Echo Pup: one button, a bat in a dark cave; a tap lifts it and lights the cave, fewer taps = higher multiplier. Free web game, no accounts: a player
types a name after a run; each name on a device is its own player id. Launched to friends and a gym on 2026-12-22: about 20 players a day, scores
200 to 6,000, mostly phones, EN and ET. 8 of 14 new players played once and left without submitting. Runs last 10 s to 5 min.
**Daily cave:** one cave for everyone, new at 00:00 UTC, unlimited tries, best run counts. **Endless:** a new cave every run.

## Goals (owner)
Everyone can find their name; playing every day is rewarded and a full week gets you high; Today, This week and All time for both modes; a clean
leaderboard window; no streaks that reset, no accounts, no nagging. Everything must make more people play.

## 1. Lists
| | Today | This week (Mon-Sun UTC) | Third tab |
|---|---|---|---|
| Daily cave | best score today | week points | **Best week**: most points in one week, with its date |
| Endless | best run today | best run this week | **All time**: best run ever |

A run has a *score*, a week has *points*; the heading above the values says which ("Score" / "Points"). Six lists, but the player lands on the right one
and never has to visit the others. An empty list says "Be first today" with a play button.

## 2. Week points
- **10 points** for each day with a submitted Daily run, any score: 7 days without a top place = 70.
- **Top 10 bonus** 20, 15, 12, 10, 8, 6, 4, 3, 2, 1, but never more than 2 per player beaten: alone 0; best of 3 = 4; best of 11 or more = 20.
- On screen: "10 points a day + up to 20 for a top 10 place"; a "?" opens the table.
- On busy days: 2 wins 60, 3 wins 90, 7 x 4th 140, 5 wins 150, 7 x 2nd 175, 7 wins 210. All seven days count (owner's wish); a late starter sees "Best possible this week: 90".
- One name per device first (its best run), then players and places are counted, so a second name takes nobody's place. It is still listed, without a
  place or points. A private window gets around this; accepted. Never by connection: a gym shares one. Two devices are two players; the "?" says so.
- Ties: equal daily scores, earlier submit first. Equal weeks (and best weeks): more wins, then a shared place.
- Robots: at the end of score lists, no place, no points, not counted as beaten.

## 3. What the player sees
- **Submit screen (first thing to build):** if the run is in the better half: "This would be 7th today". Otherwise, Daily: "Add your name: 10 points for
  today"; Endless: "Save your score". Under it the name field and one big Submit; "Play again" stays next to it.
- **After submit:** big "7th today", small "+14 points so far" (it can change until midnight). New best: "New best, +60".
- **Start screen, Daily button:** "Best today 2,140", no name; before the first score "Be first today". It replaces the description, no extra line.
  After you have played today: "New cave in 5 h".
- **First line in the leaderboard, one at a time, gone after one view:** Monday "Last week: 1 Eveli, 2 Siim, 3 Kai. You: 6th"; other days "Yesterday: 5th,
  18 points", or for places outside the top 10 "34 points this week. Today's cave is new".
- **Opens on:** after a run that mode's Today; from the start screen Daily / This week.
- **Your row:** highlighted, centred for places 4-50 (a "Top" button goes up), with the gap inside it: "120 behind Eveli", or, if nobody is within 25%,
  "Your best: 300. Beat it!". Only when it is scrolled away is it pinned at the bottom. Below place 50: the top, "...", one neighbour, you, one neighbour.
- **Week rows:** place, name, "5/7" on the same line, points.

## 4. A clean window, and a stats page
- The leaderboard holds only: title, mode pill (Daily | Endless), underlined tabs, the line above, the list. "Your records", the group button and "Anonymous play stats..." leave.
- **Stats page:** a small bar-chart icon beside the trophy on the start screen, same window style. *You (this device):* best score, deepest, longest silence,
  best multiplier, runs, days played this week. *Everyone:* games in the last 24 hours and in total, robots left out; hidden until there are 100 in 24 hours.
  At the bottom: "Group board" (for those who have or want one) and the anonymous stats line with what is collected.
- No live counter on the start screen: reviewers gave it 4.6, and Poki and CrazyGames show none on their front pages.
- Small screens: under 620 px high the top three are ordinary rows with coloured numbers; sideways the title goes and pill + tabs share a line.
  At least 5 rows at 320x568, 3 at 320x460 (browser bars) and 568x320. dev/tools/board-size.cjs checks this in EN and ET.

## 5. Building it (Cloudflare Worker + D1)
- **Which day:** a Daily run belongs to `ticket.day`, accepted until 00:15 UTC after it; the client drops an unused Daily ticket at 00:00. An Endless run belongs to
  the day and week it *ended*: the client sends seconds since the end, the server limits that to between ticket issue + run length and now.
- **Keys:** new `day:YYYY-MM-DD` rows for Endless today beside `daily:`, `week:`, `all`. `taps` stays on the `all` and `daily:` rows, '' on `day:` and `week:`; the bot job runs on
  rows with taps and labels the player's rows with the same score on every board. `scores.dev` = random device id from the submit body; null (old rows, old pages) counts as its own device.
- **Closed days:** `daily_points(day, player, name, score, place, points)` and `days_closed(day)`. The existing 5-minute job closes every unclosed day older than 00:20: DELETE that day, INSERT all, mark
  closed, in one batch; an empty day is only marked. Labelling a robot removes the mark, so the job redoes that day. Every unclosed day is computed live, so nothing dips at midnight. Past days from 2026-12-22 fill the same way.
- **Names:** lists read the player's newest name from `scores`; a rename updates both tables in one batch.
- **API:** old values (`all`, `week:..`, `daily:..`) keep working for open pages. New: `points:week`, `points:lastweek`, `points:best`, `day:..`; `me` = {place, value, days, wins, yesterday}, `near`, and
  `score=N` returns the place it would get. `/api/stats` serves one row written by the job from submitted and logged runs, cached 60 s; nothing shown if it fails.
- **Index** `scores(board, bot, score DESC, at)`, `runlog(at)`. One points function in server/points.ts, also for groups from the first Monday after release.
- **Tests:** 23:58 run sent 00:04 and 00:16, name screen left open over midnight, ties, 1/2/3/11/20 players, two names on one device, late robot label, empty day, rename, old page.
- **Order:** submit screen and Daily button; clean window and stats page; then the points lists.

## 6. Success, two weeks after release
First-run submits from 43% to 60%; at least 25% of new players back on a later day. With so few players this is a hint, not proof.
