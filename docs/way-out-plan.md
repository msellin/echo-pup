# The way out: a Daily cave you can finish (version 3, 2026-12-22, a proposal: nothing here is built)
**Replaced by docs/two-goals-plan.md (same day); kept for the scores and reasons.**
Version 2 was scored by five reviewers: **step 1 7.7** (casual 7.6, skilled 7.6, retention 8.1, mobile 7.8, engineer 7.6; all five would build it with fixes), **step 2 6.4** (7.1, 5.4, 6.9, 6.2, 6.3; four of five not as written).
This version has their main fixes in. It has not been scored again.

## The problem
Every run ends in a crash, so nobody ever wins. The Daily cave is the same for everyone, new each day, with unlimited tries, so it is the one place a player can practise and finish.

## Step 1: stars and a way out, in the Daily only
- **Three stars:** 250 m (23 s), 500 m (42 s) and the way out at 700 m (57 s). On launch evening 72%, 36% and 22% of players got that far at their best (22 players, both modes).
- **The first star is a win of its own:** the result opens with "Today's cave done!". Stars two and three are doing it better.
- **On the Daily button:** three stars with "0/3" beside them, always the day's best. In the cave each star hangs as a clearly passable star, dim once earned.
- **The way out:** the dark cave lights up and the bat flies into daylight: "You made it out!". A big "Done", and a smaller "Fly on" well apart from it; taps are ignored for the first second and until the finger lifts. The score is safe
  when flying on, and a later crash still ends on "You made it out!". The stop comes once a day; after that only light and sound.
- **Every crash before it:** "38 m to your second star" ("Only" under 50 m) and a big "Try again". This must be on the first screen after the crash: today the name form comes first from 100 points.
- **Always last:** "New cave in 9 h."
- **"4 of 23 got out today"** only from 10 players up, each player once, counted from the play stats without robots; the leaderboard keeps one score per player, so it cannot give this number.
- **Fair days:** the same simulated players reach 250 m 97% of the time in the easiest cave and 10% in the hardest (docs/sim-daily-difficulty.md). So the Daily picks from caves checked with simulated players and kept in a middle band. Store a year at once; today's
  method stays as the fallback; check again whenever cave code changes. This helps the week race too.
- **Left out of the first release:** the crown for quiet flying (one every few days at today's numbers, and the limit would differ per cave).

## Step 2: the way home, only if step 1 is used
- **One picture, seven steps:** the bat flies home over seven days, counted from the player's first day. A day's first star lights one step; the fourth lights the home with a short scene. Nothing resets, and finished weeks collect on My stats.
- Shown on the start screen by the Daily button, not after every crash. A week with four ways out gets a golden home, so skill counts too.
- No month calendar and no 5/10/20-day badges at first. The month of 30 steps is the next size up once people finish weeks; past days would then need to be playable.
- Before this: "Add to home screen to keep your stars" and a code to move progress, because browsers can clear saved data.
- **Go-ahead:** 10 people have earned stars on three or more different days. (Before-and-after comparison is useless: the game launched today and about 20 play a day.)

## Technical notes
- The game speeds up from 9.5 to 13.5 m a second over the first 350 m; distance still follows from ticks, so stars need no new physics.
- The server now rejects a run that does not end in a crash; it must accept one ending past 700 m, with tests for "Done", "Fly on" and a false finish at 699 m. Keep the passage at the way out wide and free of rocks for a few seconds, in the Daily only.
- Offline the game uses another cave: hide the stars and say "Practice cave".
- Stars stay on the device and give no leaderboard points. Size: step 1 medium, cave check small, step 2 small to medium.
- Build after the start screen and leaderboard step are merged: they change the same screens.
