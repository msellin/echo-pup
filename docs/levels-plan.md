# Weekly levels plan, version 1 (2026-12-22, a proposal: nothing here is built)
**Reviews: 6.8 on average.** To change before building: open the levels through the week (1-2 Monday, 3 Wednesday, 4 Friday, 5 Saturday), because five at once last an
evening or two; levels 1-2 must be finishable by the weakest simulated player and level 5 by the middle one; offer the skip after 3 fails; start with
"finish" and "target score" only, no moths; no public list at first; check the simulator against real runs; robot rules before any list.
Same game and players as docs/leaderboard-plan.md. Earlier decisions: keep the core game simple; Endless and Daily never get items.

## Goals (owner)
Three modes: Endless, Daily, Levels. The levels change often ("the less we have levels that don't change for years, the better"), nobody runs out of
things to do after ten minutes, and nobody meets a level that can't be finished. Perks (speed, slow motion, full light) were a separate, parked idea.

## Proposal: a new set of 5 levels every Monday, the same for everyone
- 20-45 s each, a fixed length with an end. Fixed speed, so time is never the score. Level 1: almost everyone finishes. Level 5: a real challenge.
- Generated from a number, no handmade work each week: about 200 candidates, a simulator plays each with human-like reaction time at three skill
  levels, and only caves inside the wanted difficulty band are used. A level the simulator's middle player can't finish is thrown away (level 5: the good one).
  Four weeks are prepared ahead; the owner can veto a set.
- Finishing opens the next. After 5 fails it can be skipped. A crash shows "82% of level 3".

## Why it lasts a week, not ten minutes
- **Three stars a level:** finish; reach the target score (few taps); catch all 3 moths in one run. Finishing all five is one evening; 15 of 15 is meant
  for the best 10%.
- **Moths** sit in risky spots and are seen only when a tap lights the cave, and each tap costs multiplier. They give a star, never score.
- **A score list per set:** stars first, then the sum of best scores. Your place can always improve, even with 15 stars.

## Perks: "twist of the week"
From week 5 a set may have one twist, the same for everyone and named before the start: Tailwind (faster), Thick air (slower), Full moon (cave always
lit, lower multiplier), Warm air (rising columns). One at a time, for the whole set, never picked up by chance. So nobody has an advantage, and
perks have one home. The first four sets have none.

## Old sets and stars
On Monday the list closes and its top three are named. Last week's set stays playable for one more week without a list; older ones go.
Stars are kept for good: "You: 43 stars", with a small mark per finished set. A new player is never behind in this week's list.

## Order
1. One set behind a private link, 5-10 people, no moths and no list. Go on if at least 40% of those who start level 1 finish level 5.
2. Moths and the third star. Go on if people return to a finished level to catch them.
3. Public, weekly, with the list. 4. Twists.
