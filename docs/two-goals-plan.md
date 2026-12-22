# Two goals: get out today, get home in the end (version 2, 2026-12-22, a proposal: nothing here is built)
**Replaced by docs/three-modes-plan.md (2026-12-23); kept for the scores and reasons.**
Version 1 was scored by five new reviewers: **package 7.9** (casual 8.6, skilled 7.4, retention 7.7, mobile 7.8, engineer 8.0), **Daily 8.2**, **Endless 7.2**. All five would build the Daily; two would not build the way home as it was written.
The section "Changes after review" overrides the text below it. Version 2 has not been scored; the reviewers guessed 8.7 to 9.3, but earlier guesses came out about one point too high.

## Changes after review
**Daily**
1. **Getting out always beats a crash:** a fixed bonus of 2,500 points for the way out (a perfect flight to 500 m is worth at most about 2,500). The headline is the score; taps come second, because when you tap counts too and 38 taps can score below 41.
2. **A goal after getting out:** one "quiet flight" score per cave, taken from the best simulated flights, shown only after the first finish.
3. **Fair band measured at the finish:** simulated players' share at 500 m within a written range, plus a minimum at 200 m. Gentler caves in the first days; never the same cave twice; a warning when under 30 are left; check all again after any change to caves or physics.
4. **Win screen as strict as the crash screen:** "You made it out!", score and best, a big "Fly it quieter", a small "Save score". The rest below. Draw both at 320x568 and 568x320, in both languages, before building.
5. **One text per state on the Daily button:** not played "Get out of today's cave"; tried: the stars; out: "Out. New cave in 9 h". Points and place stay in the leaderboard (changes docs/start-screen-plan.md).
6. **Daylight starts to show from about 420 m,** so a near miss looks like one.
7. **Something to send:** "Echo Pup 22 Dec: out, 3 stars, 1,940 points", one tap, only after getting out. And the last seven days' stars in a small row, without a streak.
8. **Start on a Monday,** so one week race never mixes old and new days. The race stays points per day (docs/leaderboard-plan.md).
9. **Technical:** one shared "escaped" ending in game and replay, tied to the run's day, with tests for a finish, a crash one step before it and taps after it. Stars and the mark are stored per cave, not per date, so an offline cave never counts.

**Way home**
1. **Daily metres count too,** with one short line on the Daily result. Everyone starts at zero.
2. **Every home changes something you see in each later run** (a lit roost at the start, then a companion bat, and so on). The four scenes are drawn before building.
3. **A small bat on a line with the four homes,** not a plain bar. Reaching one in flight lights it with a chime, the run goes on, and the result opens with "You reached the first home!" even after a crash.
4. **Fewest taps to the named places waits** for a later version: too many distances at once. Until then this part gives strong players little; their goal is the Daily.
5. **No promise that the home-screen app keeps progress:** on iPhone it starts empty. Build a code or link that moves progress first.
Echo Pup: one button, a bat in a dark cave; a tap lifts it and lights the cave for a moment; fewer taps = higher multiplier. Free web game, phones first, English and Estonian, progress kept on the device, about 20 players a day since the
launch on 2026-12-22, one owner. Two modes, two buttons on the start screen (being built now): **Daily cave** (same for everyone, new each day, unlimited tries, week race in the leaderboard) and **Endless** (new cave every run).
**Problem:** every run ends in a crash, so nobody ever wins or completes anything, and there is little reason to come back tomorrow.

## 1. Daily cave: get out today
- **It ends.** At 500 m (42 seconds) the cave lights up, the bat flies into daylight and the run ends as a win: "You made it out!". No choice, no crash afterwards. On launch evening 36% of 22 players got that far at their best, most in few tries and
  never twice in the same cave; here the same cave can be practised all day. Endless keeps the long flights.
- **Three stars** at 200 m, 350 m and the way out (launch evening: about 80%, 63% and 36%). Each hangs in the cave as a star the bat flies through, with a chime and a glow while still flying, so the win comes before the crash.
- **Your mark:** a small mark hangs where your best try today ended, so the sixth try visibly beats the fifth.
- **After getting out:** "Out in 41 taps. Your best today: 38." With the distance equal for all, the leaderboard score depends mostly on how quietly you flew, so there is a reason to fly the same cave again.
- **Crash screen, nothing more than:** the stars, one line ("38 m to your second star"), a big "Try again", a small "Save score". Name form, place and the rest come after "Save score" or below.
- **Daily button:** today's stars; after getting out it shows daylight and "New cave in 9 h". One lasting line on the result: "Caves finished: 3".
- **Fair days first:** today the same simulated players reach 250 m 10% of the time in the hardest cave and 97% in the easiest. Before the finish goes live the Daily uses about 60 caves checked with simulated players and kept in a middle band,
  known only to the server, topped up by a script; today's method is the fallback.

## 2. Endless: the way home
- **Played exactly as now,** but every metre flown, crash or not, moves the bat along one line towards home. No run is wasted.
- **Four homes** after 1, 2, 3 and 5 km more (the first takes about 3-5 runs, all four roughly 35-50). Each ends with the bat reaching a lit roost and a short scene; the last is a real ending: "You are home." After that Endless is for score and records.
- **Where:** the second line of the Endless button, "620 m of 1,000 m", and one thin bar on the Endless result. No new screen, mode or button. It never resets and has no dates.
- **For strong players, on My stats only:** the four named places (250, 600, 1,200, 2,500 m) with your fewest taps to each; reaching World's End in one flight gets its own short scene, once.
- **After getting out of the Daily,** one quiet link: "Fly on towards home".

## Together
Daily is skill, today, the same for all. Endless is patience, your own, for good. One has a win each day, the other an ending after a week or two. Neither gives anything for showing up, and nothing is lost by missing a day.

## Building it
1. Checked caves (small) and the Daily finish (medium). The server and the game share one "out" ending at a fixed distance, decided by the replay; cave rules and physics stay unchanged. Starts at midnight on a new day.
2. A week later the way home (small): one saved total, a bar, scenes, texts. Apart, so each effect can be seen.
Stars and home progress are on the device and give no leaderboard points. After the first home: "Add to home screen to keep your progress".

## Left out on purpose
Seven-day or 30-day path (the way home replaces it; it can come back if people return often), weekly levels, 30-level campaign, badges, missions, accounts, streaks, restarting from a star, a second button, "4 of 23 got out" (too few players).

## Signs it works after two weeks
At least a third of regular Daily players have got out once; tries per Daily player go up; at least 10 people play on three or more days. If fewer than a quarter get out, move the way out nearer.
