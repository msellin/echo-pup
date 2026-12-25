# Idea workshop: making the owner's ideas better (2026-12-24). Nothing here is approved to build.
**The game:** Echo Pup, a free web game with one button. A bat flies through a dark cave at a fixed speed. A tap lifts it and lights the cave for a moment; the longer the
silence, the higher the multiplier (x1-x5), and a tap lowers it by one. A bat stays up about 2 s without a tap. Phones first, about 20 players a day, one owner with AI builders.
**Modes:** Daily (500 m, 42 s, same cave for all, leaderboard), Endless, and Way home (being made: 30 fixed caves, easy to very hard, stars and a crown by score, no leaderboard).
**What the owner wants:** players of very different skill stay entertained; "every person finds their own place to struggle"; players discover how to score by
themselves; the game stays simple. The best players are near the Daily maximum (4,510 of about 4,550) and getting bored; half of all runs last under 30 s.
**Hard limits:** scored Daily and Endless runs are replayed on the server and must stay fair and comparable. One button. No pay, no lives, no accounts, no guilt.

## The owner's ideas and their first scores
1. **Practice cave (4.0):** an exercise cave where the task is to get some amount of points; the game marks where and when to tap, and says why.
2. **Boosts (4.3):** a mode where the player has boosts: speed, slow down, vision and other boosters.
3. **New caves (ten a month 4.3; a few at every level 6.7):** what happens when somebody has finished all caves?
4. **Progress (line and percentage after a crash 7.7; number on screen 3.3):** show how much of the cave is left.
5. **The whole:** lots of play for very different skills.
Reviewers' remarks: docs/progress-and-ladder-review.md. Earlier ideas with scores, not to be repeated as new: docs/ideas-review.md, docs/variety-ideas.md, docs/power-ups-review.md.

## Improved versions (five agents, 2026-12-24)
Sizes: S hours, M a day or two, L more. How players will react is guesswork in all of them.
- **P1 The quiet line (S-M):** the crash card draws the flight as a line, thin at x1, thick and bright at x5, with one mark where the most multiplier was lost ("x4 to x1, three quick taps"). No advice.
- **P2 Caves that teach by shape (S-M if seeds exist):** early caves with a safe downward passage where waiting carries x1 to x5, then a level stretch where a double tap visibly loses it.
- **P3 The old bat (M):** after getting out with few stars, follow a pale bat that flies well; fainter each try, gone by the fourth. Way home only.
- **B1 The stored echo (S):** silence charges the light. After 1.4 s the next echo is loud, after 2.1 s huge: walls stay bright longer. No change to points or physics. Way home first.
- **B2 Fast and slow caves (M):** speed belongs to a cave, not to a pickup.
- **B3 The shy moth (M-L):** glows in the dark, a tap scares it; glide blind into it. Three per cave, a separate mark, no points.
- **N1 The cave that fits you (S, then M):** Daily results and quick three-star wins open the ladder further up; after cave 30, a long list "Deeper" that moves up and down with the player.
- **N2 Three in one breath (S-M):** three neighbouring caves as one flight; a crash returns to the first.
- **N3 Found caves (L):** the first player out of an unfinished cave is its finder.
- **G1 Seconds from daylight (S):** the crash card says "10 seconds from the way out" instead of metres; early crashes get the next checkpoint or the gain. Nothing new in flight.
- **G2 The air gets warmer (S-M):** dust turns from blue to amber towards the exit.
- **G3 Your flights today (M):** the last five tries as trails of light on the crash card.
- **W1 Every cave has a dark side (L, in steps):** daylight, then stars and crown, then the same cave with one changed rule (first: walls vanish fully). Start from a reached checkpoint to practise, without stars.
- **W2 The cave of the week (L):** one new cave with one special rule each Monday; joins the ladder on Sunday.
- **Correction to our own advice:** level flight needs about one tap a second, which holds the multiplier. "Tap less, score more!" is weak; quick double taps cost the most (calculated, not tested).

## What real players did (22 Dec 11:54 to 24 Dec 12:46; 195 flights by 49 players, without robots and the owner)
- Flights per player: 24 flew once, 8 twice, 6 three times; three players flew more than 20 times. Total play per player: median 54 s. One flight: median 23 s.
- First flight: median 200 m, 24% crash before 80 m, where there are no rocks yet. Best flight per player: quarter under 142 m, half under 431 m, quarter over 743 m.
- Best reaches 120 m: 38 of 49; 200 m: 35; 300 m: 32; 400 m: 28; 500 m: 20; 800 m: 9; 1,200 m: 8.
- Limits: two days only, a player is a browser and not a person, Daily and Endless together, and players who fly more get a better best.

