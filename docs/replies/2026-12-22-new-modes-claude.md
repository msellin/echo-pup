<!-- claude reply to Prompt 5 (docs/review-prompts.md), pasted by the owner on 2026-12-22, kept word for word. Our checks: docs/new-modes-review.md -->

# Echo Pup: retention assessment

**Your worry is half right, but the cave comes second. The bigger problem is that beginners die before they reach it, and that silence is barely a choice.** Fix the first ten seconds before the gym launch, then build a small Levels mode scored by taps.

## How I tested

- **Play:** I played short runs of Endless and Daily in desktop Chrome, and Endless in a phone-sized browser view. I didn't use a real phone, and my taps were automated, so I can't judge feel, sound or touch delay.
- **Simulation:** I read the public page's code and ran its own cave and physics rules with simple bots. These are bots, not people.
- **Side effects:** My few runs are in your anonymous stats (scores include 43, 49 and 117). Your Chrome may now show a best of 43 in Endless and 117 in today's Daily. I saved no name.

### What I found

| Finding | Number | Why it matters |
|---|---|---|
| Every run starts with the same wide, rock-free corridor | 1,600 units, about 8 s | This is literally "the same cave" every time |
| The first rock comes late | Typically at 1,880 units, about 10 s | A beginner score of 58 means dying after about 4 s, before any rock |
| A casual run is short | A score of 291 is about 17 s and roughly three rocks | Most players see very little variety |
| Full difficulty starts late | 10,600 units, about 45 s | A score of 728 ends before it |
| Level flight needs about one tap per second | True for any tapping style | You can't choose to be silent for long |
| Average multiplier barely changes | x1.5 to x1.7 in bot runs that got past the opening, even when diving for silence | Score is mostly distance |
| The last ping rarely fades fully | Fading takes 1.9 s; that was 0 to 2% of flight time | "Flying from memory" hardly happens |

The multiplier works like a treadmill. A long silence earns a step but drops the bat, and climbing back costs the taps you saved. The code also caps it at x5, not the x4 you described.

---

# Part 1. Your ideas

| Idea | Fits the tension? | Strongest version | Biggest risk | Fixes boredom? |
|---|---|---|---|---|
| **Levels** | Yes, if stars count taps. Weakens it if stars only reward finishing. | Short caves with a tap target | Content runs out, and hard levels block people | Partly. It gives progress and an end point. |
| **Insects** | Weakens it if they are coins that pull you off course | An insect makes your next tap free | Clutter, and extra taps to collect them | Only delays it if they are just points |
| **Themes** | Neutral, as they are only paint | A theme that brings a new cave rule | Work that expires | Only delays it |

**Skip Christmas this year.** Your gym launch is in January, so the theme would be out of date on day one.

**Is sameness the real problem?** My ranking, as a judgement rather than evidence:
1. **Early deaths.** Beginners never see the cave.
2. **No visible progress.** A bad run leaves nothing behind.
3. **Silence isn't a real choice.** This limits mastery for good players.
4. **Sameness.** Real, but mainly for people who last 30 seconds or more.
5. **No reason to return tomorrow.** Daily and group boards already give one, but only to people who survive the first session.

---

# Part 2. Research

**Labels:** **E** = evidence, **O** = expert or company opinion, **G** = my guess.

