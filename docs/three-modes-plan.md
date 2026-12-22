# Three ways to play: Daily cave, Way home, Endless (2026-12-23, a proposal: nothing here is built)
Replaces docs/two-goals-plan.md. **The game:** one button, a bat in a dark cave; a tap lifts it and lights the cave for a moment; fewer taps = higher multiplier. Free web game, phones first, English and Estonian, progress on the device, launched
2026-12-22, about 20 players a day, one owner. **The problem:** every run ends in a crash, so nobody ever wins, and there is little reason to come back.
**In one line each:** Daily = get out of today's cave. Way home = ten caves, one after another, to an ending. Endless = how far can you get. Each answers a different wish; only one has a date.

## 1. Daily cave (built first, released alone)
- **Ends as a win at 500 m** (42 s): the cave lights up, the bat flies into daylight, "You made it out!". Daylight starts to show from about 420 m. No choice and no crash afterwards. A fixed bonus of 2,500 points, so getting out always beats a crash.
- **Three stars** at 200 m, 350 m and the way out, flown through in the cave with a chime. On launch evening about 80%, 63% and 36% of 22 players got that far, without practising one cave. **A small mark** shows where today's best try ended, until the player gets out.
- **After getting out:** the score to beat for a "quiet flight", one per cave, from the best simulated flights, so it is always possible.
- **Crash screen:** stars, one line ("38 m to your second star"), a big "Try again", a small "Save score". **Win screen:** "You made it out!", score and best, a big "Fly it quieter", a small "Save score". Sending the result ("Echo Pup 5 Jan: out, 3 stars, 4,440 points"),
  the last seven days' stars and the rest sit below. Both drawn at 320x568 and 568x320 in both languages before building.
- **Daily button:** "Get out of today's cave", then the stars, then "Out. New cave in 9 h".
- **Fair caves:** from a pool checked with simulated players: a player whose best is about 450 m gets out within about 10 tries, nearly everyone reaches 200 m. Gentler in the first days, never the same cave twice, a warning when under 30 are left, all checked again after any cave
  or physics change. Starts on a Monday; the week race stays points per day.

## 2. Way home (built second, only when the Daily finish is live and works)
- **Ten short caves,** the same for everyone, 200 m (20 s) growing to 500 m (42 s), each ending in daylight like the Daily. Taken from the same checked pool, never used as Dailies: no new physics, shapes or generator.
- **Three parts, each with its own colour and one thing to learn:** caves 1-3 keep your height; 4-6 rocks; 7-10 stay quiet for long. The last cave of a part is its test. Caves are chosen and ordered by simulated finish rate: the 450 m player gets out of caves 1-8 within about 3 tries, 9-10 within about 10.
- **Three homes,** after caves 3, 6 and 10. Each has a short scene and leaves something seen in every later run of every mode: a lit roost at the start, a companion bat, a golden sky. Cave 10: "You are home."
- **Never stuck:** after three crashes a quiet "Skip this cave". The next opens, the skipped one stays dark, and the ending needs all ten finished, so it is always earned.
- **For mastery:** once a cave is finished its quiet-flight score appears, with your best kept. All three homes and ten quiet flights is hard: for caves 7-10 it is near the best simulated flight, and never lowered later.
- **On screen:** the button starts the next cave at once: "Way home: cave 4 of 10" ("Kojutee: 4/10"). It appears as a smaller third button only after the first finished or fifth Daily try. Same crash and win screens; the win's big button is "Next cave". The caves are one scrolling line,
  opened from the result. One goal shown at a time. No leaderboard, no dates, no points.
- **Progress survives:** a code or link that moves it to another phone or the home-screen app ships together with this mode (on iPhone the home-screen app starts empty).

## 3. Endless
As now: pure score and distance, a new cave every run. No metre-counting. When a flight reaches a named place with fewer taps than ever, one line on the result says so: "600 m in 52 taps, your best".

## Later, only if players finish the ten caves
- **Moths (collecting):** three in risky places, seen only when a tap lights the cave; first as a third mark in five new caves, then perhaps in the Daily as a "perfect cave": out, quiet and all moths in one flight. Never points: they would upset the leaderboards.
- Go on to ten more caves if at least a third of those who start reach cave 5.
**Not planned:** a collecting mode of its own, weekly levels, weekend twists, friend duels: all five reviewers' scores put them below having no third mode.

## Order and size
1. Start screen and small leaderboard step (being built). 2. Checked caves and the Daily finish: 6-9 days of work for one person. 3. Look at two weeks: do a third of those who play the Daily on two or more days get out once? 4. Way home: 5-7 days, first shown to 5-10 friends by link.
Shared parts: one "escaped" ending in game and replay, one pool, one pair of result screens. Tests for a finish, a crash one step before it and taps after it; stars and marks are stored per cave; an offline cave never counts. With 20 players a day the numbers are hints, not proof.
