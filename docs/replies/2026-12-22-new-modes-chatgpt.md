<!-- chatgpt reply to Prompt 5 (docs/review-prompts.md), pasted by the owner on 2026-12-22, kept word for word. Our checks: docs/new-modes-review.md -->

# **Echo Pup: retention and game design review**

**My overall verdict: Don't build a large progression system yet. Build a small amount of structured variety around the mechanic you already have.**

The central idea of Echo Pup is stronger than a conventional one-button flying game: the player has to choose between seeing and scoring. That is a genuine gameplay decision, not just a control scheme.

However, there is a serious weakness: the player can understand the entire game in a few seconds. After that, the only thing that changes is how well they execute the same action.

That is where your boredom concern is justified.

My recommendation is to develop three distinct reasons to play:

1. **Endless:** improve your personal best.
2. **Daily:** solve a different shared challenge.
3. **Levels:** learn to master increasingly demanding situations.

These should reinforce each other rather than compete for attention.

## **A note on playing the game**

I opened [Echo Pup](https://echopup.pages.dev/?utm_source=chatgpt.com) and could inspect its interface, instructions and available modes. I could not physically operate the game or reliably test its physics on a phone and computer in this session. I won't pretend that I completed playtests.

The assessment below uses your mechanics, simulated score distribution and the accessible game interface. Where I make assumptions about actual gameplay, I identify them.

# **Part 1. Assessment of your three ideas**

## **1. Levels with fixed caves and stars**

Strongest idea

This is the best of your three ideas, provided you design levels around the central mechanic rather than simply making progressively harder obstacle courses.

**Does it fit the tension?**

Very well. In fact, levels can make the tension more meaningful.

In Endless, the player is trying to survive and maximize a score. In Levels, the player can have a more specific objective:

- Can you finish without wasting too many pings?
- Can you maintain a high multiplier?
- Can you navigate a difficult section with limited visibility?
- Can you finish while collecting optional rewards?

This turns silence from a scoring optimization into a skill the player actively learns.

**Strongest version**

A series of short, handcrafted cave challenges. Each introduces one interesting situation, and subsequent levels combine previously learned situations.

For example:

- Level 1: Learn to fly through a simple cave.
- Level 2: Learn to use pings sparingly.
- Level 3: Navigate a narrow passage.
- Level 4: Decide whether to take a risky route for a bonus.
- Level 5: Complete a longer sequence with limited opportunities to recover.

Each level awards up to three stars.

**Biggest risk**

You accidentally create a conventional mobile level game with a weak underlying mechanic.

If the levels are simply increasingly narrow caves, the player will experience the same gameplay with less freedom.

Another risk is that stars become an excuse to grind. If a level requires an almost perfect run to obtain three stars, players will repeat it until frustrated.

**Does it fix boredom?**

Partially, and more effectively than cosmetic additions.

It creates new objectives, a sense of progression and a reason to return. But handcrafted levels are finite content. They don't solve long-term repetition by themselves.

My recommendation: start with 15 levels, not 100.

## **2. Insects to eat**

Good idea, with one important condition

This could be the most interesting extension of your existing mechanic.

But I would not implement insects as ordinary coins.

**Does it fit the tension?**

Yes, if insects create decisions about visibility and risk.

Imagine seeing a faint insect silhouette in the cave. You can fly toward it, but you need to ping to understand its exact position. That ping reduces your multiplier.

Now you have a real decision:

- Preserve your multiplier.
- Spend a ping to locate the insect.
- Risk flying toward something you cannot properly see.
- Collect a bonus if successful.

That is excellent thematic integration.

**Strongest version**

Insects are optional targets that interact with sonar.

Some are visible only when illuminated by a ping. Others can be detected as faint sounds or silhouettes but require a ping to reveal their exact position.

Give them a modest score bonus or use them as a secondary objective in Levels.

I would initially avoid making them mandatory.

**Biggest risk**

They undermine the fundamental scoring system.

Your current game has a very clear economic relationship:

- More taps = more control and visibility.
- Fewer taps = more points.

If collecting insects provides enough points to compensate for tapping, players may discover that constant tapping is optimal.

Then your defining mechanic disappears.

You must also avoid turning the game into a generic coin-collecting experience.

**Does it fix boredom?**

It adds moment-to-moment variety, which is valuable. It does not create much long-term progression on its own.

It is a good second development, after testing Levels.

## **3. Themes and seasons**

Low gameplay impact

**Does it fit the tension?**

It doesn't really interact with the tension, but it doesn't need to.

A Christmas cave could change the atmosphere while leaving the actual gameplay identical.

**Strongest version**

Use themes to change the visual presentation of the cave, not the physics.

Examples:

- Winter: icy cave walls, snow-like particles, colder sonar effects.
- Bioluminescent: glowing organisms revealed by sonar.
- Ancient cave: fossils, unusual rock formations.
- Deep cave: more pronounced darkness and atmospheric sound.

A good theme should make the same mechanic feel different without making the game harder to read.

**Biggest risk**

You spend development time creating visual assets and effects that players appreciate for 30 seconds.

Seasons also create an ongoing content expectation. If you introduce a Christmas event, some players will expect a Valentine's event, Easter event, summer event and so on.

For a solo developer, this can become an unnecessary content treadmill.

**Does it fix boredom?**

Very little. It helps presentation, not gameplay depth.

I would implement themes as inexpensive cosmetic variations once the core retention loop works.

## **Is the cave actually the problem?**

I think your diagnosis is incomplete.

There are at least four different kinds of boredom, and they need different solutions.

| Problem               | What the player experiences           | Best solution                             |
| --------------------- | ------------------------------------- | ----------------------------------------- |
| Visual repetition     | Every run looks similar               | Themes, cave features, visual variety     |
| Mechanical repetition | Every run requires the same decisions | New situations, insects, level objectives |
| Lack of progression   | Nothing changes after playing         | Stars, milestones, mastery                |
| Lack of motivation    | No reason to open the game tomorrow   | Daily challenge, social competition       |

I suspect the most important problem is the combination of mechanical repetition and lack of visible progression.

There is an important distinction:

**Random caves are not necessarily interesting caves.**

Random generation can produce different geometry without producing different gameplay.

A cave with a different arrangement of rocks might still demand exactly the same decisions as the previous cave.

What you need is not necessarily more cave shapes. You need more situations that change the player's decisions.

There is also a fifth possible problem: difficulty calibration.

Your simulated beginner score of 58 versus skilled score of 728 suggests a substantial skill gap. That is not inherently bad, but it raises questions:

- Does a beginner understand why they died?
- Can they survive long enough to experience the multiplier?
- Does a casual player have a believable next milestone?
- Does an experienced player have something to master beyond surviving longer?

If beginners die before understanding the silence mechanic, additional progression won't rescue them.

**My hypothesis:** Your biggest retention opportunity is to make the player understand how they are improving, not merely give them more things to collect.

# **Part 2. What research tells us about arcade-game retention**

There is no strong published study that directly answers: "What makes a one-button browser game with sonar mechanics retain players for weeks?"

We have to combine research on game motivation, mobile retention benchmarks, developer experience and examples from successful games.

I will distinguish three types of conclusions:

-

  Evidence

  &#x20;Research, published data or documented game results.


-

  Expert opinion

  &#x20;Developer interviews, post-mortems and professional design analysis.


-

  My hypothesis

  &#x20;My interpretation of what will work for Echo Pup.



## **2.1 Short-term retention: why play one more time?**

The most important factors are:

| Factor                 | Why it works                                        | Echo Pup application                            |
| ---------------------- | --------------------------------------------------- | ----------------------------------------------- |
| Instant restart        | No interruption between failure and another attempt | Keep retry extremely fast                       |
| Clear improvement      | The player believes they can do better              | Show best score and previous-run comparison     |
| Understandable failure | The player knows what went wrong                    | Show where they died and how long they survived |
| Skill expression       | Success feels earned                                | Reward controlled silence and efficient pings   |
| Near achievement       | The next attempt feels achievable                   | Show a reachable personal milestone             |

**Evidence — Flappy Bird**

Flappy Bird is a useful comparison, although it is not a blueprint.

Research and commentary about its gameplay identify several characteristics: simple controls, clear feedback, short attempts, immediate restarts and a difficult but understandable challenge.

Sources: [The Conversation: Flappy Bird and optimal gameplay](https://theconversation.com/flappy-bird-and-the-eight-secrets-to-optimal-gameplay-25603?utm_source=chatgpt.com) · [The Guardian: Why casual games are compelling](https://www.theguardian.com/technology/2014/may/21/candy-crush-angry-birds-psychology-compulsive-casual-games-mobile-flappy-birds?utm_source=chatgpt.com).

One particularly interesting detail: its creator explained that he increased the difficulty as he became better at playing his own game. [Dong Nguyen's Gamelab interview](https://toucharcade.com/2014/07/21/flappy-bird-developer-gamelab-2014-interview/?utm_source=chatgpt.com).

**Expert opinion:** This demonstrates an important risk for solo developers: you can accidentally calibrate a game for your own skill level rather than the intended audience.

**My hypothesis:** Echo Pup needs to make the first 30 seconds satisfying before you add more content.

I would specifically investigate whether a beginner understands the ping/multiplier trade-off before dying.

## **2.2 Medium-term retention: why come back tomorrow?**

This is where Daily becomes important.

There are three particularly relevant mechanisms.

### **A. Daily challenges**

[Automate a Wordle competition for your friends | Zapier](https://images.openai.com/static-rsc-4/E0pUN9yY5zXpXRNTneYdHBk7g-aF1O43Hep49x2WEJEY1QdfYc-4o1oPsPsA9aD3LHzOCjSiTQAXswPUTFy_dzTw5MIErjR2qwa2gg4-wS5ms1d6LE_FS2vl7zDFh1568fCLLCGGDzhbp39RgquY-02yx46whUZsT-JugImNpXg?purpose=inline)

[Duolingo Review: How Far Can You Really Get For Free? — Sololingual](https://images.openai.com/static-rsc-4/6IODz3IrPyRpI5odrXJILaDtK9M_lmKQv-YmqSyg5qFQy6YdAdrGzUhDPVZ-MFMce2Qh22bhCWZyROPh7sfAqkZ0c3Epu594wIYSHcVxN4N16qq6P96KILbWTUzaNxk32h20o7bHIVvBCgMMWVZahYcwE0hYGl6VBjKGYpHCGGI?purpose=inline)

[Andrés Carlos | Frontend & Full Stack Developer GIS](https://images.openai.com/static-rsc-4/tADZbJhtrFcc4Fxi5wqEcxz2ateH8yMXnZpvRAkb8w1aezB5hzKqeDmHOAYTBpQ1ekOODy7T6FpY8iJY_sLl1wOdz7wRjGFDvSone-Mhq8onzQVGwjE1C91QGSiwFYa8D1CWH9McPaXArYZ0R-TmIEGJbvY_RfBTuaC0-zMunk0?purpose=inline)

7

**Evidence:** The design analysis of Wordle identifies three particularly useful features:

- One shared challenge per day.
- A personal performance history.
- A streak that gives the player a reason to maintain a routine.

The short daily session is also an advantage: players can complete their task without committing to a long play session.

Source: [Game Developer: Lessons from Wordle's daily-game design](https://www.gamedeveloper.com/design/the-rise-of-once-a-day-games-lessons-learned-from-wordle-s-legacy?utm_source=chatgpt.com).

Tufts also discusses how Wordle creates a small, bounded daily activity that fits into people's routines. [Tufts: What Our Brains Do When We Play Wordle](https://now.tufts.edu/articles/what-our-brains-do-when-we-play-wordle?utm_source=chatgpt.com).

**My hypothesis for Echo Pup:** Daily is potentially more valuable than Levels for getting people to return tomorrow.

You already have the infrastructure. Use it.

However, don't assume that a shared cave automatically makes the challenge interesting. It needs a meaningful result that players can compare.

I would show:

- Your score.
- Your longest silence.
- Your rank among friends or group members.
- How many attempts you needed to reach your best result.

### **B. Streaks**

Use carefully

Streaks can help establish a habit, but they are not a substitute for an enjoyable game.

A streak can also turn a relaxing game into an obligation.

For Echo Pup, I would implement a personal Daily participation history, but not a punitive streak system.

For example:

- Played 3 days this week.
- Personal best: 420.
- Daily challenges completed: 12.

Do not make someone feel that missing Tuesday means losing everything they achieved over the previous month.

**Evidence limitation:** There is evidence that gamification and rewards can increase engagement in some settings, but that does not prove that streaks improve retention for small arcade games.

A study of 18,952 users in a gamified research app found that game rewards increased engagement beyond the underlying task rewards. It also found that the effect depends on context and proximity to rewards.

Source: [Journal of Marketing Research: Gamification and engagement](https://journals.sagepub.com/doi/10.1177/00222437241275927?utm_source=chatgpt.com).

### **C. Social competition**

Your private group leaderboards are a good foundation.

However, raw scores alone are not necessarily the most interesting social mechanic.

Consider the difference:

- "I scored 350."
- "I beat your score by 18."
- "You lasted 4 seconds longer than me."
- "I achieved the longest silence in our gym this week."

The latter results give players something to talk about.

**My hypothesis:** Small, identifiable social groups are more promising for Echo Pup than a global leaderboard.

A global leaderboard is dominated by the best players. A gym leaderboard can create rivalries between people who know each other.

## **2.3 Long-term retention: why play after several weeks?**

This is the hardest problem.

For a small arcade game, I would focus on four mechanisms.

### **A. Mastery and progression**

[Rovio Classics: AB | mmgameshop is a platform dedicated to young gamers, offering a large number of resources for the latest and most popular games. In addition to this, we offer comprehensive gaming tips to help you overcome any challenges you may encounter. Our mission is to provide every user with the most useful gaming information to ensure an unforgettable gaming experience for all!](https://images.openai.com/static-rsc-4/odYhu4M3OFsvrlfTUv8C4E9-abPXqofTR-tX4tfqUYVN-TlXi9VtFBKHepu92S8h6_YORCkybdtXNd5kdL9nErHFm6ShAiAHgLCWjeA4r76zMbmpRtcogG38bVYq82e4b9wtYgM8WaQv44tN-sypiB076gHZJM9dZUKT4XetSnk?purpose=inline)

[mmgameshop.com](https://www.mmgameshop.com/game/rovio_classics_ab.html?utm_source=chatgpt.com)

**Evidence / developer experience:** Rovio's development discussion of Angry Birds describes how three-star ratings created reasons to replay existing levels.

More importantly, they introduced star-gated bonus levels. Players had a reason to improve previous performances, rather than simply consume new levels.

Source: [Game Developer: How Angry Birds 2 multiplied revenues](https://www.gamedeveloper.com/design/how-angry-birds-2-multiplied-revenues-in-a-year?utm_source=chatgpt.com).

There is an important lesson here:

The value of stars isn't the stars themselves. It is the mastery objective and what the player can do with the result.

For Echo Pup, I would not immediately lock levels behind perfect completion. Let players progress by finishing levels, and use stars to indicate mastery.

### **B. Collectibles and unlockable characters**

[Super Mario Run, análisis y opiniones del juego para Android | Reseñas 3DJuegos](https://images.openai.com/static-rsc-4/v8dZnXx7F2e9wWc4729ESfRpC04-le3R6BoYIu8IukyiBvcivIsdXGMpqrOBsXw0XD1YGkqFv3HJjxyhWXAbxYE57Fg4XR8Qn0db8MBoNZ6VhlCXk97BaYtTxcxE3qDkB2-Svvjp_ijhqqzGcxZvvuHn8Adrs2I8pTWGtd6Jn7w?purpose=inline)

[3djuegos.com](https://www.3djuegos.com/juegos/super-mario-run/analisis/correr-saltar-y-disfrutar-170328-7947?utm_source=chatgpt.com)

Nintendo's Super Mario Run combines one-handed controls with several progression systems:

- Short courses.
- Different challenges.
- Collectible items.
- Unlockable characters with different abilities.
- A kingdom that grows as players collect resources.

Its Remix 10 mode combines short sections into a sequence and adds collectible medals. [Nintendo's official game description](https://supermariorun.com/?utm_source=chatgpt.com).

This is a useful example because it demonstrates how a simple control scheme can support multiple modes.

But don't copy its complexity.

**My hypothesis:** Cosmetic bat variants could eventually give Echo Pup a modest collection goal. However, unlockable characters with different flight physics would be a bad fit for your existing competitive modes.

They would also create a balance problem.

Keep cosmetics separate from gameplay performance.

### **C. Missions**

Missions provide temporary goals inside an otherwise repetitive game.

Examples:

- Complete a run with at least 20 seconds of total silence.
- Finish a cave with fewer than 12 pings.
- Achieve a multiplier of x4.
- Collect three insects.
- Beat your personal best.

They can make players experiment with different strategies.

**Expert opinion:** Missions are particularly attractive for games with limited content because they reuse existing mechanics.

**My hypothesis:** This is a better investment than building dozens of new obstacle types.

### **D. Ghosts and asynchronous competition**

[Phantom Spark – Switch Review](https://images.openai.com/static-rsc-4/zLnuTkBhFFpHBYl-Dwvp4HF7qfmWGsKuumsDTSyRX01l5sUMYCpjiGFjh0nAO_veXY5eZ2C6B3427kUt1s8PUx-IBW_JejcPVuRnTfWpU4iCDx5lDCj7vtHnHWmvwpA-Z94bcxmmVN-UlpbaIwuPF5q6X6S0-SK9gXBSTtSsP48?purpose=inline)

[thumbculture.co.uk](https://www.thumbculture.co.uk/phantom-spark-switch-review?utm_source=chatgpt.com)

This is an idea I think you should seriously consider.

Imagine playing the Daily cave against a translucent ghost of your friend's previous run.

You see where they were at the same moment in the cave.

You can try to:

- Stay ahead of them.
- Match their silence.
- Beat their final distance.
- Take a different approach through a difficult section.

No simultaneous multiplayer is required.

**My hypothesis:** Ghosts could create more replayability than a large collection of cosmetic items.

However, this is a design hypothesis, not a proven retention improvement for Echo Pup. There is little directly comparable public evidence for this exact mechanic.

You need to test whether players actually enjoy watching and competing against a ghost.

## **2.4 What the retention numbers tell us**

There is a useful warning in mobile-game analytics.



Evidence

&#x20;GameAnalytics published benchmarks based on thousands of mobile-game projects.



Its Q1 2024 global median retention figures were:

# **22.91%**

**Day 1**

Returned next day

# **4.20%**

**Day 7**

Returned on day 7

# **0.85%**

**Day 28**

Returned on day 28

Source: [GameAnalytics Q1 2024 Mobile Gaming Benchmarks](https://investgame.net/wp-content/uploads/2024/06/gameanalytics-q1-2024-mobile-games-benchmarks.pdf?utm_source=chatgpt.com#page=5).

The 2025 report also highlights that arcade games can perform relatively well on Day 1 while struggling to sustain engagement over longer periods. [GameAnalytics 2025 Mobile Gaming Benchmarks](https://www.gameanalytics.com/reports/2025-mobile-gaming-benchmarks?hss_channel=tw-153729505\&utm_source=chatgpt.com).

Important qualifications:

- These are mobile-game figures, not browser-game benchmarks.
- They cover many types of games, not just one-button games.
- They are not targets you should blindly apply to a small game.
- Your initial sample will be too small to draw strong conclusions from tiny percentage differences.

The takeaway is not that Echo Pup should aim for 23% D1.

The takeaway is that attracting a first session and giving somebody a reason to return weeks later are different design problems.

## **2.5 What I would avoid**

| Mechanic                       | My assessment | Reason                                        |
| ------------------------------ | ------------- | --------------------------------------------- |
| Punishing daily streaks        | Avoid         | Turns a casual game into an obligation        |
| Energy systems                 | Avoid         | Directly conflicts with instant retry         |
| Lives and waiting timers       | Avoid         | Removes your strongest convenience            |
| Paid continues                 | Avoid         | Undermines the fairness of competitive scores |
| Random loot boxes              | Avoid         | Adds complexity without improving the core    |
| Excessive notifications        | Avoid         | Annoys people who just wanted a short game    |
| Endless daily missions         | Avoid         | Creates a chore list                          |
| Unlockable gameplay advantages | Avoid         | Breaks competitive fairness                   |

One particularly important principle: don't confuse engagement with time spent.

If somebody enjoys three five-minute sessions per week, that may be a better outcome than forcing them to open the game every day.

# **Part 3. Seven developments I would consider**

Here are the seven directions I would seriously evaluate. These are not seven things I recommend building simultaneously.

## **1. Levels: The Echo Trials**

Highest priority

[Sound Shapes official promotional image - MobyGames](https://images.openai.com/static-rsc-4/CQdVQM1qntCiOlOK2FbsrW8MCqWr2AWsX2aih576jsvkJzTQbMfJQXLP5W6d24aWicWPZq3MMdKF7n_S7qrq4CbO4rfK3ymvMrOqzAzDgqWIdeK_j-t1nx2bhViA2XTpnDVs487c-wCqSMnmIUWYjvj4XTWvbSuG2-GfSaVaX6o?purpose=inline)

[mobygames.com](https://www.mobygames.com/game/58929/sound-shapes/promo/group-11186/image-127009/?utm_source=chatgpt.com)

**How it plays:** A collection of handcrafted, short cave challenges, each with a specific objective. Players complete the cave and earn up to three stars based on their performance. New levels gradually introduce more complicated obstacle arrangements, insects and silence decisions.

**Boredom addressed:** Mechanical repetition and lack of visible progress. Particularly useful for beginners and casual players who need achievable goals.

**Use of the core mechanic:** Every level introduces a different reason to decide when to ping and when to remain silent.

**Effort:** Medium initially; large if you build many levels.

**Main risk:** You create content faster than you can test and balance it.

**Cheapest test:** Make five levels and put them in front of ten players. Observe whether they want to replay for additional stars without being asked.

## **2. Insects: Risk and reward**

[كهف مظلم يوجد داخله حشرات - بيكاسو الخليج | Gulf Picasso](https://images.openai.com/static-rsc-4/pOhrWZGr_56xArn-oEVvaNyKmvp9wkzklxUxcNUCe0en0zDd3d0uLiMMEvcx4CA2ZhRvBN8JayMVmq6kYogXM0nmfRmJIfL1rk0z5lsnFbm4CWAT19dVfbnuaFmlqS9TmbRQcSmTjySAbiaOM8G3h-Gnwx_zzVZe7YtsNBixJAo?purpose=inline)

[gulfpicasso.com](https://www.gulfpicasso.com/text-to-image/gallery/aeef5a4e-d5c4-4e7b-95cc-81b18e1398c3?utm_source=chatgpt.com)

**How it plays:** Insects appear at different heights and distances. Some are visible only when illuminated by sonar. Players can choose whether to spend a ping to locate them or attempt to collect them using their existing knowledge of the cave.

**Boredom addressed:** Mechanical repetition, particularly for experienced players.

**Use of the core mechanic:** Insects create a direct trade-off between visibility, control, risk and reward.

**Effort:** Medium.

**Main risk:** Players discover that collecting insects by constantly pinging produces more points than staying silent.

**Cheapest test:** Add three insect placements to a test cave. Compare the behaviour of players with and without insects, especially their ping frequency and survival.

## **3. Ghost challenges: Beat your friend**

Potentially very high value

[Plugin Overview | Ghost Replay Plugin](https://images.openai.com/static-rsc-4/gLSgcGuRIf-T5GhMa1vuUGb0qN_sjKa20q9fslhUmnzJonufjvnES_o1qB97vwRUymdSJj5aFIqxkYgT7hu_Hlx1_guBAQQAQunUa_wigyBZn7DGzV-TX0e5FfGVJiqZ7eCfdTwFiLFIxGwk9Jxq0r8JbuHEvT7vWmefqzL0bNk?purpose=inline)

[tentotentoten.github.io](https://tentotentoten.github.io/GhostReplay_Docs/1.%20Features/1.%20Plugin%20Overview/?utm_source=chatgpt.com)

**How it plays:** A player can challenge a friend to beat their Daily or Endless result. The opponent's bat appears as a translucent ghost, showing their position in the cave at the corresponding time. Players compete asynchronously, without needing to play simultaneously.

**Boredom addressed:** Lack of social motivation and reasons to replay.

**Use of the core mechanic:** You can see when your opponent pings, how long they stay silent and where they take risks.

**Effort:** Medium to large, depending on how much replay information your server already stores.

**Main risk:** Ghosts are distracting, or players cannot meaningfully compare two runs if their paths and cave geometry differ.

**Cheapest test:** Start with Daily only, where everyone shares the same deterministic cave. Show a simple recorded ghost trajectory rather than implementing a complete replay system.

## **4. Daily missions**

**How it plays:** Each day, players receive one small additional objective alongside the normal Daily score challenge. Examples include reaching x4 multiplier, surviving with fewer than ten pings, or collecting two insects.

**Boredom addressed:** Players who have exhausted the simple goal of beating yesterday's score.

**Use of the core mechanic:** Missions encourage alternative ways of managing silence and sonar.

**Effort:** Small to medium.

**Main risk:** Missions become repetitive chores or reward an uninteresting play style.

**Cheapest test:** Display one manually selected daily mission for seven days. Measure how many people attempt it and how many complete it.

## **5. Milestones and personal mastery**

**How it plays:** The game tracks milestones such as longest silence, highest multiplier, longest survival and most efficient run. A small progress screen shows personal records and improvements over time.

**Boredom addressed:** Lack of visible improvement, especially among players who will never top the leaderboard.

**Use of the core mechanic:** Progress is measured through mastery of the actual ping/silence system.

**Effort:** Small.

**Main risk:** Players ignore the statistics because they are not meaningful or clearly explained.

**Cheapest test:** Add three personal records to the results screen and see whether people interact with them or voluntarily replay to improve them.

## **6. Bat collection and cosmetic unlocks**

**How it plays:** Players earn non-purchasable cosmetic bat appearances by reaching gameplay milestones. Examples include a pale cave bat, a spotted bat or a bioluminescent bat. These appearances do not change physics, collision or visibility in competitive modes.

**Boredom addressed:** Long-term collection goals, primarily for players who enjoy completion.

**Use of the core mechanic:** Unlock requirements can reward long silences, efficient pings and level mastery.

**Effort:** Small to medium.

**Main risk:** You build a collection system that takes more time to develop than the game deserves.

**Cheapest test:** Add three cosmetic unlocks with milestone requirements. No collection screen or elaborate inventory system initially.

## **7. Seasonal cave variations**

**How it plays:** The daily cave receives a visual theme for a limited period. A winter cave might have icy formations and snow-like particles; a bioluminescent cave could have glowing organisms revealed by sonar. The underlying collision geometry and scoring rules remain unchanged.

**Boredom addressed:** Visual repetition and occasional reasons to revisit.

**Use of the core mechanic:** Themes enhance the reveal-and-darkness experience.

**Effort:** Small if done with procedural visual variations; medium if you create substantial new effects.

**Main risk:** Cosmetic variety gets mistaken for gameplay variety.

**Cheapest test:** Make one alternative cave palette and particle effect. Ask players whether it meaningfully changes their experience.

# **Part 4. Designing Levels properly**

This is where I would spend most of the initial development effort.

## **4.1 How many levels?**

My recommendation: 15 levels

I would launch with three groups of five.

| Group      | Levels | Approximate duration | Purpose                       |
| ---------- | ------ | -------------------- | ----------------------------- |
| Learning   | 1–5    | 15–25 seconds        | Understand the mechanic       |
| Developing | 6–10   | 25–35 seconds        | Learn to manage pings         |
| Mastery    | 11–15  | 30–45 seconds        | Combine skills under pressure |

These are target durations, not guaranteed times. A failed attempt might last only a few seconds.

I would avoid levels longer than 45 seconds initially.

Why?

Because your game is built around short attempts. A 90-second level with a difficult final section could make failure feel much more expensive than failure in Endless.

Also, the levels should be short enough that replaying them for another star is reasonable.

## **4.2 How should difficulty increase?**

Do not simply make the cave narrower.

Increase difficulty through four dimensions:

1. **Obstacle complexity:** More difficult combinations of ceiling and floor obstacles.
2. **Visibility requirements:** Sections where the player must anticipate what comes next.
3. **Movement precision:** More demanding vertical positioning.
4. **Decision pressure:** More situations where the player must decide whether to ping.

Introduce these gradually.

**Suggested difficulty progression**

**Levels 01–03**

20/100 difficulty

Basic flight and safe pings

**Levels 04–05**

30/100 difficulty

Longer silence opportunities

**Levels 06–08**

45/100 difficulty

Narrow passages and vertical changes

**Levels 09–11**

60/100 difficulty

More complex obstacle sequences

**Levels 12–15**

80/100 difficulty

Combined challenges and optional risks

Illustrative design targets, not measured difficulty scores.

An important warning: difficulty should not rise uniformly.

Include easier levels after difficult ones. Players need opportunities to feel competent and demonstrate what they learned.

## **4.3 What should earn the stars?**

I would compare three systems.

| System                             | Advantages                      | Problems                                                    |
| ---------------------------------- | ------------------------------- | ----------------------------------------------------------- |
| Finish + score                     | Simple, fits existing scoring   | Players can optimize score without learning specific skills |
| Finish + insects + score           | Encourages exploration and risk | Insects can undermine the silence mechanic                  |
| Finish + ping efficiency + mastery | Reinforces the unique mechanic  | Requires careful calibration                                |

My choice: finish + ping efficiency + mastery

Here is the proposed system.

- **One star:** Finish the level.
- **Two stars:** Finish and stay within the level's ping budget.
- **Three stars:** Finish within a stricter ping budget and achieve a specified minimum longest-silence milestone.

For example, consider a 30-second level:

| Result  | Requirement                                                                            |
| ------- | -------------------------------------------------------------------------------------- |
| 1 star  | Finish                                                                                 |
| 2 stars | Finish with no more than 18 pings                                                      |
| 3 stars | Finish with no more than 12 pings and achieve at least 6 seconds of continuous silence |

These are illustrative thresholds. You must calibrate them through playtesting.

I prefer this to score-only stars because the player explicitly learns what makes Echo Pup different.

However, don't make the star system overly strict. A player should be able to finish the level with one star even if they use plenty of pings.

**Important technical detail:** Calculate the conditions using deterministic simulation data, not client-reported values. Your existing replay validation should make this straightforward.

Also, display the requirement before starting the level. Never make players guess why they missed a star.

## **4.4 How should insects work?**

I would use three insect types eventually, but introduce only one at first.

[The Art of Shawn Marie Hardy](https://images.openai.com/static-rsc-4/t1_B2o7WxyVZdhGk610Dqpk0qC4OiS_FYd_lN5nquehe0TFTEqK0laWtltNFl7EzSo-k7R_5oiWrxpxtcqdCNvTUZzY7CkiDZRskH_GAwl65KkMl9IYH6H1VxYTdw4krH1xEJV37GcId6J2vquXusM9cBQBCkDs8XhLUHL1zav8?purpose=inline)

**Glow moth**

Start here

Visible only when a sonar ping illuminates it. Provides a modest optional bonus.

[common glow worm, lighting up a crack between rocks. Lampyris noctiluca, firefly insect, glowing insect, luciferin, bioluminescence, green light, cold light, natural light](https://images.openai.com/static-rsc-4/pE1x991BbBWBgtZwWqCY9QiTtrv950H5JzansMv48G2eipQDCvuJmahK5s8SY9w353OUvtfPV71NmaGSB4BZMbeuPZERJVIiF-dVLyNBp6celY5M1mPHz-O8M54pGcrrE-LERtUX98z-zhJJEWF-CuGl60RxzK3v9XkkmwPfRM38S1zKyBR9zS12lggjeOe2?purpose=inline)

**Firefly**

Faintly visible in darkness. Its exact position becomes clear when illuminated.

[The Ember Scuttler - hexagon67's GitHub Creature](https://images.openai.com/static-rsc-4/vuc60WREcZuCKvRD4q2MSuCQSNTOJWzH7QZduM-dkGkIUEpME5VSKeQq0rU7UWzR3KoFP5U3z9iJjcSAuls3CLFRlqL9c4nS5WobevKFvaXjyPC2akACidUWZ1aM7rimMTCj-AOb_crYtE28-NIcsEdzU7JB94qWKkvy6oaPut4?purpose=inline)

**Cave beetle**

Appears in a risky position, requiring careful flight rather than simply tapping repeatedly.

My proposed rules:

- Insects are placed at predetermined positions.
- They do not move unpredictably in the competitive modes.
- Collecting one gives a modest bonus.
- Insects are optional in Endless.
- In Levels, some can be used as explicit secondary objectives.
- Insects do not directly increase the multiplier.

One particularly important rule:

**Do not reset or increase the multiplier when an insect is collected.**

The player should still have to choose between seeing and scoring. An insect should be a bonus, not a way to bypass the core scoring decision.

I would also avoid putting an insect directly in front of an obstacle where the player must tap repeatedly to collect it. That creates frustrating situations rather than interesting decisions.

## **4.5 Five example levels**

These are examples of how I would make each level teach a distinct lesson.

[The Fall - Lutris](https://images.openai.com/static-rsc-4/9hCQ2FwUB0Xpb3S9elKgsQ3rLNPAMJBPFBzZBPmfZbX_t5KtWxWj93u43EujVSKk520i-43Kbbxmh7a5l1LNckv-P0fh9cDWJG5RoBVjLJw28mpPG3SV9N9pYTB8nSZeTmrVOwjFDuMVTHAf3Dcz4PTa2z8OPZqFmvLog0F4JBA?purpose=inline)

**Level 1 — First Echo**

Tutorial

- Duration: 15–20 seconds.
- Wide cave, no complicated obstacles.
- Player learns that tapping makes the bat rise and reveals the cave.
- Three stars are achievable without requiring expert timing.

**Lesson:** You don't need to tap constantly.

[A landscape inside Gupteshwor Mahadev Cave, one of the major attractions of Pokhara city, Nepal](https://images.openai.com/static-rsc-4/PHd52hLs-FJQ_wQV15xYxO72X46O_Aq2DlpI1fwlybCCZuJ2GZch07IMsGpEi5mHroG96hy81HKiu-g49A7pCPNnjmZ6laYBgGI1Beok0M6ZNQnqGxK7MnCvDqIBHdKjBGGYuwkwHsjG7XA4TGWWhEPtHIy7C-zE_xiEMBFPtA4qnhlETLL4DflPu6L0181z?purpose=inline)

**Level 2 — The Quiet Passage**

- Duration: 20–25 seconds.
- A relatively straight but narrower passage.
- The player must maintain a steady flight path with fewer pings.

**Lesson:** Silence can be more valuable than constant correction.

[File:Screenshot SS Needolinwormways 2.png - Hollow Knight Wiki](https://images.openai.com/static-rsc-4/EjsYxrNGO_jfYJ4grLbRaltjEgRgsZy6zapn9n3to2zBlTRRUJSS2Daz_E00xofE3mO1U0wQM3vdq66FlLH1T-g1wIA81EfxznM3DBBHBjpT3w6m2fC6BtXpYCgMfdr1sf4jH18jEvLVZlAktbJFiEPGf-QZOcVN4jkpowoPYcw?purpose=inline)

**Level 3 — Moth Hunt**

- Duration: 25–30 seconds.
- Introduces the first insect.
- The moth is positioned in a slightly risky but reachable area.
- Players can finish without collecting it.

**Lesson:** Sometimes spending a ping is worth the cost.

[Explore Fiji’s Lava Tube Caves](https://images.openai.com/static-rsc-4/u8g7rro4qOyxwj5DehJO_1Lc9WdTWadA287J6VWtqR1uVqGdIQ5-5iuvTOZeTANCxeZzjurDzcU7B0g0ZfbNmOKIjrlcvWUQslGZzIIqUsmKHw8nSPK-bx87AYZCglEEyMrO4_q5C-1CWwUx052xhuxURMbu_eT42FvnLmgIDWk?purpose=inline)

**Level 4 — Between the Rocks**

- Duration: 30–35 seconds.
- Alternating obstacles require controlled changes in vertical position.
- Players must plan movements rather than react to every obstacle.

**Lesson:** A ping is information, not an automatic solution.

[Newnes Glow Worm Tunnel | Bioluminescent Cave Guide Wollemi National Park NSW  – Earth Bound](https://images.openai.com/static-rsc-4/hEfdghgzFbsLdkSyOIm_k9PwIxUma8l4gbPHaVkoDsyjhJgnOIATUdWT-PeME61k9v0JXkgDtt60FWf7rTbffEyKvLDYiji4EroyoMmHuS-MrJ_3codUJsff7EloapCVYSXIFPnkqZ4RajSWmZSUB0qt7b43IC1NaaGHPpmvetw?purpose=inline)

**Level 5 — The Long Silence**

First mastery test

- Duration: 35–40 seconds.
- Several safe sections followed by a more demanding passage.
- Players are encouraged to build a long silence streak before the final obstacle.

**Lesson:** The player should understand the full scoring mechanic.

These are not just five increasingly difficult caves. Each should teach a different decision.

Later levels should combine these lessons rather than introduce arbitrary difficulty.

## **4.6 Handmade or procedurally generated?**

My recommendation is:

**Generate candidates, then hand-pick and tune them.**

You already have deterministic cave generation and fairness validation. Use that infrastructure.

I would build a small level-authoring process:

1. Generate perhaps 50 candidate caves using your existing generator.
2. Filter out unsuitable candidates using your fairness validator.
3. Calculate basic characteristics: passage width, obstacle frequency, vertical variation, available silence windows and total duration.
4. Select candidates that demonstrate different gameplay situations.
5. Manually adjust their geometry and insect placements.
6. Playtest and calibrate the star thresholds.

This is better than hand-building every cave from scratch, but much better than releasing 15 random seeds and calling them levels.

One important addition: allow levels to have design metadata.

For example:

- `teaches_silence`
- `tests_vertical_control`
- `contains_insect`
- `narrow_passages`
- `long_silence_section`

This helps you avoid releasing five levels that are technically different but mechanically identical.

**Do not use pure randomness to determine level difficulty.** You want deliberate progression.

# **Part 5. Final recommendations**

## **5.1 Rank everything by impact versus effort**

These are my estimates of potential value for Echo Pup, not measured results.

| Rank | Development                                     | Impact                | Effort       |
| ---- | ----------------------------------------------- | --------------------- | ------------ |
| 1    | Better end-of-run feedback and personal records | Very high             | Small        |
| 2    | Five initial handcrafted Levels                 | Very high             | Medium       |
| 3    | Daily challenge improvements                    | High                  | Small        |
| 4    | Daily missions                                  | High                  | Small        |
| 5    | Insects                                         | High                  | Medium       |
| 6    | Friend ghosts                                   | Potentially very high | Medium–large |
| 7    | Cosmetic bat unlocks                            | Low–medium            | Small        |
| 8    | Seasonal themes                                 | Low                   | Small        |

I would actually prioritize personal records before new content.

Why?

Because you already have enough gameplay to test whether people want to improve. You need to make that improvement visible.

## **5.2 What I would build first**

### **Phase 1 — Make the existing game more rewarding**

Build first

1. Better end-of-run screen.
2. Personal best and previous-run comparison.
3. Longest silence record.
4. Highest multiplier record.
5. Daily result comparison.

The results screen should answer three questions:

- How did I perform?
- What did I improve?
- What should I try next?

Don't overload it with statistics.

For example:

**YOUR RESULT**

# **428**

New personal best

Longest silence

**8.4 sec**

Multiplier reached

**x4**

**Next target**\
Reach 10 seconds of silence.

Illustrative results screen, not actual game data.

### **Phase 2 — Build five Levels**

Do not start with 50.

Build five, test them, and find out whether people actually want to replay for stars.

If players complete the five levels once and never return, you have learned something valuable before spending weeks building more.

### **Phase 3 — Add insects and missions**

Add insects to Levels first.

If the mechanic works and doesn't destroy the multiplier economy, expand it to Endless.

Then experiment with daily missions.

### **Phase 4 — Social competition**

Try ghosts on Daily.

You already have shared deterministic geometry, which is an excellent foundation for fair asynchronous competition.

### **Phase 5 — Cosmetics and themes**

Only when there is evidence that players are returning and want more variety.

## **5.3 What should wait for real player data?**

I would deliberately postpone:

- A large collection of unlockable bats.
- A complex seasonal-event system.
- More than 15 levels.
- Complicated insect combinations.
- Advanced progression and achievement systems.
- A full ghost replay implementation.
- Any additional gameplay mode that significantly changes the existing score economy.

The danger for a solo developer is building features that are fun to implement but don't solve an observed player problem.

You don't yet know whether your players want more content, easier difficulty, better feedback or social competition.

You should find out before building all of them.

## **5.4 The five numbers I would measure**

You already mention that anonymous play statistics are being collected. I would make sure the following are available.

| Metric                               | What it tells you                                | What to investigate                             |
| ------------------------------------ | ------------------------------------------------ | ----------------------------------------------- |
| First-session runs per player        | Whether the core game is immediately enjoyable   | Players quitting after one attempt              |
| Median survival time by skill cohort | Whether difficulty is appropriate                | Beginners dying too early                       |
| D1 and D7 returning players          | Whether the game gives people a reason to return | Whether Daily actually creates a habit          |
| Runs per returning player            | Whether returning players remain engaged         | Whether variety is sufficient                   |
| Level replay rate / star improvement | Whether progression is motivating                | Whether players want mastery or just completion |

I would add one more measurement if possible: **ping frequency by skill cohort**.

This is particularly important for Echo Pup.

If beginners tap constantly because they don't understand the silence mechanic, you have a teaching problem.

If skilled players barely tap and casual players tap much more, that may be a healthy skill difference.

If adding insects causes everybody to tap constantly, you have probably damaged the central mechanic.

### **How to interpret the results**

Do not treat every low metric as evidence that you need another feature.

For example:

- Low first-session runs: investigate the basic game feel and difficulty.
- Good first-session engagement but poor D1: investigate the reason to return.
- Good D1 but poor D7: investigate longer-term goals and social competition.
- Good retention but low runs per returning player: possibly players enjoy short sessions and don't need longer ones.
- High level completion but low replay: your star targets may not be sufficiently interesting.

For a small sample, examine individual player behaviour as well as averages. Ten returning players can teach you more than a misleading percentage based on a tiny denominator.

# **5.5 What I would do in the next two weeks**

My single most important recommendation

**Build a five-level Echo Trials prototype and test it with real players alongside the existing Endless and Daily modes.**

I would spend the two weeks roughly like this:

| Time       | Work                                                       |
| ---------- | ---------------------------------------------------------- |
| Days 1–2   | Improve results screen and add personal mastery statistics |
| Days 3–5   | Create five handcrafted, deterministic levels              |
| Days 6–7   | Implement star conditions and basic progression            |
| Days 8–10  | Test with beginners, casual players and skilled players    |
| Days 11–12 | Fix difficulty, level length and star thresholds           |
| Days 13–14 | Release to your initial player group and collect results   |

Ask testers three questions after playing:

1. Which mode did you want to play again?
2. Did you want to improve your star rating?
3. What made you stop playing?

Don't explain what you want them to like. Watch what they actually do.

## **My final assessment**

I would not turn Echo Pup into a large mobile-style progression game.

I would preserve its identity as a very small, immediately playable arcade game.

Its strongest potential feature is not the bat, insects, cosmetics or even the cave.

It is this:

**Every time you tap, you gain information but sacrifice scoring potential.**

That is a strong foundation for a game about risk, anticipation and mastery.

Your development strategy should reinforce that idea.

My final priority list:

1. Make improving at the existing game more visible.
2. Introduce 15 short, carefully designed Levels, starting with five.
3. Use insects to create interesting decisions, not ordinary coin collecting.
4. Make Daily more socially competitive.
5. Experiment with ghosts.
6. Add cosmetics and seasonal presentation only when justified.

One final warning: don't assume that more content means more retention. A player who loves the core mechanic might play 100 Endless attempts without ever needing a level system. Another player might need structured progression to understand why the game is interesting.

You need to discover which of those players you have.

**I would rather see five excellent levels that make people replay than fifty levels that people finish once.**

That is the experiment worth doing before January's wider launch.

### **Research references worth keeping**

For convenience, these are the most useful sources from this review:

1. [The Conversation — Flappy Bird and the eight secrets to optimal gameplay](https://theconversation.com/flappy-bird-and-the-eight-secrets-to-optimal-gameplay-25603?utm_source=chatgpt.com) — challenge and flow.
2. [TouchArcade — Interview with Flappy Bird's developer](https://toucharcade.com/2014/07/21/flappy-bird-developer-gamelab-2014-interview/?utm_source=chatgpt.com) — difficulty calibration.
3. [Game Developer — Lessons from Wordle](https://www.gamedeveloper.com/design/the-rise-of-once-a-day-games-lessons-learned-from-wordle-s-legacy?utm_source=chatgpt.com) — daily challenges, streaks and statistics.
4. [Game Developer — How Angry Birds 2 multiplied revenues](https://www.gamedeveloper.com/design/how-angry-birds-2-multiplied-revenues-in-a-year?utm_source=chatgpt.com) — mastery and star-gated progression.
5. [Nintendo — Super Mario Run](https://supermariorun.com/?utm_source=chatgpt.com) — one-handed gameplay, short courses and multiple progression systems.
6. [Pocket Gamer — The making of an Angry Birds level](https://www.pocketgamer.com/angry-birds/exclusive-the-making-of-an-angry-birds-level/?utm_source=chatgpt.com) — star calibration and playtesting.
7. [GameAnalytics — 2025 Mobile Gaming Benchmarks](https://www.gameanalytics.com/reports/2025-mobile-gaming-benchmarks?hss_channel=tw-153729505\&utm_source=chatgpt.com) — retention differences across genres.
8. [Journal of Marketing Research — Gamification and engagement](https://journals.sagepub.com/doi/10.1177/00222437241275927?utm_source=chatgpt.com) — research on rewards and engagement.

The research is strongest for general motivation, daily challenges and progression. It is considerably weaker for ghosts, insects and retention in games as small as Echo Pup. Those should be treated as experiments, not established solutions.