### Short term: one more run
- **E:** In a 60-person Candy Crush study, [near-misses gave the strongest urge to continue](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC5445157/), and were also the most frustrating result. It is small, and a different kind of game.
- **O:** Crossy Road's makers credited the ["one more time" feeling](https://www.pocketgamer.biz/making-of-crossy-road/) after death. Super Hexagon's designer [deliberately tuned a very fast restart](https://www.engadget.com/2012/09/21/terry-cavanagh-goes-inside-super-hexagon/). You already have this.
- **E:** In Angry Birds Dream Blast (95,266 players), [harder levels went with more people quitting unfinished](https://arxiv.org/pdf/2008.12937). This is a correlation, and it was weaker in later levels. Early difficulty is the dangerous kind.
- **E:** In a test with 45,000 players, [tutorials did not significantly help the two simpler games](https://grail.cs.washington.edu/projects/game-abtesting/chi2012/). Teach through the cave, not text.

### Collectibles
This is the most useful study for you: [an experiment with over 27,000 players](https://grail.cs.washington.edu/projects/game-abtesting/fdg2011/fdg2011.pdf) in two browser games.
- **E:** Coins **off** the natural route made typical players complete fewer levels (17 against 20 in one game, 4 against 7 in the other). The most dedicated players stayed longer.
- **E:** Coins **on** the natural route removed that harm. In the larger game, the return rate rose from 19.5% to 21.0%.
- **Limit:** these were 2011 Flash games, not arcade flyers.

### Medium term: tomorrow
- **O:** One shared daily challenge is widely praised for [tension and a reason to return](https://gamedeveloper.com/design/the-24-hour-ticket-examining-daily-runs-). I found no published retention figures for it.
- **E:** Duolingo's [streak bet raised day-7 return by 14%](https://blog.duolingo.com/how-streaks-keep-duolingo-learners-committed-to-their-language-goals). That is company-reported, and a learning app has a purpose your game lacks.
- **O:** Crossy Road tied [characters to sharing and retention](https://www.pocketgamer.biz/crossy-road-sharing-retention/). It was a hit game, so survivorship bias applies.

### Long term: weeks
- **E:** Expect decline. GameAnalytics reports a [typical day-7 return of 3.4 to 3.9%, with 75% of games below 3% at day 28](https://gamedevreports.substack.com/p/gameanalytics-mobile-gaming-benchmarks). It says arcade games start well and struggle long term.
- **O:** Seasonal events are common, but evidence that they lift retention is mostly from vendors. One publisher said the effect was ["partially confirmed" and varied by genre](https://azurgames.com/blog/nine-liveops-hypotheses-and-what-we-learned-from-testing-them).
- **O:** Facebook advises that [friend boards beat global ones](https://developers.facebook.com/documentation/games/retain/leaderboards), because most people never reach the top of a global one.
- **Weak evidence:** I found no solid retention data for ghosts, and only designer opinion for stars and missions.

### What portals want
- **O:** CrazyGames says strong games get [10+ minutes of play, 10 to 15% next-day return, and 80%+ of visits playing for at least a minute](https://docs.crazygames.com/resources/basic-launch-metrics/).
- **O:** Poki advises [loops of around 3 minutes and about an hour of content](https://developers.poki.com/guide/engagement), and warns that sprawling mobile progression rarely works on the web.

With 4-second runs, a beginner needs about 15 tries to reach one minute.

### What to avoid
- **Streaks that reset to zero.** Players in a [178-person survey](https://deceptive.design/articles/daily-quests-or-daily-pests-the-benefits-and-pitfalls-of-engagement-rewards-in-games) described daily rewards as motivating, but also as a chore and a source of fear of missing out. Say "played 4 days this week" instead.
- **Fake near-misses.** Show the true distance to your best, and never stage it.
- **Also avoid:** countdown pressure, nagging notifications, random reward boxes, and rewards that expire.

---

# Part 3. Seven proposals

"New" marks ideas that weren't in your list.

### A. Gentle start (new)
- **Play:** Cut the opening corridor to about half. Until the first rock, walls bounce the bat instead of killing it. After that, normal rules apply.
- **Solves:** early deaths, for beginners and your 70-year-old player.
- **Core idea:** people learn that a tap means both height and light before it can kill them.
- **Effort:** small to medium, because the server replay must match.
- **Risk:** it breaks comparison with old scores. The all-time Endless board shows only four entries, so now is the cheapest time.
- **Cheap test:** watch five new people play each version.

### B. Depth marks (new)
- **Play:** Name places along the way, such as First Rock, The Narrows and Deep Dark. Death shows "12 m from The Narrows". The start screen shows the deepest place you've reached.
- **Solves:** no visible progress, for everyone.
- **Core idea:** a landmark appears only when a ping hits it.
- **Effort:** small. It doesn't affect the score.
- **Risk:** marks spaced too far apart will discourage people.
- **Cheap test:** add only the text on the death card.

### C. Levels
- **Play:** Short caves with an exit. Finish for one star, and use fewer taps for more. Part 4 has the details.
- **Solves:** no goal and no progress, for casual players.
- **Core idea:** the tap is the price you are scored on.
- **Effort:** medium to large, about one to two weeks.
- **Risk:** content runs out.
- **Cheap test:** five levels behind a private link.

### D. Warm air (new)
- **Play:** Columns of rising air lift the bat without a tap. Enter one and you can stay silent for several seconds while the light fades. You must remember where the column ends.
- **Solves:** shallow mastery, for skilled players.
- **Core idea:** it makes long silence and real darkness possible, which today's physics prevents.
- **Effort:** medium, including the fairness check.
- **Risk:** it may feel like losing control.
- **Cheap test:** one hand-built cave with two columns.

### E. Daily twist
- **Play:** Each Daily gets one named rule: Warm Air, Narrow Cave, Long Echo or Insects. Everyone gets the same one. It is announced before you start.
- **Solves:** sameness and "why tomorrow?", for returning players.
- **Core idea:** each twist changes light, silence or memory, never just colour.
- **Effort:** medium for the first three twists, then small for each new one.
- **Risk:** a bad twist spoils the day. Daily scores already reset each day, so little comparison is lost.
- **Cheap test:** run three twists over one week with the gym group.

### F. Echo rival (new)
- **Play:** A challenge link shows your friend's bat flying the same cave. You see it only when your ping hits it. A mark shows where it died.
- **Solves:** lonely repetition, for friends and gym members.
- **Core idea:** a ping reveals your rival as well as the walls.
- **Effort:** medium. You already record every tap, so the run can be replayed.
- **Risk:** the ghost gives away the safe route.
- **Cheap test:** show only the death mark first.

### G. Gym expedition (new)
- **Play:** A group's best run from each member each day adds to one shared weekly distance. The group travels along a map together.
- **Solves:** weaker players giving up on rankings.
- **Core idea:** weak. This is a social layer, not a change to play.
- **Effort:** medium.
- **Risk:** it feels empty in a small group.
- **Cheap test:** post the total by hand in the Facebook group for a week.

---

# Part 4. The best version of Levels

### Size and difficulty
- **Launch with 12 levels.** Add more only if people finish them.
- **Length:** 12 to 15 s for levels 1 to 3, 18 to 25 s for levels 4 to 8, and 25 to 35 s for levels 9 to 12.
- **Difficulty:** introduce one new thing, repeat it, then combine it. Follow each hard level with an easier one.
- **Target finish rate per attempt (my guess):** about 70% early, 40% in the middle and 20% at the end.
- **Never block anyone.** After five failures, offer to skip to the next level.
- **Start each level close to the action,** with no 8-second corridor.

### Stars

| System | Good | Bad | Verdict |
|---|---|---|---|
| Finish only | Very clear | No reason to replay | Use for star 1 |
| Score | Already exists | Unclear, and mostly measures distance | Reject |
| Insects eaten | Visible goal | Becomes a coin hunt | Reject as a star |
| **Number of taps** | Clear, and is the core tension | Needs careful targets | **Choose** |

**The rule:**
- **1 star:** reach the exit.
- **2 stars:** reach it within the silver tap target.
- **3 stars:** reach it within the gold tap target.

Set gold at about 10% above the best bot's tap count, and silver at about 35% above. Adjust both after watching real people.

**Important limit:** flat flight always needs about one tap per second. A flat level therefore tests only wasted taps. Use downhill caves and warm air to make tap counts a real choice.

### Insects
- **Effect:** eating one makes your **next tap free**. It isn't counted in Levels, and doesn't lower the multiplier in scored modes.
- **Position:** on the natural sinking line, never in a dangerous corner. This follows the coin study.
- **Visibility:** hidden until a ping hits them, then a faint glow remains so you can aim from memory.
- **Multiplier:** eating doesn't raise it.
- **Amount:** none in the first levels, then one to three per level.

### Five example levels

| Level | Cave | Teaches or tests |
|---|---|---|
| **1. First Echo** (12 s) | Wide and flat, with one low rock near the end | A tap gives height and light |
| **2. Let Go** (15 s) | Long downhill slope | Not tapping is a skill |
| **4. Snack** (18 s) | Three insects along the sinking line | An insect gives a free tap |
| **7. Warm Air** (22 s) | One rising column, then a rock just past it | Staying silent and remembering |
| **12. Lights Out** (32 s) | Downhill, column, insect, then a narrow exit | Everything together |

### Handmade or generated?
**Generate, then hand-pick.** Produce a few hundred seeds per recipe, such as "downhill, two rocks, wide". Let the fairness check and bots remove bad ones, then play the best 20 yourself. Build levels 1 and 2 by hand, because teaching needs exact placement.

---

# Part 5. Recommendation

| Rank | Item | Impact | Effort | When |
|---|---|---|---|---|
| 1 | A. Gentle start | High | Small to medium | **Before the gym launch** |
| 2 | B. Depth marks | Medium to high | Small | **Before the gym launch** |
| 3 | C. Levels, as a five-level test | High | Medium | Next |
| 4 | D. Warm air | High for skilled players | Medium | With Levels |
| 5 | E. Daily twist | Medium to high | Medium | After Levels |
| 6 | F. Echo rival | Medium | Medium | If challenge links get used |
| 7 | G. Gym expedition | Unknown | Medium | Only if the manual test works |

**Skip:** insects as plain coins, resetting streaks, a Christmas theme this year, and a large unlock system.

**Leave until you have real data:** more than 12 levels, unlockable bats, seasons, the mobile apps, and fine-tuning late difficulty.

### Five numbers to measure

| Number | Decision it drives | Starting line (my guess unless linked above) |
|---|---|---|
| New players who pass the first rock within 5 runs | Is the start fixed? | Below 60%: keep fixing it |
| Runs in a first session | Is "one more run" working? | Below 5: don't add content yet |
| First visits with at least 1 minute of play | Ready for portals? | CrazyGames cites 80%+ for top games |
| New players who return the next day | Is there a reason to return? | CrazyGames cites 10 to 15% for strong games |
| Level 1 starters who finish level 5 | Build more levels? | Below 40%: fix them, don't add more |

Be careful with small numbers. With 50 players, a result of 50% could really be anywhere from about 36% to 64%. Friends also return out of kindness, so watch strangers most closely.

### The one thing to do in the next two weeks

**Fix the first ten seconds, then silently watch five new people play, including your 70-year-old.** Don't explain anything. Count how many runs they need to pass the first rock, and note when they stop.

Every other idea here sits behind that first rock. The gym group will mostly give you one first impression, and today many of them could die several times in an empty corridor and leave without seeing your game. It is also the last cheap moment to change the rules, before real scores exist.