## Scores of the improved versions (three AI reviewers: casual, skilled, producer)
| Version | Casual | Skilled | Producer | Average |
|---|---|---|---|---|
| **G1 Seconds from daylight** | 8 | 5 | 8 | **7.0** |
| **P2 Caves that teach by shape** | 7 | 5 | 8 | **6.7** |
| N1 The cave that fits you (jump ahead; "Deeper" got 4 from the producer) | 4 | 7 | 7 | 6.0 |
| P1 The quiet line | 4 | 7 | 7 | 6.0 |
| B1 The stored echo | 6 | 6 | 5 | 5.7 |
| B2 Fast and slow caves | 4 | 7 | 5 | 5.3 |
| W1 Dark side | 2 | 8 | 5 | 5.0 |
| B3 Shy moth | 3 | 7 | 4 | 4.7 |
| G3 Your flights today | 5 | 5 | 4 | 4.7 |
| W2 Cave of the week | 2 | 8 | 3 | 4.3 |
| N2 Three in one breath | 1 | 6 | 5 | 4.0 |
| G2 The air gets warmer | 3 | 4 | 5 | 4.0 |
| P3 The old bat | 3 | 3 | 4 | 3.3 |
| N3 Found caves | 1 | 4 | 2 | 2.3 |

Nothing pleases everybody: what the skilled player scores highest (dark side, cave of the week: 8) the casual one scores 2.
Asked for by casual and producer, not on the list: a new player's first flight in a very easy cave with an end, so that the first result can be a win.

## Real players against simulated ones (first flight)
| | Shortest tenth | Quarter | Half | Three quarters | Longest tenth | Crash before 80 m |
|---|---|---|---|---|---|---|
| Real (49) | 18 m | 86 m | 200 m | 468 m | 500 m | 12 of 49 |
| Simulated (120) | 118 m | 166 m | 265 m | 421 m | 550 m | 0 of 120 |

- The simulated players are close from the middle up, but there are no real beginners among them. Easy caves will be harder for real people than the simulation says.
- **Those who flew once did not fly worse:** their flight had a median of 304 m (24 players, 11 past 400 m), against 129 m for the first flight of those who came back
  (25 players). Crashing early is not the main reason for leaving. Small numbers.
- 38 of 49 first flights were in Endless, which has no end: "seconds from the way out" cannot show there.
- Best distances: 17 of 49 under 300 m, 12 between 300 and 500 m, 20 at 500 m or more: about the three parts of the ladder.
- Web search found no reliable published number for tries per level, number of levels or length of a try in games like this. Found: 3.0% of Super Hexagon's Steam players
  finished its last stage (Kotaku, 2015); Rovio used simulated players to predict level difficulty, and less skilled players left earlier when levels were hard (abstract read).

## Correction, later the same day: only the current opening
All crashes before 80 m came from versions before the soft walls (22 Dec 21:35, proto-8); since then there were none in about 230 flights. The table and the
"24%" above mix both. Players who started with the soft walls (32, until 24 Dec about 14:00):
- 16 flew once, 7 twice, 3 five times or more. First flight 118 / 255 / 472 m (quarter, half, three quarters), best 269 / 461 / 549 m, total play 47 s (half).
- Those who flew once had a median of 384 m (16 players), those who came back 217 m (16). So leaving after one flight is still half, and still not explained by crashing early.
- The simulated players (166 / 265 / 421 m) fit this well. The "beginner" group in docs/sim-wayhome.md was tuned to the old opening and is stricter than needed.

## Proposal (not approved)
1. New players start in Way home cave 1; the ladder's easy end is made with real beginners in mind. 2. Seconds instead of metres on the crash card. 3. Jump ahead for strong
players. 4. The quiet line, if players stay at x1-x2. Later, for the strong: dark side with fast caves. Drop: found caves, the old bat, ten caves a month.

