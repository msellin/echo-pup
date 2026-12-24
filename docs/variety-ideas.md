# More variety: twelve new ideas (2026-12-24, nothing here is approved or built)
The owner asked for ideas that keep people playing and give more kinds of play. None repeats the 44 in docs/ideas-review.md.
The game: one button, a bat in a dark cave. A tap lifts the bat and lights the cave for a moment; silence raises the multiplier. Modes: Daily
(500 m, same for all), Endless, and soon Way home (ten fixed caves, 30 stars). About 20 players a day, one owner. Daily and Endless keep their rules.

| # | Idea | What | Size |
|---|---|---|---|
| 1 | The owl | A cave where every tap is also heard by an owl behind you. Many taps and it closes in, silence and it falls back. You hear it before you see it. | M |
| 2 | Upside-down caves | A finished Way home cave opens again flipped: floor is ceiling, new stars. Twice the caves from the same ten. | S |
| 3 | Glowing crystals | Some rocks keep glowing once lit, so one well-timed tap lights a long stretch. Ping the right thing, not just often. | S-M |
| 4 | Warm air and cold air | Columns that carry the bat up or press it down, seen as drifting dust. Used well, they save taps. | M |
| 5 | Loose rocks | A hanging rock that a ping shakes loose: it falls a second later. Tap early and pass, or stay silent under it. | M |
| 6 | The cave's heartbeat | The cave lights itself every few seconds. Tap between the beats only when you must. | S |
| 7 | Choose your echo | Before a flight pick one of three: long and narrow, short and wide, or slow to fade. Own cave, own list. | M |
| 8 | Named passages | Six or so hand-shaped passages with names (The Needle, The Staircase) mixed into caves; players learn and talk about them. | M |
| 9 | Seasons of ten caves | Every three months ten new Way home caves; the old ones stay playable, the season's star list closes with three winners. | M each time |
| 10 | Pick tomorrow's cave | Today's winner chooses tomorrow's Daily from three shapes and names it: "Siim's cave". | M |
| 11 | Blind finish | From 420 m on, not tapping at all until daylight earns a mark: "Blind finish". No points. | S |
| 12 | Player's cave | A generator page: turn three knobs, fly your cave, send it to a friend by link. | M-L |

## What the research found (2026-12-24)
- No page opened gives a return rate for one feature of a small arcade or daily game. CrazyGames: "Strong games often achieve 10-15% Day 1 Retention"
  (docs.crazygames.com/resources/basic-launch-metrics, opened).
- Sound-in-the-dark games make noise dangerous: Dark Echo and Perception (gamerant.com, pcgamer.com reviews, opened). Warning: reviewers found the
  stealth in Dark Echo tiresome with frequent deaths, and Perception's exploring repetitive. (Idea 1.)
- Super Hexagon: named patterns in a random mix (adrianhon.substack.com, opened). (Idea 8.) Downwell: random choices excite at first, runs then feel
  the same (gameinformer.com, opened). (A warning for 7.) Alto's Odyssey: one tap, changing weather (148apps.com, opened). (Idea 4.)
- Trackmania: 25 maps per season of three months, four medals each, then the records close (doc.trackmania.com, opened). (Idea 9.)
- Not found: evidence on what holds players after they master Super Hexagon, Devil Daggers or Getting Over It.

## Scores (2026-12-24; three AI reviewers, not players)
| Idea | Skilled | Casual | Designer-engineer | Average |
|---|---|---|---|---|
| 3 Glowing crystals | 7 | 7 | 6 | **6.7** |
| 1 The owl | 8 | 6 | 5 | **6.3** |
| 4 Warm and cold air | 6 | 5 | 6 | **5.7** |
| 6 Heartbeat | 5 | 7 | 4 | 5.3 |
| 8 Named passages | 6 | 5 | 5 | 5.3 |
| 2 Upside-down caves | 5 | 3 | 7 | 5.0 |
| 10 Pick tomorrow's cave | 6 | 5 | 4 | 5.0 |
| 5 Loose rocks | 6 | 4 | 3 | 4.3 |
| 9 Seasons | 6 | 3 | 4 | 4.3 |
| 12 Player's cave | 4 | 4 | 3 | 3.7 |
| 7 Choose your echo | 4 | 3 | 3 | 3.3 |
| 11 Blind finish | 7 | 2 | 1 | 3.3 |

- **Crystals:** test in one late Way home cave where 3-4 rocks stay bright once lit and ordinary walls fade faster, so it is harder, not kinder. Drawing only,
  no physics or replay change. The fairness check ignores fading: play it by hand.
- **Owl:** first simulate whether it ever threatens a player who already taps little. Show it too (eyes at the left edge), for players on mute.
- **Warm air:** changes the physics, the fairness check and the best-score search. Rising columns only, always visible, in rock-free stretches.
- **Drop:** choose your echo, blind finish (a bat stays up about 2 s without a tap; the last 80 m take 6 s), loose rocks (the fairness check needs still rocks).
