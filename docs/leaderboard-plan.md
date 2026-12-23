# Leaderboard: the small next step (version 5, 2026-12-22, a proposal: nothing here is built)
Review averages: 6.6, 7.5, 7.8 and, for version 4, 7.8 (7.4-8.2; all five would build it with their fixes). Version 5 has those fixes and is not re-scored.
Owner: don't change too much; make people want to play again. So this is the smallest set that does that. Left out on purpose, see the end.

## The game and its players
Echo Pup: one button, a bat in a dark cave; a tap lifts it and lights the cave, fewer taps = higher score. Free web game, no accounts; a player types a name
after a run. Launched to friends and a gym on 2026-12-22: about 20 players a day, scores 200 to 6,000, mostly phones, English and Estonian.
8 of 14 new players played once and left without submitting. **Daily cave:** the same cave for everyone, new every day, unlimited tries, best run
counts. **Endless:** a new cave every run. Today's leaderboard: Today (Daily), This week (Endless), All time (Endless).

## Changed while reviewing the real screens (2026-12-23)
One title, "Leaderboard". The place is always big after submitting. No days in the lists; your own row says what the next place needs ("38 more for 6th").
The "?" is two lines and leaves the cap of 4 per player beaten to "less when few play". Last week's winner stands at the end of the list. No podium under 600 px.
My stats: best Daily, best Endless, farthest, days this week, group board, home screen, and "Privacy" to open. The plan below is as first approved.

## What changes: four things
**1. A reason to submit.** One line above the name field. Run in the better half (or fewer than 4 players so far): "This would be 7th today". Otherwise:
"Add your name: 10 points in this week's race" (Daily) or "Save your 300 and try to beat it" (Endless).
Endless always says "this week", never "today". Your own older row is left out of the preview; a run below it says "Your best today is 640". Order on screen: this line, name field, Submit, always
visible with the phone keyboard open (sideways: field and Submit side by side; the rest scrolls). "Don't submit" and the privacy line stay as they are.

**2. A reason to play again, after submitting.** Big: "7th today". Small: "120 more passes Eveli" (next player up; if that is more than 25% away, "Your best today:
300. Beat it!"; first place: "You lead today"). In the lower half "+10 points" (Daily) or "Your best: 300" (Endless) is big and the place small. Then a big "Play again",
and under it, Daily only: "New cave tomorrow: 10 more points". No provisional bonus here; the week tab shows it.

**3. A reason to come back: the week race in the Daily cave.** Monday to Sunday (UTC).
- 10 points for every day you submit a Daily run, whatever the score.
- Top 10 bonus: 20, 15, 12, 10, 8, 6, 4, 3, 2, 1, at most 4 per player you beat (so nothing when alone).
- Every day of play: 70. Six wins and a missed day beat seven second places from 6 players a day up (180 to 175). Two wins and nothing else: 60.
- A missed day costs only that day. Equal points: more daily wins, then more second places, then a shared place.
- On screen: "10 points a day + up to 20 for a top place", with the table behind a "?".
- Several names on one device each get their 10 points, but only the device's best run that day can take a bonus place or count as a player beaten; a row without a device id gets no bonus.
  Private windows get around this; accepted among friends, looked at by hand if a week looks odd. Points belong to the name on one device; the "?" says so.
- Robots: no place, no points, never counted.

**4. A clean leaderboard.** A switch Daily cave | Endless, two tabs each, one line, the list. Nothing else.
| | Tab 1 | Tab 2 |
|---|---|---|
| Daily cave | Today (score) | This week (points, "5/7 days" on the same line) |
| Endless | This week (score) | All time (score) |

- The heading says "Score" or "Points". The one line: Today "New cave in 5 h"; Daily week: "10 a day + top-place bonus ?". Last week's result is the first row of the list on Monday and Tuesday.
- Height under 520 px: switch and tabs share one row, and the top three are ordinary rows.
- After a run it opens on that run's list; from the start screen on the list of the last run (none yet: Daily / Today). Your row is highlighted and scrolled into view, pinned at the bottom
  when it isn't visible (as today). No run yet: pinned "You: play today for your first 10 points".
- "Your records", the group button and the "Anonymous play stats" line move to a small **My stats** page: best score, deepest, longest silence, best multiplier,
  days this week, then "Group board" and what the anonymous stats contain. It opens from a 44 px icon at the top left of the leaderboard, opposite the close button, so the start screen gets no new button.

**Daily button on the start screen:** keeps its description until the first submitted run. After that: "Play today: +10 points"; once played today:
"You're 5th today". No live counters.

## Building it
- No new tables: week points are computed from the `daily:` rows already stored (7 days x about 20), cached 15 s like the other lists. Past days of this week count from the
  start, a late robot label corrects itself, and a rename shows everywhere. A results table comes when a day passes 200 players.
- A Daily run belongs to its ticket's day; accepted until 00:15 UTC the next day.
- New: column `scores.dev` (random device id from the submit; empty = its own device), list `points:YYYY-Www`, `score=N` on the list call (returns the place it would get), `next` (name and
  gap of the player above). Old list names keep working for open pages.
- The list and the preview rank every name (score, then earlier submit); points re-rank after dropping a device's extra names. The score reply carries `next` and `points`. Group boards keep their own points for now, headed "Group points".
- Tests: midnight, ties, 1/2/3/6/11/20 players, two names on one device, robot labelled late. Screens at 320x568, 320x460 and 568x320 in both languages, at least
  5, 3 and 3 rows, buttons 44 px, plus a keyboard check on a real phone.
- Order: 4 and 3 together, then 1 and 2, all released at once, so no text promises points that can't be seen.

## Did it work? (two weeks later)
Main number: players who play again on a later day, written down before release, counted per device (the device id goes into the play stats too). Second: first runs submitted, 43% now, goal 60%. Few players: a hint, not proof.

## Left out for now
Endless "Today" and a Daily all-time list (more lists for 20 players a day; add at about 50), site-wide numbers, difficulty modes. Next after this: a private test of five weekly levels.
