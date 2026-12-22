# A feeling of winning: all ideas side by side (2026-12-22, nothing here is built)

## The game, its players, the problem
Echo Pup: one button, a bat in a dark cave; a tap lifts it and lights the cave for a moment, fewer taps = higher multiplier. The speed is fixed. Free web game, no
accounts, progress kept on the device, phones first, English and Estonian. Launched to friends and a gym on 2026-12-22: about 20 players a day.
**Daily cave** (same for everyone, new each day, unlimited tries) and **Endless** (new cave every run) both end only by crashing. There are named places on the way (The Narrows 250 m, Deep Dark 600 m,
The Abyss 1200 m, World's End 2500 m). The owner's main worry: people stop playing, and nobody ever *finishes* or *wins* anything.
Being built now: a start screen with two play buttons, Daily first; a clean leaderboard; a week race in the Daily (10 points a day + a bonus for the top 10).
Size: about one owner and an AI builder; small steps, the game must stay simple.
Real play so far (current version, 22 players, 57 runs by hand): best distance per player: a quarter stay under 245 m, half under 455 m, three quarters under 605 m, one in ten passes 1,400 m.
Half of all runs last under 30 s; one in ten lasts over 80 s. 1,200 m takes about 90 s. All of this is one launch evening; next-day return is unknown.

## Ideas to score
**A. Stars in the Daily cave.** Every Daily cave has three goals shown before the start: 1 star = reach the first gate, 2 = the second gate, 3 = the finish line, about as far as the best tenth
of players get. (Today that would be roughly 250 m, 600 m and 1,200 m, the places that already have names.) Crossing one is celebrated in the run; at the finish the cave opens, "You made it!", and the run may continue for score. Stars are kept per day, best try counts.
**B. Month path.** A path of 28-31 steps, one per Daily cave; playing fills the step, its stars show on it. Month badge: bronze 10 days, silver 20, gold all but 3. A missed day stays an empty step; the last 7 days can still
be played for the step (not for the leaderboard). New path on the 1st. Kept on the device; an account to move it between devices only much later.
**C. Weekly levels.** Five short caves (20-45 s) with an end, new every week, opening Monday to Saturday, 1-3 stars each (docs/levels-plan.md, reviewed 6.8).
**D. A fixed campaign.** 30 hand-picked levels with a map, always the same, played at your own speed, 1-3 stars each.
**E. Medals for a run.** Bronze, silver, gold, platinum by score or distance, on the result screen, in both caves (as Flappy Bird does).
**F. Badges.** About 12 one-time achievements ("First rock", "Reached Deep Dark", "7 days", "x5"), listed on the My stats page.
**G. Daily mission.** One small extra goal a day, same for all ("stay silent 2 s", "reach 250 m twice").
**H. An end to Endless.** World's End becomes a real finish with a winning screen; nearly nobody has reached it yet.
**I. Accounts and sign-up**, so progress follows the player to other devices.

## What other games show (looked up 2026-12-22; no source gives a hard return-rate number for stars, medals or monthly paths)
- **Stars, 1-3:** Cut the Rope's maker says they suit very different players and some won't stop before three on every level. Rovio spent longer tuning star limits than
  building Angry Birds levels, and still had to soften some. (pocketgamer.biz, pocketgamer.com)
- **Medals:** Trackmania gives four per map in a campaign that ends every season; Flappy Bird gives one per run by score (10, 20, 30, 40). (doc.trackmania.com, Wikipedia)
- **A real end in a hard arcade game:** Super Hexagon opens its next mode after 60 seconds of survival; the prize is a screen and one word of praise. (gamedeveloper.com)
- **Three small goals at a time:** Alto's Adventure does it to keep players in flow between visits. Stated intent, not data. (gamedeveloper.com)
- **Badges:** on Steam the share of players who earn more achievements falls about exponentially: most earn few. (arxiv 2404.15295)
- **Month calendars:** Microsoft Solitaire has daily challenges and a monthly badge, and past days can be played later (rules partly unverified).
- **Missed days:** Duolingo's own numbers show small gains from streak design, and it says strict streaks can backfire and slack helps. Daily rewards are felt as good by some players and as a chore by others (survey, 178 people).
- **Getting stuck** on a level makes players angry; arbitrary gates are called bad design (opinion pieces). **No account:** progress on the device disappears when browser data is cleared (Infinite Craft works this way).

## Scores from five reviewers (casual player, skilled player, retention designer, mobile designer, engineer)
| Idea | As written | With their changes (own estimates) | Verdict |
|---|---|---|---|
| A Stars and a finish in the Daily | 7.8 | 9.0 | Build first |
| B Path of days | 6.6 | 8.2 | Second, starting with 7 steps |
| C Weekly levels | 6.3 | 7.6 | Later, if A and B are used |
| E Medals per run | 5.8 | 7.2 | Later, Endless only, at the named places |
| D Campaign of 30 levels | 5.6 | two of five say drop | Not now: too much work, used up once |
| F Badges | 4.6 | one of five says drop | Not now |
| H An end to Endless | 4.6 | one of five says drop | Only a small celebration at World's End |
| G Daily mission | 4.3 | four of five say drop | Drop: the stars are the daily mission |
| I Accounts | 2.0 | all five say drop for now | Not now |

A and B were then reworked into docs/way-out-plan.md and scored again: A 7.7, B 6.4. The estimated 9.0 did not hold up.

Second round, same day: five reviewers improved the plan and each proposed a companion. All five chose a change to Endless, none a new mode. The package (docs/two-goals-plan.md) was scored by five new reviewers: 7.9 together, Daily 8.2,
Endless 7.2. Several said a score clearly above 9 needs real players coming back, not more features on paper.
