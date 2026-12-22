# New modes and staying power: replies to Prompt 5 (docs/review-prompts.md)

Full replies, word for word: `docs/replies/2026-12-22-new-modes-chatgpt.md` and `docs/replies/2026-12-22-new-modes-claude.md`.
Tasks that came out of them: `docs/roadmap.md`, first section.

## ChatGPT (received 2026-12-22; it could not play the game and says so)
**Verdict:** no big progression system; small structured variety around "a tap gives information and costs points".
- **Levels:** best idea. 15 in the end, start with 5; 15-45 s each; generate about 50 candidates, hand-pick, tune by playtest.
  Each level teaches one decision. Stars: 1 finish, 2 within a ping budget, 3 stricter budget plus a silence target; show the
  target before the start. Levels unlock by finishing, not by stars.
- **Insects:** good second step, first in Levels. One kind at first: a moth seen only when a ping lights it; fixed place,
  modest bonus, no effect on the multiplier. Risk: if they pay too well, constant tapping becomes best.
- **Themes and seasons:** cosmetic, low value, danger of a content treadmill. Last.
- **Boredom:** more likely the same decisions and no visible progress than the same cave. Also asks whether beginners live long
  enough to meet the multiplier; if not, "additional progression won't rescue them".
- **Its other ideas:** ghosts of friends on the Daily, one small daily mission, personal records, cosmetic bats, no punishing
  streaks, energy or lives.
- **Its order:** results screen and records, 5 Levels, Daily improvements, missions, insects, ghosts, cosmetics, seasons.
- **Measure:** first-session runs per player, survival by skill, D1/D7 return, runs per returning player, level replays, taps/s.
- **Sources it calls useful:** Flappy Bird essays (The Conversation, TouchArcade interview), Wordle and Angry Birds articles (Game
  Developer), Super Mario Run, GameAnalytics 2024/2025, a gamification study (Journal of Marketing Research). Links not checked by us.

**Checked against the game (our side):**
- Its silence targets are impossible. The bat falls into the floor: the longest silence possible is about 2.1-2.5 s in a normal
  gap (240-340 units plus the way up) and 2.23 s is the longest in today's runs. It asks for 6, 8.4, 10 and 20 s.
- A ping budget hardly separates players. Runs of 15 s or more use 1.04-1.05 taps per second: about 31 taps in 30 s. It proposes
  12 or 18. What does vary is the average multiplier (1.3-1.73 in the same runs), so stars should use score or that.
- Its first priority mostly exists: the death panel shows the score, cause, longest silence, distance to the best and the rank.
  Missing: the multiplier reached and a "next target" line.
- Ghosts are cheaper than it thinks: the server already keeps the taps of every posted best run and caves are repeatable.
- It worked without today's data: 33 of 36 phone runs ended in under 5 s. By its own logic that comes before new modes.

## Claude (received 2026-12-22; played short automated runs and simulated the public code)
**Verdict:** beginners die before they reach the cave, and silence is barely a choice. Fix the first ten seconds, then a small
Levels mode.
- **Measured:** the same 1,600-unit opening every run (about 8 s), first rock about 10 s, full difficulty about 45 s; level flight
  needs about 1 tap per second in any style; average multiplier x1.5-1.7; the light rarely fades fully (0-2% of flight).
- **A Gentle start:** opening cut to half, walls bounce instead of kill until the first rock. **B Depth marks:** named places,
  "12 m from The Narrows". **C Levels:** 12, start with 5, tap targets for stars, skip after 5 fails. **D Warm air:** rising columns
  that carry the bat, so long silence and real darkness become possible. **E Daily twist:** one named rule a day. **F Echo rival:** a
  friend's bat seen only when your ping hits it, plus a mark where it died. **G Shared group distance.**
- **Insects:** not points: eating one makes the next tap free; on the natural sinking line; hidden until pinged, then a faint glow.
- **Themes:** only with a new cave rule; no Christmas this year. Avoid resetting streaks, fake near-misses, expiring rewards.
- **Measure:** new players past the first rock within 5 runs (keep fixing below 60%), runs in the first session, visits of 1 minute or
  more, next-day return, level 1 starters who finish level 5.

**Checked against the game (our side):**
- Its numbers on the opening, the first rock, the tap rate and the multiplier match ours.
- Tap targets for stars do not work on level ground, as it says itself: 1.04-1.05 taps per second for everyone who survives. They
  need downhill caves or warm air.
- A shorter opening alone made it worse in our simulation (`docs/sim-opening-rescue.md`: older players dead in 8 s, 6% -> 33% at 700).
  Together with walls that bounce it may be fine; that is not tested.
- Bouncing walls beat our earlier plan of only slowing the clock: someone who taps five times a second still reaches the ceiling in
  slow motion. Bouncing needs a rule against abuse: a touch must drop the multiplier to x1, or players could rest on the floor in
  silence and collect x5. It also needs a new BUILD_ID and server update. Caves stay the same, and skilled players do not die in
  the opening, so existing scores stay fair.
- Its few test runs are in the live stats (mouse, about 17:50-18:03 on 22 Dec, scores 43, 49, 117): leave them out.

## Where the two agree
1. Beginners must survive long enough to understand the game before anything else matters.
2. Levels are the best new mode: about 5 to start, short, generated and then hand-picked, one lesson each, nobody blocked.
3. Insects must not be plain coins. Seen only when pinged, fixed place, no direct multiplier boost, first tried in Levels.
4. A friend's ghost on the same cave is worth trying, and we already store the taps.
5. Show progress after every run. Friend boards matter more than the global one.
6. Themes and seasons last. No punishing streaks, energy, lives or random rewards. Few or no unlocks for now.

## Where they differ
| Question | ChatGPT | Claude | Our view |
|---|---|---|---|
| First step | Results screen, then 5 levels | Fix the first ten seconds | Claude: the real phone data supports it |
| Stars | Ping budget + long silence | Tap targets | Neither works on level ground. Finish + score target + moths, or tap targets with downhill/warm air: try both on paper |
| Insect reward | Small bonus points | Next tap free | Claude's keeps "taps cost points"; test it |
| New idea | Daily missions | Daily twist, warm air | Warm air is the most original: it creates the silence and dark the physics now prevents |