## Way home: seeing how others are doing (2026-12-24, nothing built, owner decides)
Asked by the owner. Two rounds, five separate reviewers (opinions, not player tests), at 3 Way home players. No idea reached 9.
- Leaderboard per cave 2-3, one board with names 4-5, success percentage 2-3: no. Marks where others crashed 5-7 and a ghost 5.5-7.5: both can give away the dark.
- Names on the wall by the way out, bats on every cave button, "Who is where?": charming but overlapping clutter; not now.
- **Best: "Send this cave"**, 7.5-8.5: a link that opens the same cave with the sender's score to beat, "Send it back" for the friend, and the answer shown to the sender on the next visit. Works with two players.
- Smallest version, 7.5-8: that, plus one line above the cave list, "12 other bats are on the way. The farthest is in cave 9." (hidden under about 5 bats).
- For the friend: a crash text with the metres left, "Start from cave 1" after 3 crashes; the linked cave does not open later caves for them.
- Needs first: Way home runs checked by the server's replay (`lastRecord` is null for home, `server/replay` does not set the cave), a table by cave seed, a cave form of the `/c/` link. Never put the raw player id in a link.
- Measure links sent, opened, flown, answered. Stop there if under 1 in 10 exits leads to a sent link.

### Third round: twelve new ideas, five fresh judges (2026-12-24, nothing built)
Three idea makers, three judges who did not know the makers or any target score, two more for the reworked top two. Opinions, not player tests. No 9.
| Idea | Blind scores | Reworked (3 / 20 / 200 players) |
|---|---|---|
| Catch my bat: a friend takes over seconds before your crash | 8, 8, 8 | 7 / 7.5 / 8 |
| All your tries at once: after getting out every try flies together, one gets out | 8, 8, 7 | 6.5 / 7-7.5 / 7.5-8 |
| Both together | | 7-7.5 / 8 / 8 |
| Send this cave | 7, 7, 7 | |
| A lift instead of the skip | 7, 7, 6 | |
| "How many crashes?" guess in the chat | 7, 6, 6 | |
| Cave photo 6; line above the cave list 5-6; call from outside 5-6; crash right here 5-6; note 4-6; by a hair 4-6; big dark 3-5 | | |
- All tries: only after getting out, 5+ crashes, about 8 s, skip the rock-free start, a tap ends it; others in pale blue from 5 players; one sentence at the end; any picture must not give the cave away.
- Catch: freeze at a moment that can still be survived, walls lit, one safe flap first, goal = past the rock + 3 s. Keep only: ask, catch, "Tell Mari", "Jaan caught your bat" with a short replay. No joint exits, no stranger's bats. The sender's game asks the server, so the home-screen app works.
- Simulated: of 169 bot crashes in caves 1-20 none was already lost 0.75-3 s before (6% at 0.3 s).
- Both need the taps of Way home flights kept (thrown away today). Still open: nothing helps the player who is stuck and alone; "how far do others get" needs the line above the list.
- Evidence is thin: Wordle's grid (players made it first), Super Meat Boy's replay of all tries, Spelunky's daily between two friends. Nothing published on a passed-on flight, so test it first: 3 real crashes as links to 10 people; go on if 6 take over and 3 do something unasked.

### The flock: seeing others at any number of players (2026-12-25, nothing built, waits for the owner)
The owner wants to see how others do, compete, and have it work at any size. Showing everybody scored 6.5-7 / 7.5-8 / 7.5 at 4 / 20 / 200 players and fades into "+37".
**Everybody sees at most 5 others:** friends first (challenge link opened either way, shared group), then players near them in the caves. Two fresh judges, opinions:
| Way home players | 4 | 20 | 200 | 5,000 |
|---|---|---|---|---|
| Whole | 6.5, 7 | 7.5, 8 | 7.5, 8 | 7, 7.5 |
| Seeing how others do | 7, 7.5 | 8, 8.5 | 7.5, 8.5 | 7, 8 |
With the changes below the judges guess about 8-8.5; no 9 without friends who answer.
- Strangers stay at least a week (replaced after 7 days without play, or over 5 caves away). At least 2 of 5 places for active players; a friend silent for 14 days steps aside until they play again. With few players show quiet bats where they last were.
- Label: "Friends and bats near you". Line on top of the list: "Furthest so far: Mari, cave 23. You: cave 6" (gives the leader something to hold; replaces the "1 in 3 gets out" number).
- One line after a flight: "You passed Jaan. Next: Mari, 450." On return: "Jaan beat your 640 in cave 8. Take it back?"
- Challenge offered right after getting out; the link opens the same cave, cave 1 offered after a few crashes.
- Strangers' names need the filter, a length limit and a way to hide them. Replay-check only flights that improve a score. Never send out the raw player id.
- Order: server check + table, flock on the list with the top line, line after the flight, challenge link and the line on return.
