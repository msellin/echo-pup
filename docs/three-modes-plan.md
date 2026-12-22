# Three ways to play: Daily cave, Way home, Endless (version 2, 2026-12-23, a proposal: nothing here is built)
Replaces docs/two-goals-plan.md. **The game:** one button, a bat in a dark cave; a tap lifts it and lights the cave for a moment; fewer taps = higher multiplier. Free web game, phones first, English and Estonian, progress on the device, launched
2026-12-22, about 20 players a day, one owner. **The problem:** every run ends in a crash, so nobody ever wins, and there is little reason to come back.
**In one line each:** Daily = get out of today's cave. Way home = ten caves, one after another, to an ending. Endless = how far can you get. Each answers a different wish; only one has a date.

## 1. Daily cave (built first, released alone)
- **Ends as a win at 500 m** (42 s): the cave lights up, the bat flies into daylight, "You made it out!". Daylight starts to show from about 420 m. No choice and no crash afterwards. A fixed bonus of 2,500 points, so getting out always beats a crash.
- **Three stars** at 200 m, 350 m and the way out, flown through in the cave with a chime. On launch evening about 80%, 63% and 36% of 22 players got that far, without practising one cave. **A small mark** shows where today's best try ended, until the player gets out.
- **After getting out:** the score to beat for a "quiet flight", one per cave, at about 85% of the best simulated flying score, so people can reach it; aim: a player who passes 1,400 m needs 10-20 tries. The win screen shows the gap: "120 points to a quiet flight". My stats keeps two totals: "Caves finished: 3. Quiet flights: 1".
- **Crash screen:** stars, one line ("38 m to your second star"), a big "Try again", a small "Save score". **Win screen:** "You made it out!", one line "Your best 4,440. Quiet flight 4,700", a small "Save score". The big button is "Way home: cave 4" while that journey is unfinished (small "Fly it quieter"), otherwise "Fly it quieter". Sending the result ("Echo Pup 5 Jan: out, 3 stars, 4,440 points", a link that opens that same day's cave)
  sits below. **The week row,** seven small caves on both screens: today's lit once a star is caught, brighter when out, marked when quiet; tomorrow's dark with "9 h". A missed day stays dark, nothing else happens. After the first win, once: "Add to home screen".
  Until the first win only distance and stars are shown; the first win screen explains quiet flight in one sentence: "Fewer taps, more points". All drawn at 320x568 and 568x320 in both languages before building.
- **Daily button:** "Get out of today's cave", then the stars, then "Out. New cave in 9 h".
- **Fair caves:** from a pool checked with simulated players: a player whose best is about 450 m gets out within about 10 tries, one at 300-350 m usually reaches the second star, nearly everyone the first. After two weeks the pool is sorted again by real tries. Gentler in the first days, never the same cave twice, a warning when under 30 are left, all checked again after any cave
  or physics change. Starts on a Monday; the week race stays points per day.

## 2. Way home (built second, only when the Daily finish is live and works)
- **Ten short caves,** the same for everyone, 250 m (23 s) growing to 500 m (42 s), each ending in daylight like the Daily. From the same generator (no new physics or shapes) but with their own, easier band, each checked at its own length and never used as a Daily. Their numbers ship with the game, so they work offline.
- **Three parts, each with its own colour and one thing to learn:** caves 1-3 first rocks; 4-6 more rocks, narrower; 7-10 stay quiet for long. The last cave of a part is its test. Caves are picked first by rock count, height change and taps needed, then by simulated finish rate, and the owner plays all ten by hand: the 450 m player gets out of caves 1-8 within about 3 tries, 9-10 within about 10.
- **Three homes,** after caves 3, 6 and 10. A home lights only when all caves of its part are finished. Each has a short scene, stands as a dark shape on the cave line until then, and leaves one simple thing seen in every mode (first a lit roost at the start; never hiding walls). Cave 10: "You are home. A new cave waits every day."
- **Never stuck:** a quiet "Skip this cave" after three crashes in caves 1-6 and five in 7-9; cave 10 has none. A skipped cave stays dark and the ending needs all ten, so it is always earned. After cave 9 the button leads back: "Way home: cave 6 is still dark".
- **For mastery:** once a cave is finished its quiet-flight score appears, with your best kept; the cave line shows "Quiet 3 of 10". After "You are home" each cave opens a second one, "master flight", near the best simulated flight and never lowered.
- **On screen:** the button starts the next cave at once: "Way home: cave 4 of 10" ("Kojutee: 4/10"). It appears as a smaller third button after the first way out or the fifth run in any mode. **Sooner for those who struggle:** after the third Daily crash without a way out, a small link "Try a shorter cave" starts cave 1. Crash and win screens look like the Daily's, but without "Save score" and the 2,500 bonus; a crash shows your best try's mark and "12 m further than before"; the win's big button is "Next cave". The caves are one scrolling line,
  opened from the result. One goal shown at a time. No leaderboard, no dates, no points.
- **Progress survives:** "Move my progress" on My stats makes a link that opens it on another phone or in the home-screen app ("I have a code" on an empty start screen); it ships together with this mode (on iPhone the home-screen app starts empty).

## 3. Endless
As now: pure score and distance, a new cave every run. No metre-counting. From the second time a named place is reached, one line says when it took fewer taps than ever: "600 m in 52 taps, your best (was 57)". Later, not in the first release.

## Later, only if players finish the ten caves
- **Moths (collecting):** three in risky places, seen only when a tap lights the cave; first as a third mark in five new caves, then perhaps in the Daily as a "perfect cave": out, quiet and all moths in one flight. Never points: they would upset the leaderboards.
- Five more caves are kept ready; release them if at least a third of those who start reach cave 5.
**Not planned:** a collecting mode of its own, weekly levels, weekend twists, friend duels: on average the five reviewers scored each of them below having no third mode.

## Order and size
1. Start screen and small leaderboard step (being built). 2. Checked caves and the Daily finish: 6-9 days of work for one person. 3. Two weeks of numbers (written down before release too: people playing on 2+ and 3+ days, tries before quitting): do a third of those who
play the Daily on two or more days get out once? If not: gentler caves or a nearer way out, and look again after two weeks. If it is unclear, go on. 4. Way home: 8-11 days; first caves 1-3 and one home to 5-10 friends by link, asking which caves they remember, then all ten.
Shared parts: one "escaped" ending in game and replay, one pool, one pair of result screens. Tests for a finish, a crash one step before it and taps after it; stars and marks are stored per cave; an offline Daily never counts. To draw before building: crash and win screens, three-button start screen, cave line, each at both sizes and in both languages. With 20 players a day the numbers are hints, not proof.
