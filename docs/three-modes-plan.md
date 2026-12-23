# Three ways to play: Daily cave, Way home, Endless (version 3, 2026-12-23, a proposal: nothing here is built)
Replaces docs/two-goals-plan.md. **Version 2 scored 9.1 for the whole** from five reviewers (casual 9.3, skilled 9.0, retention 9.0, mobile 9.0, engineer 9.1; no vetoes); two who came in at the end gave 8.6 and 8.9. Version 3
only simplifies as they asked and was not scored again. All agree that the rest needs real players, not more text.
 **The game:** one button, a bat in a dark cave; a tap lifts it and lights the cave for a moment; fewer taps = higher multiplier. Free web game, phones first, English and Estonian, progress on the device, launched
2026-12-22, about 20 players a day, one owner. **The problem:** every run ends in a crash, so nobody ever wins, and there is little reason to come back.
**In one line each:** Daily = get out of today's cave. Way home = ten caves, one after another, to an ending. Endless = how far can you get. Each answers a different wish; only one has a date.

## 1. Daily cave (built first, released alone)
*Built (2026-12-23), rules and screens, switched off until `ESCAPE.from` in src/config.ts. Rules: src/escape.ts. Drawing (stars, daylight, the flight out): src/finishview.ts. Cards: `fillFinish` in src/deathpanel.ts. What this device did each day: src/days.ts.
As built, different from the text below: "Submit score" and Share (win) or Endless (crash) are the two small buttons, "Way home" comes later; the week row shows only on screens over 640 px high; the first win can be submitted too; the goal line is one gap ("148 points to a quiet flight. Fewer taps!");
a run in this cave never opens the submit screen by itself; a tap beside the card is ignored after a win and while a new best of 100+ is not submitted. If a better run of the day was skipped, Submit sends that one (kept until the page is reloaded; the server accepts it up to 9 game starts later). A quiet flight = 85% of the cave's `quiet` + 2,500, sent with the ticket. At release set the date to
the Monday, bump `BUILD_ID` and refresh the golden runs (`UPDATE_GOLDEN=1 npm test`) in the same commit.*
- **Ends as a win at 500 m** (42 s): the cave lights up, the bat flies into daylight, "You made it out!". Daylight starts to show from about 420 m. No choice and no crash afterwards. A fixed bonus of 2,500 points, so getting out always beats a crash.
- **Three stars** at 200 m, 350 m and the way out, flown through in the cave with a chime. On launch evening about 80%, 63% and 36% of 22 players got that far, without practising one cave. **A small mark** shows where today's best try ended, until the player gets out.
- **After getting out:** the score to beat for a "quiet flight", one per cave, a share of the best simulated flying score (about 85%), set per cave so that a player who passes 1,400 m needs 10-20 tries. The win screen shows the gap: "120 points to a quiet flight". My stats keeps two totals: "Caves finished: 3. Quiet flights: 1".
- **Crash screen:** stars, one line ("38 m to your second star"), a big "Try again", a small "Save score", and never more than one extra link. No week row.
- **Win screen, in a strict order.** First win ever: "You made it out!", the stars, one sentence ("Fewer taps, more points"), one big button "Fly it quieter". From the second win: the headline, one line "Your best 4,440. Quiet flight 4,560", the big "Fly it quieter" always in the
  same place, and two small links: "Save score" and "Way home: cave 4". Below the fold: sending the result ("Echo Pup 5 Jan: out, 3 stars, 4,440 points", the link opens today's cave) and **the week row:** seven small caves, today's lit with a star, brighter when out, marked when quiet;
  tomorrow's dark with "9 h". A missed day stays dark, nothing else happens.
- **"Add to home screen"** comes on a later visit, and on iPhone only once "Move my progress" exists, because the home-screen app starts empty there.
- **Daily button:** "Get out of today's cave", then the stars, then "Out. New cave in 9 h".
- **Fair caves:** from a pool checked with simulated players: a player whose best is about 450 m gets out within about 10 tries, one at 300-350 m usually reaches the second star, nearly everyone the first. After two weeks the pool is sorted again by real tries. Gentler in the first days, never the same cave twice, a warning when under 30 are left, all checked again after any cave
  or physics change. Starts on a Monday; the week race stays points per day.

## 2. Way home (built second, only when the Daily finish is live and works)
- **Ten short caves,** the same for everyone, 250 m (23 s) growing to 500 m (42 s), each ending in daylight like the Daily. From the same generator (no new physics or shapes) but with their own, easier band, each checked at its own length and never used as a Daily. Their numbers ship with the game, so they work offline.
- **Three parts, each with its own colour and one thing to learn:** caves 1-3 first rocks; 4-6 more rocks, narrower; 7-10 stay quiet for long. The last cave of a part is its test. Caves are picked first by rock count, height change and taps needed, then by simulated finish rate, and the owner plays all ten by hand: the 450 m player gets out of caves 1-8 within about 3 tries, 9-10 within about 10.
- **Three homes,** after caves 3, 6 and 10. A home lights only when all caves of its part are finished. Each has a short scene, stands as a dark shape on the cave line until then, and leaves one simple thing seen in every mode (first a lit roost at the start; never hiding walls). Cave 10: "You are home. A new cave waits every day."
- **Never stuck:** a quiet "Skip this cave" after three crashes in caves 1-6 and five in 7-9; cave 10 has none. A skipped cave stays dark and the ending needs all ten, so it is always earned. After cave 9 the button leads back: "Way home: cave 6 is still dark".
- **For mastery:** once a cave is finished its quiet-flight score appears, with your best kept; the cave line shows "Quiet 3 of 10".
- **On screen:** the button starts the next cave at once: "Way home: cave 4 of 10" ("Kojutee: 4/10"). It appears as a smaller third button after the first way out or the fifth run in any mode. **Sooner for those who struggle:** after the third Daily crash without a way out, a small link "Try a shorter cave" starts cave 1. Crash and win screens look like the Daily's, but without "Save score" and the 2,500 bonus; a crash shows your best try's mark and "12 m further than before"; the win's big button is "Next cave". The caves are one scrolling line,
  opened from the result. One goal shown at a time. No leaderboard, no dates, no leaderboard points.
- **Progress survives:** "Move my progress" on My stats gives a short code with a copy button, and a link for other phones (a link opens Safari, not the home-screen app, so the code is needed there; "I have a code" on an empty start screen; test on a real iPhone); it ships together with this mode (on iPhone the home-screen app starts empty).

## 3. Endless
As now: pure score and distance, a new cave every run. No metre-counting. From the second time a named place is reached, one line says when it took fewer taps than ever: "600 m in 52 taps, your best (was 57)". Comes with the Way home.

## Later, only if players finish the ten caves
- **Moths (collecting):** three in risky places, seen only when a tap lights the cave; first as a third mark in five new caves, then perhaps in the Daily as a "perfect cave": out, quiet and all moths in one flight. Never points: they would upset the leaderboards.
- **Master flight:** a second, harder quiet score per cave, once someone has all ten quiet flights. **Links to a past day's cave,** for practice only: no stars, week row or points.
- Five more caves, made then, if at least a third of those who start reach cave 5.
**Not planned:** a collecting mode of its own, weekly levels, weekend twists, friend duels: on average the five reviewers scored each of them below having no third mode.

## Order and size
1. Start screen and small leaderboard step (being built). 2. Checked caves and the Daily finish: 8-12 days of work for one person. Until the Way home is out, its links are hidden. 3. Two weeks of numbers (written down before release too: people playing on 2+ and 3+ days, tries before quitting): do a third of those who
play the Daily on two or more days get out once? If not: gentler caves or a nearer way out, and look again after two weeks. If it is unclear, go on. 4. Way home: 8-11 days without the later items; first caves 1-3 and one home to 5-10 friends by link, asking which caves they remember, then all ten.
Shared parts: one "escaped" ending in game and replay, one checking script with two bands, one pair of result screens. Tests for a finish, a crash one step before it and taps after it; stars and marks are stored per cave; an offline Daily never counts. To draw before building: crash and win screens, three-button start screen, cave line, each at both sizes and in both languages. With 20 players a day the numbers are hints, not proof.
