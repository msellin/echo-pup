<!-- Claude's reply to Prompt 6, received 2026-12-22, word for word. -->

# Echo Pup pickup mode: test small, don't build it yet

- **Your worry is right about one version.** "See the whole cave for a while" removes the choice between tapping and silence. Reject it.
- **A better version exists.** Use moths that are worth more the longer you've been silent. They make your core rule stronger.
- **Order:** fix the first seconds, then Levels, then this mode.

**How I played:** my tools are too slow for skilled play. I did one slow run by hand, one with scripted taps, and watched a script fly about 6,500 units. I also read the game's settings in the page. I can judge the rules, but not how it feels to a good player.

**Please exclude my run from your stats:** one Endless run today (22 Dec), score 61, longest silence 2.4 s, "too low". I blocked sending after that.

### What I found
1. **The first seconds are probably a flapping problem.** Rocks seem to start after about 1,600 units, or 8 seconds. Players who die sooner are hitting the floor or ceiling of an almost empty tunnel. Pickups can't fix that.
2. **x1.3 is what a steady rhythm gives.** One tap per second averages x1.30 by my calculation. Climb-and-glide patterns gave about x1.6, so ×5 is mostly decoration.
3. **At x1, a tap costs no multiplier.** It only restarts the silence timer.
4. **It isn't fully "fly from memory".** Walls you've seen stay about 16% visible and rocks 22%. The real darkness is what's ahead.

## 1. The idea

**The core rule:** effects that give free sight weaken it. Effects that change the price of a tap, or the value of silence, strengthen it.

**Boredom:** random effects mostly delay it. A new decision every few seconds can reduce it. This is my judgement, not proven.

| Player | Pickup mode | Levels (5 caves) |
|---|---|---|
| Beginners | Poor: more to learn while dying | **Good: teaches one thing at a time** |
| Casual | **Good: variety** | Good: clear finish line |
| Experts | Good if it rewards skill, bad if it's luck | Weak after three stars |

**Levels first**, because you're losing beginners. Make level 1 pure flapping, with the lights on.

## 2. Research

