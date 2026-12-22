<!-- ChatGPT's reply to Prompt 6, received 2026-12-22. Text unchanged; decorative image and icon links removed. -->

# **Echo Pup: should you add a power-up mode?**

My recommendation: test small, don't build the full mode yet

**I think the idea has potential, but your proposed version — collecting good and bad effects, including improved visibility — risks damaging the most interesting thing about Echo Pup.**

The problem is not power-ups themselves. It's that your game already has an unusual relationship between information and scoring:

- Tap: gain information and control, lose multiplier.
- Stay silent: preserve multiplier, lose information and control.
- Survive: balance those two competing needs.

That's the game. Almost everything you add should reinforce that decision, not provide a way around it.

My initial recommendation is to build a mode around **temporary changes to the rules of silence**, rather than a conventional power-up collection mode.

One important limitation: I opened [Echo Pup](https://echopup.pages.dev?utm_source=chatgpt.com), and could inspect its interface and instructions, but I couldn't interact with the live game or complete runs. I won't pretend I've playtested its handling or difficulty. The assessment below uses the game description, your numerical constraints and the accessible page. The page confirms the Endless/Daily structure and the tap-to-see, silence-to-score premise.&#x20;

Echo Pup

Also, your first priority is correct: fix the early deaths before introducing another mode. If half of 14 initial players don't get past the first few seconds, adding more systems risks making a weak first experience more complicated.

## **1. Does this idea strengthen or weaken the game?**

### **The central problem: visibility is not just a power**

Your proposed positive effect is seeing more of the cave.

But seeing more is already what the player buys with a tap. It's the fundamental currency of the game.

Suppose a player collects an effect that makes pings reach 800 units instead of 400, or makes the light last three seconds instead of 1.5.

At the current starting speed of 190 units/second:

|                                 | Normal | With proposed strong buff |
| ------------------------------- | ------ | ------------------------- |
| Ping range                      | 400    | 800                       |
| Light duration                  | 1.5 s  | 3 s                       |
| Distance flown during light     | 285    | 570                       |
| Distance covered per ping range | 400    | 800                       |

The player can suddenly fly much further with less need to tap.

That has three consequences:

1. They survive longer.
2. They tap less.
3. They earn more points because their multiplier remains higher.

The power-up rewards the player twice: it makes survival easier and improves scoring.

**That's dangerous because it makes the original mechanic temporarily irrelevant.**

There is a second problem. Your average real-run multiplier is only x1.3–x1.7. This suggests that players already find it difficult to maintain silence. If a power-up lets them maintain x5 much more easily, you risk making the ordinary game feel unnecessarily restrictive afterwards.

### **Does it reduce boredom?**

Potentially, but I would distinguish three problems:

- **Repetition:** the player understands the game and wants something new.
- **Mastery:** the player wants more difficult decisions.
- **Frustration:** the player hasn't yet understood how to survive.

Power-ups can address the first two. They are a poor solution to the third.

Your early data points more strongly towards a frustration/onboarding problem than a lack of variety.

### **Who benefits?**

| Player   | Likely effect                                                                                    |
| -------- | ------------------------------------------------------------------------------------------------ |
| Beginner | Can become easier, but additional effects create more things to understand.                      |
| Casual   | Interesting short-term variety, provided effects are obvious.                                    |
| Expert   | Potentially interesting if effects create new decisions rather than simply making flying easier. |

My prediction: conventional positive power-ups would appeal most to casual players initially, but could disappoint experts who enjoy mastering the silence mechanic.

### **Power-ups versus Levels**

Build Levels first

| Consideration               | Power-up mode   | 5 short caves with stars |
| --------------------------- | --------------- | ------------------------ |
| Helps beginners             | Indirectly      | Directly                 |
| Teaches core mechanic       | Not necessarily | Yes                      |
| Adds replayability          | Yes             | Yes                      |
| Adds development complexity | Medium–high     | Low–medium               |
| Balancing difficulty        | High            | Moderate                 |
| Competitive fairness        | Difficult       | Easier                   |
| Makes existing game clearer | No              | Yes                      |

I'd make five short caves, each teaching one thing:

1. **First Flight:** learn to tap to stay airborne.
2. **The Quiet:** learn to preserve multiplier.
3. **The Echo:** learn how long a ping remains useful.
4. **The Narrow Passage:** learn to plan around obstacles.
5. **The Long Silence:** combine everything.

Give each cave three stars:

- One for completing it.
- One for completing it under a target tap count.
- One for reaching a target score.

The important part is that the targets should encourage different approaches, not simply demand fewer taps every time.

For example, one cave could reward frequent safe pings, while another rewards a long silence.

This provides an achievable progression path and teaches players what makes the game interesting.

**My ordering: fix early deaths → build Levels → test the experimental pickup mode.**

## **2. Research: what other games teach us**

I looked at examples of power-ups, temporary changes in game rules, optional difficulty and risk/reward mechanics.

Here is what I consider useful evidence, and what is merely my interpretation.

### **Example A: Super Mario — power-ups should change the feel of play**

**Super Mario Galaxy**

Evidence: developer interview

Nintendo designers explained that Bee Mario and Boo Mario were introduced to vary the feel and tempo of ordinary play. Their temporary abilities changed how gravity and movement worked.&#x20;

Kotaku

**Lesson:** A power-up is more interesting when it changes how you approach the same basic activity.

For Echo Pup, that means changing the relationship between tapping, flying and seeing, rather than adding generic coins or shields.

### **Example B: Pac-Man — temporary power can reverse the relationship with danger**

**Pac-Man**

Evidence: creator interview and original manual

Creator Toru Iwatani explained that power pellets were introduced partly because constant pursuit would become unpleasant. The temporary reversal made the player the pursuer instead. The original Nintendo manual also explains how the weakened state ends and ghosts return to normal.&#x20;

openers.jp+1

**Lesson:** Temporary relief works particularly well when the game returns to its normal challenge afterwards.

For Echo Pup, a short period of altered sonar could work. Permanent or excessively long improved vision is much less interesting.

### **Example C: Celeste — optional challenges and assistance serve different players**

**Celeste**

Evidence: developer interview

Its creator discussed optional strawberries and harder B-sides as ways for players to choose additional challenges. Assist Mode provides the opposite direction: flexible adjustments for players who need them.&#x20;

VICE+1

**Lesson:** Don't assume every player wants the same difficulty or the same reward.

For Echo Pup, optional pickups that create a harder but more rewarding flight are potentially more interesting than automatic benefits.

### **Example D: Pac-Man's changing danger states**

Pac-Man's ghosts switch between different behavioural states. Players have to adapt as the threat changes, rather than relying on one permanent strategy.&#x20;

Understanding Pac-Man Ghost Behavior+1

**Lesson:** Changing the conditions of play can create variety without adding controls.

This is especially relevant because Echo Pup has only one button.

### **What the research does NOT establish**

There isn't good evidence from these examples that adding negative random pickups to a one-button game will improve retention.

Nor can these examples establish that a power-up mode will make Echo Pup commercially more successful.

My design conclusions below are hypotheses to test, not proven retention improvements.

## **3. Ten proposed effects**

I would avoid conventional power-ups as much as possible.

The following are designed around Echo Pup's existing numbers.

A note on the numbers: I assume that an effect can change flight physics and sonar parameters without changing the server's deterministic simulation. That is an implementation assumption, not something I have verified in your code.

### **Positive effects**

**1. Long Echo**

My favourite

Small

- Effect: sonar light lasts 2.1 seconds instead of 1.5.
- Duration: 4 seconds.
- Range stays at 400 units.
- Decision: players can choose a slightly longer silence after a ping.
- Fairness risk: moderately increases survival and multiplier.
- Effort: small, approximately one day.

**Why it works:** It improves the existing mechanic without removing the need to ping. The player still has to make the decision.

**2. Wide Echo**

Small

- Effect: ping range increases from 400 to 500 units.
- Duration: 4 seconds.
- Light fade remains 1.5 seconds.
- Decision: gives more advance information, but doesn't extend the time between pings.
- Fairness risk: could help players see future hazards too easily.
- Effort: small, approximately one day.

**Why it works:** The player sees farther ahead without receiving an enormous free survival window.

**3. Resonance**

Medium

- Effect: silence increases the multiplier 25% faster.
- Duration: 5 seconds.
- Tapping still reduces the multiplier normally.
- Decision: encourages players to attempt longer silent stretches.
- Fairness risk: disproportionately benefits skilled players who already survive without tapping.
- Effort: medium, approximately 2–3 days.

**Why it works:** It strengthens the original risk/reward mechanic rather than bypassing it.

### **Negative effects**

I would be careful here. Negative effects are not automatically interesting just because they make the game harder.

**4. Static**

Negative

Small

- Effect: ping range falls from 400 to 300 units.
- Duration: 3 seconds.
- Decision: players must ping more frequently or accept more uncertainty.
- Fairness risk: high if it arrives during a narrow obstacle sequence.
- Effort: small, approximately one day.

**My verdict:** Good thematic fit, but only if completely optional and avoidable.

**5. Tailwind**

Mixed

Small

- Effect: flight speed increases 15%.
- Duration: 3 seconds.
- Decision: cover more distance and earn more potential points, but react faster.
- Fairness risk: very high if obstacles appear too close together.
- Effort: small, approximately one day.

**My verdict:** Interesting for experts, frustrating for beginners. Test only after the core flight feels fair.

**6. Heavy Wing**

Negative

Small

- Effect: downward gravity increases 25%.
- Duration: 2.5 seconds.
- Decision: requires more frequent tapping to maintain altitude.
- Fairness risk: very high. Players have little time to react to an unexpectedly increased fall rate.
- Effort: small, approximately one day.

**My verdict:** Reject for the first version. It attacks the fundamental control loop in an unpleasant way.

### **Mixed and sonar-specific effects**

**7. Still Air**

Mixed

Medium

- Effect: downward gravity decreases 30%.
- Duration: 3 seconds.
- Decision: gives a brief opportunity to fly silently, but the bat becomes less responsive to gravity.
- Fairness risk: players might drift into the ceiling because they expect normal handling.
- Effort: medium, approximately 2 days.

**Why it's interesting:** It changes how the player uses the button. It is not simply a stronger sonar.

**8. Ghost Echo**

Sonar-specific

Medium

- Effect: the previous ping's outlines remain visible as faint afterimages for 1 additional second.
- Duration: 4 seconds.
- Decision: players can remember the previous cave layout for longer, but new obstacles still need fresh pings.
- Fairness risk: players may confuse old and new obstacle positions.
- Effort: medium, approximately 2–3 days.

**Why it's interesting:** It makes memory itself a gameplay resource. It fits the bat and sonar theme much better than a generic shield.

**9. Dead Air**

Sonar-specific

Medium

- Effect: the next tap does not reduce the multiplier.
- Duration: 5 seconds, or until used.
- Decision: players can deliberately save a ping for a dangerous section without sacrificing their accumulated multiplier.
- Fairness risk: can become a powerful scoring advantage if players hoard it.
- Effort: medium, approximately 2 days.

**Why it's interesting:** It directly challenges the tap-cost mechanic, but only once. The player must decide when the free ping is worth spending.

**10. False Echo**

Sonar-specific negative

Medium

- Effect: one false, clearly marked ghost outline appears alongside real sonar outlines.
- Duration: 3 seconds.
- Decision: players must distinguish a misleading echo from actual geometry.
- Fairness risk: very high. A false positive could cause a fatal reaction, while a false negative would be unacceptable.
- Effort: medium, approximately 3–4 days.

**My verdict:** Interesting conceptually, but too easy to make confusing and unfair. Reject for now.

### **My first three**

Test these first

1. **Long Echo** — safest test of a sonar improvement.
2. **Resonance** — tests whether players enjoy greater emphasis on silence.
3. **Ghost Echo** — tests a genuinely distinctive mechanic that belongs to Echo Pup.

I would reject Heavy Wing and False Echo outright for the first version. I would postpone Tailwind, Static and Still Air.

I would also postpone Dead Air until you know whether the game needs more strategic decisions or simply more variety.

## **4. Should negative pickups exist?**

My answer: **yes, but don't make them unavoidable surprises.**

There are three possible approaches.

| Approach         | What happens                                                     | My opinion            |
| ---------------- | ---------------------------------------------------------------- | --------------------- |
| Surprise penalty | Player collects something bad without knowing                    | Bad                   |
| Optional risk    | Player sees a dangerous object and chooses whether to collect it | Good                  |
| Reward for risk  | Player knowingly accepts a disadvantage for a bonus              | Potentially excellent |

The third approach is particularly interesting.

For example:

**Dark Crystal**

- Collect it and sonar range falls to 300 for 3 seconds.
- If you survive until the effect expires, receive a fixed 250-point bonus.
- If you die before it expires, receive no bonus.

This creates a deliberate decision:

"Can I survive with less information for three seconds in exchange for extra points?"

That is a real risk/reward mechanic.

However, don't introduce this alongside five other effects. It would be difficult to know which mechanic is responsible for a change in player behaviour.

My proposed rule:

- Good pickups: optional.
- Bad pickups: optional.
- Mixed pickups: optional.
- No forced negative pickups.
- No invisible negative effects.
- No effect that makes an otherwise unavoidable death possible.

A player should never feel that they died because the game secretly changed the rules.

## **5. Rules for the mode**

I'd give this mode its own leaderboard and keep Endless and Daily completely untouched.

My suggested name for now is **Echo Rush**.

### **A. How pickups appear in darkness**

Don't make pickups permanently visible.

That would contradict the idea of flying through darkness.

Instead:

- Pickups are visible when a sonar ping reaches them.
- They have a distinctive outline, different from rocks and walls.
- Their appearance includes a simple symbol.
- They remain physically present for a limited time or until collected.

For example:

# **◎**

**Long Echo**

Positive / ripple symbol

# **≋**

**Static**

Negative / broken-wave symbol

These are illustrative visual directions, not finished assets.

Don't depend on colour alone:

- Different silhouettes.
- Different symbols.
- Different outline patterns.
- Optional sound cues.
- Large enough to recognise on a phone.

Use colour-blind-friendly combinations, and test at actual mobile screen size.

### **B. Where they appear**

Never place pickups immediately next to dangerous obstacles.

My suggested placement constraints:

- At least 1.2 seconds of travel time from the pickup to the next deadly obstacle.
- At least 0.7 seconds of ping visibility before contact with every deadly obstacle, as you already require.
- Don't place a pickup where collecting it forces a player into a wall.
- Don't put two pickups so close together that their effects overlap unexpectedly.

At 190 units/second, 1.2 seconds is 228 units. At 270 units/second, it's 324 units.

This should be treated as a minimum design constraint, not a guarantee of safety: the bat's vertical position and movement also matter.

### **C. How frequently do pickups appear?**

I would start conservatively.

| Time into run    | Pickup frequency                      |
| ---------------- | ------------------------------------- |
| 0–10 seconds     | None                                  |
| 10–20 seconds    | First pickup                          |
| 20–40 seconds    | One or two                            |
| 40–60 seconds    | One or two                            |
| After 60 seconds | Approximately one every 12–18 seconds |

Maximum one active effect at a time.

I would not use random overlapping buffs. They make it harder to understand what happened and harder to balance.

### **D. Should effects stack?**

No.

Use a simple rule:

- One effect active at a time.
- Collecting another pickup while an effect is active is not allowed.
- No hidden timers.
- No combinations.

You can consider combinations later if the mode proves popular.

### **E. How do players know an effect is ending?**

Use three signals:

1. A small icon near the bat.
2. A visual change in the icon as the timer runs down.
3. A short fading animation during the final 0.5 seconds.

Avoid a large HUD that blocks the cave.

### **F. How do you keep scoring fair?**

This is important because your server replays every run.

I'd implement:

- Every run has a deterministic seed.
- Pickup positions and types derive from that seed.
- Every effect has deterministic timing and duration.
- The server replays pickup collection and all resulting state changes.
- Pickups do not directly award arbitrary multipliers.
- Separate leaderboard from Endless and Daily.
- Record pickup collection and effect duration in run telemetry.

One further recommendation: don't let random pickup combinations become the main determinant of leaderboard scores.

Players should be competing on their ability to fly, not their luck in receiving a particularly useful combination.

For the first test, use a fixed pickup sequence on a fixed test cave. Once you understand the effects, move to seeded variation.

**One critical scoring detail:** if an effect changes the multiplier, you need to decide whether that changes actual score or merely the way the multiplier grows. I would keep the x5 cap, preserve normal tap penalties and avoid any direct score multiplier bonus.

## **6. What a 60-second run could feel like**

Here is a hypothetical run using Long Echo, Resonance and Ghost Echo. This is a design illustration, not a simulation of the current game.

The player is reasonably competent, starts at 190 units/second and gradually approaches 220.

| Second | What happens                                                             |
| ------ | ------------------------------------------------------------------------ |
| 01     | Bat starts flying. Player taps. First sonar ping reveals the cave.       |
| 02     | Player sees a wide passage and lets the bat fall naturally.              |
| 03     | Another tap. A rock appears ahead.                                       |
| 04     | Player adjusts altitude with a tap.                                      |
| 05     | Silence. Multiplier begins building.                                     |
| 06     | Player flies through the gap.                                            |
| 07     | A tap reveals the next section.                                          |
| 08     | Player sees a relatively clear passage.                                  |
| 09     | Silence. Multiplier increases.                                           |
| 10     | Another tap. The cave starts getting narrower.                           |
| 11     | A Long Echo pickup becomes visible.                                      |
| 12     | Player collects Long Echo.                                               |
| 13     | A tap reveals the next section. Light now lasts longer.                  |
| 14     | Player uses the extra visibility to remain silent.                       |
| 15     | The longer echo reveals a rock earlier.                                  |
| 16     | Player taps to correct flight.                                           |
| 17     | Silence.                                                                 |
| 18     | A second tap reveals a gap.                                              |
| 19     | Player flies through it.                                                 |
| 20     | Long Echo expires. Normal sonar returns.                                 |
| 21     | A Ghost Echo pickup appears.                                             |
| 22     | Player collects Ghost Echo.                                              |
| 23     | A ping reveals a rock. Its outline remains faintly visible.              |
| 24     | Player remembers the obstacle's position and stays silent.               |
| 25     | A second ping reveals the next obstacle.                                 |
| 26     | The previous outline remains visible as a faint memory.                  |
| 27     | Player must distinguish old geometry from new geometry.                  |
| 28     | Player taps to adjust altitude.                                          |
| 29     | Silence.                                                                 |
| 30     | Ghost Echo expires.                                                      |
| 31     | The cave opens up. Player gets a longer silence.                         |
| 32     | Speed gradually increases.                                               |
| 33     | Player taps.                                                             |
| 34     | A narrow gap is visible ahead.                                           |
| 35     | Player taps again to correct altitude.                                   |
| 36     | Silence. Multiplier rises.                                               |
| 37     | A Resonance pickup appears.                                              |
| 38     | Player collects it.                                                      |
| 39     | A ping reveals a new obstacle.                                           |
| 40     | Player chooses silence rather than immediately pinging again.            |
| 41     | Resonance accelerates multiplier growth.                                 |
| 42     | Player flies through a clear passage.                                    |
| 43     | A tap reveals the next section.                                          |
| 44     | The player sees a dangerous rock and changes altitude.                   |
| 45     | Silence.                                                                 |
| 46     | Resonance expires.                                                       |
| 47     | Speed has increased again.                                               |
| 48     | A tap reveals a tighter passage.                                         |
| 49     | Player corrects altitude.                                                |
| 50     | Silence.                                                                 |
| 51     | Another ping reveals the next section.                                   |
| 52     | Player sees a rock and plans the route.                                  |
| 53     | Silence.                                                                 |
| 54     | Player gets through the gap.                                             |
| 55     | A tap reveals a new section.                                             |
| 56     | The bat is approaching the next obstacle.                                |
| 57     | Player taps to adjust.                                                   |
| 58     | Silence.                                                                 |
| 59     | Player sees the next obstacle with a ping.                               |
| 60     | Player survives and continues, or dies if the next manoeuvre goes wrong. |

### **What should this feel like?**

The important thing is that the player experiences three different variations:

- Long Echo: a little more information.
- Ghost Echo: better memory of previous information.
- Resonance: a different scoring opportunity.

But the player is still fundamentally playing Echo Pup.

They still have to decide when to tap.

If, during testing, players start ignoring taps because the pickups make them feel unnecessary, you've gone too far.

## **7. Names and genre terminology**

### **Five possible names**

**1. Echo Rush**

My choice

Short, understandable, energetic. Communicates a more arcade-oriented alternative to Endless and Daily.

**2. Echo Drift**

More atmospheric. Suggests flight and navigating by sound.

**3. Cave Chaos**

Communicates unpredictable arcade action, but loses some of the distinctive sonar identity.

**4. Echo Shift**

A good name if temporary changes to game rules become the central feature.

**5. Night Flight**

Accessible and atmospheric, but less distinctive.

I would choose **Echo Rush** for now. Don't spend much time branding a mode that hasn't passed testing.

### **What are these modes called in game design?**

Some useful terminology:

| Term               | Meaning                                          |
| ------------------ | ------------------------------------------------ |
| Power-up           | Temporary improvement to a player's abilities.   |
| Debuff             | Temporary negative effect.                       |
| Pickup             | An object collected during gameplay.             |
| Collectible        | An object gathered for points or progression.    |
| Risk/reward        | Accepting a disadvantage for a possible benefit. |
| Modifier           | A rule that changes how gameplay works.          |
| Mutator            | A temporary or global gameplay rule change.      |
| Roguelite modifier | An effect that changes the conditions of a run.  |
| Buff               | Positive change to player capabilities.          |

For Echo Pup, I would describe this as an **arcade mode with temporary gameplay modifiers and optional pickups**.

I wouldn't market it as a roguelite. That suggests more progression and interconnected systems than you actually need.

## **8. Final recommendation and cheapest test**

Test small

I would not build the complete power-up mode now.

I'd do the following:

1. Fix the first 5–10 seconds of the main game.
2. Build five short Levels.
3. Prototype three pickups in a separate test mode.
4. Only build a full Echo Rush mode if the prototype produces noticeably better player behaviour.

### **Cheapest test with 5–10 friends**

You don't need a complete mode, leaderboard or elaborate graphics.

Build one fixed 60-second test cave containing:

- Two Long Echo pickups.
- One Ghost Echo pickup.
- One Resonance pickup.
- No negative pickups.
- No stacking.
- Normal Echo Pup scoring and flight physics.

Make two versions of the same cave:

**Version A:** Normal Echo Pup.

**Version B:** Echo Pup with the three pickups.

Give each person both versions. Alternate which version they play first, so that everyone doesn't learn the cave on A before playing B.

Ask them to play each version three times.

Afterwards, ask just three questions:

1. Which version was more enjoyable?
2. Did any pickup make the game feel too easy or unfair?
3. Did you still feel that every tap had a cost?

Don't explain what you're testing beforehand. Watch their behaviour.

### **Three numbers to measure**

These are proposed decision thresholds, not established industry benchmarks.

| Metric                     | What I'd measure                                              | Stop condition                                                                             |
| -------------------------- | ------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Run duration               | Median survival time in B versus A                            | B improves by less than 15%, with no other clear benefit                                   |
| Repeat play                | Percentage voluntarily playing another run                    | Fewer than 50% want another pickup-mode run                                                |
| Core mechanic preservation | Percentage who still deliberately balance tapping and silence | More than 30% say the pickups make tapping unnecessary or the original mechanic irrelevant |

I'd also log:

- Pickup collection rate.
- Taps per second.
- Average multiplier.
- Deaths within three seconds of an effect activating.
- Whether players can correctly identify active effects.

With only 5–10 people, don't pretend these numbers prove retention or market demand. They're useful for finding obvious design failures.

### **My biggest warning**

Your existing average multiplier is x1.3–x1.7, despite a maximum of x5.

That tells me the tension between survival and scoring is already difficult to manage.

I would not make it easier to reach x5 through power-ups. I'd make the player experience more interesting decisions about whether to risk maintaining a higher multiplier.

There's a meaningful difference.

A power-up that says:

*You can now see twice as far.*

is mostly a convenience.

A power-up that says:

*You can remember the last ping for longer, but you still have to decide when to ping again.*

is a game mechanic.

The second is much more interesting for Echo Pup.

## **Final verdict**

**What I would actually build**

1. **Fix the first few seconds.**

   Get new players surviving long enough to understand the game.
2. **Build the five short Levels.**

   Give players a reason to learn and improve.
3. **Prototype Long Echo, Ghost Echo and Resonance.**

   Test whether changing information and silence creates interesting decisions.
4. **Only then consider Echo Rush.**

   Separate leaderboard, deterministic effects and no changes to Endless or Daily.

**One final design opinion:** I would seriously consider making the most interesting pickups neither good nor bad. Make them *different*.

An effect that helps you see more but makes your flight harder, or one that makes silence more rewarding but doesn't improve survival, creates an actual choice.

A conventional power-up makes the player stronger.

A good Echo Pup modifier makes the player reconsider how they fly.

That's the direction I'd pursue.

### **Research links**

For convenience, these are the most useful references from the research:

1. [Nintendo designers on creating Mario power-ups](https://kotaku.com/when-we-show-a-power-up-to-mr-miyamoto-we-get-a-bit-n-5861970?utm_source=chatgpt.com) — developer explanation of changing gameplay tempo.
2. [Pac-Man creator Toru Iwatani interview](https://openers.jp/en/design/design_features/4CoXi?utm_source=chatgpt.com) — why temporary power reversals were introduced.
3. [Nintendo's original Pac-Man manual](https://www.nintendo.co.jp/clv/manuals/en/pdf/CLV-P-NABME_en.pdf?utm_source=chatgpt.com#page=6) — power-up duration and warning behaviour.
4. [Celeste creator Matt Thorson on difficulty and optional challenges](https://www.vice.com/en/article/celeste-difficulty-assist-mode/?utm_source=chatgpt.com) — supporting different skill levels.
5. [The New Normal: indie developers and flexible difficulty](https://filmstories.co.uk/features/the-new-normal-the-indie-developers-changing-our-conceptions-of-difficulty/?utm_source=chatgpt.com) — optional challenge and assistance design.
6. [Understanding Pac-Man ghost behaviour](https://gameinternals.com/post/2072558330?utm_source=chatgpt.com) — changing gameplay states and deterministic behaviour.

**Bottom line: build Levels first. Test three carefully chosen modifiers afterwards. Don't build a conventional good/bad power-up system yet.**