| Finding | Type |
|---|---|
| Players with power-ups felt more immersed and in control, but not more competent. [Fake power-ups had a similar effect](https://openaccess.city.ac.uk/id/eprint/23253/). So "friends liked it" proves little. | Evidence (I could only see the abstract) |
| Particle Mace left power-ups out because they would [divert attention from the core](https://gamedeveloper.com/design/designing-for-challenge-simplicity-or-why-there-are-no-powerups-in-particle-mace-) and let players blame luck. | Expert opinion |
| Good arcade risk is [optional and well rewarded](https://www.gamedeveloper.com/game-platforms/analysis-mcmillen-on-risk-reward-in-video-games), like Pac-Man's ghosts. | Expert opinion |
| Jetpack Joyride's vehicles [absorb one hit](https://www.gamezebo.com/reviews/jetpack-joyride-review/), so the pickup is instantly understood. | Fact from a review |
| The Lost Levels' poison mushroom looks almost like the good one. One critic says the trick [only works once](https://indiegamerchick.com/tag/lost-levels-review). | Critic opinion |
| Dark Echo has your trade-off: [louder taps show more but attract monsters](http://www.148apps.com/reviews/dark-echo-review/). That review credits its small areas with limiting frustration. | Critic opinion |
| Visible, avoidable bad pickups annoy less than surprises. | My guess; I found no direct study |

## 3. Ten effects

"Safe silence" is how long you can wait after a ping and still get 0.7 s of warning. Today it's about 1.2 s at the start and 0.5 s at top speed.

| Effect | Exact rule | Changes the decision | Fairness risk | Effort |
|---|---|---|---|---|
| **Moth** (good)* | Worth 10 × current multiplier, instantly | Tap to reach it, or glide in for more? | Low | Small |
| **Soft Wings** (good)* | Next 3 taps still ping, but don't lower the multiplier or reset the silence timer. No time limit | Spend now or save? | Low | Small |
| **Hush** (mixed)* | 6 s: multiplier grows every 0.45 s, not 0.7 s. Any tap resets it to x1 | One long glide or safety? | Low | Small |
| **True Dark** (mixed)* | 6 s: seen walls and rocks fade fully to black. Points ×1.5 | Real memory flying | Medium: feels harsh | Small |
| **Long Echo** (good)* | 6 s: ping reaches 600, not 400. Safe silence is 2.3 s early, 1.2 s late | Makes longer silence possible | Low, but part of the range is off-screen on phones | Small to medium |
| **Echo Crystal** (good)* | When pinged, it sends its own 300-unit ping 0.8 s later | Is one tap now worth two looks? | Medium: clutter | Medium |
| **Slow Air** (mixed) | 5 s at 75% speed, so 25% fewer points per second | Safety or score? | Low if speed returns over 1 s | Small |
| **Floodlight** (good) | 5 s: everything is lit | **Removes the choice** | Low | Small |
| **Short Echo** (bad) | 5 s: ping reaches 250 | Just tap more | **Breaks your rule:** top speed needs 270 | Small |
| **Tailwind** (bad) | 5 s at 125% speed | Just tap more | **Nearly breaks it:** needs 379 of 400 units | Small |

\* Only makes sense in a game about sonar, darkness and silence.

- **Test first:** Moth, Soft Wings, Hush.
- **Reject:** Floodlight, Short Echo, Tailwind.
- **Later:** True Dark is the most interesting, because it makes your "memory" promise true.

## 4. Bad pickups

**Don't include purely bad ones.** If players can recognise them, they're just another rock. If they can't, they're a cheap trick, and worse in a game where one touch ends the run.

Use **mixed** pickups that players choose for a reward. Never use surprises.

## 5. Rules

- **Seeing them:** a ping reveals them, and they fade like rocks. Each gives a quiet sound when revealed.
- **Placement:** moths sit 60–100 units off the easy line. Never place one where grabbing it makes the next rock unavoidable. Your checker must test the route *through* the pickup too.
- **Telling them apart:** use shape first, then colour. Moth = wings, good = circle, mixed = diamond with a split centre. [Colour must not be the only signal](https://gameaccessibilityguidelines.com/ensure-no-essential-information-is-conveyed-by-a-fixed-colour-alone/).
- **Size:** at least 28 screen pixels wide, with a generous catch area of about 22 units. These are starting guesses.
- **How often:** a moth every 800 units (3–4 s) and an effect every 3,000 units (11–15 s). Put the first moth at 900 units, before any rocks.
- **Stacking:** never. A new effect replaces the old one.
- **Ending:** a ring around the bat shrinks, then blinks and ticks for the last 1.5 s. For Soft Wings, show three dots. No rock within 1 s of a timed effect ending.
- **Fair scores:** every run gets the same effects in the same order at the same distances. Only heights and cave shape vary. Keep moths under about 25% of a typical score.

## 6. A 60-second run

| Time | What happens |
|---|---|
| 0–4 s | Empty tunnel. You find the rhythm: tap, glide, tap. |
| 5 s | A ping shows a moth slightly below you. You stay silent, sink into it at x2: **+20**. |
| 8 s | The first rocks can appear. |
| 11 s | A moth sits high. Reaching it takes two taps, so it would pay only 10. You skip it. |
| 14 s | You catch a circle: **Soft Wings**. Three dots appear. |
| 15–20 s | You glide to x3, then climb past a rock with two free taps. Still x3. |
| 21 s | Moth at x3: **+30**. You use the last free tap to recover. |
| 27 s | A diamond: **Hush**. You could fly under it, but you take it. |
| 28–30 s | You climb first, ping once, then go silent. x2, x3, x4, with the floor rising. |
| 30 s | Moth at x4: **+40**. You tap just above the floor and drop to x1. |
| 31–37 s | Hush blinks, ticks and ends. The bat reaches top speed. |
| 38 s | Soft Wings again. The cave is narrower, so you save the taps. |
| 45 s | Two rocks close together. You spend all three and keep x3. |
| 49 s | Hush again. The gap is too tight, so you steer around it. |
| 55 s | A moth glows faintly near the ceiling. You go for it. |
| 58 s | You catch it, but you haven't pinged ahead. |
| 60 s | Rock. "One more ping and I had it." Retry. |

That ending is the goal: the player blames their own greed, not the game.

## 7. Names

1. **Moth Hunt** (my choice: it says what you do, and bats eat moths)
2. Night Feast
3. Hush
4. Echo Rush
5. Greedy Bat

**Genre words:** *pickup* or *collectible* (the object), *power-up* (good), *power-down* or *debuff* (bad), *risk-reward pickup* (mixed), *modifier* or *mutator* (a rule change for a whole run), *score attack* (the mode type).

## 8. Decision: test small

**Cheapest test**
1. **Tonight, no code:** open the game with `?debug`. Try ping radius 600, then memory 0 for a rough True Dark (rocks may still stay faintly visible). Those runs aren't ranked.
2. **After the start is fixed:** build only moths, on a hidden link with no leaderboard. If that works, add Soft Wings and Hush.
3. **With 5–10 friends:** 5 minutes of Endless and 5 of Moth Hunt, with half starting on each. Then say "play whatever you like for 5 minutes" and watch silently.

| Measure | Stop if |
|---|---|
| **Free choice:** who mostly plays Moth Hunt in the last 5 minutes? | Fewer than half |
| **Silence:** average multiplier compared with their own Endless runs | It drops by more than 0.15, so moths are just making people tap |
| **Fairness:** deaths within 2 s of catching or chasing a pickup | Over 30%, or two friends call the same death unfair |

With so few people, these can reveal a bad idea but can't prove a good one. Ask again a week later: did anyone open Moth Hunt without being asked?
