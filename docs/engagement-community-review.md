# Engagement and community reviews (2026-12-22)

Replies to `review-prompts.md` #3 and #4. Both came from ChatGPT; the Opus replies are still to come.
Every code claim below was checked against the source. "Verified" means it is true in the code.

## Prompt 3: engagement, retention, portal readiness (ChatGPT)

Bugs, both verified and FIXED in this commit:
- **SDK init race** (`src/portal.ts`): a tap before `SDK.init()` finished lost the CrazyGames gameplayStart, and its
  stop. Now the game's own state is kept and the missed start is sent once init finishes. Checked with
  `?useLocalSdk=true`: a tap on load gives one start, and the death gives one stop.
- **Pending-ad input gap**: input was blocked only after `adStarted`, so a run could start between the request and
  the ad. Input is now blocked from the request until finished or error, with a 15 s failsafe if the SDK never answers.

Verified findings that need an owner decision (not built):
- **Two taps to retry.** After a death, tap 1 goes to the ready screen and tap 2 starts the run (deliberate, per
  design.md §3). The death screen says "TAP TO RETRY". Proposal: one tap restarts and pings, or relabel the screen.
- **Name field on the start screen.** The reviewer would rather ask after the first or second death than before the
  first run. Owner asked for it on 2026-12-22. It is optional and does not block tapping.
- **Turn-sideways hint vs Poki.** Poki says portrait-playable games get more players into gameplay. Our hint only
  nudges; portrait stays playable.

Portal gaps:
- CrazyGames: privacy notice for the leaderboard (owner task already). Preview videos 15–20 s, landscape and
  portrait, silent: not made yet. Test the leaderboard from their Preview tool (cross-origin).
- Poki (later, bigger): their SDK is missing; they block external requests by default, so our Cloudflare
  leaderboard needs their approval or a Poki-side replacement. ESC to pause; animated thumbnail.

Retention ideas, ranked by the reviewer:
1. Personal-best chase with a "next target" on the death screen.
2. Daily-cave personal goals.
3. Personal ghost of your best run.
Avoid XP, coins and upgrades.

## Prompt 4: challenge and community, CrossFit group (ChatGPT)

The recommended order:
1. Private **box leaderboard**, joined by link or code with no accounts, shown as a gym **whiteboard**.
2. **PRs on the results screen.**
3. **Better share card and challenge link.**
4. Then a weekly "**Echo Pup Open**": one cave, 3 attempts counted by the server, closes Sunday.
5. Later: one named benchmark cave, 4-week seasons ranked by points per week, bat colours, holiday decoration
   (never in the cave's colours, never lighting the cave).
Not yet: Rx/Scaled, streak rewards, teams, box-vs-box, unlockables, coach dashboard.

The cheapest first step needs no code: **"Beat the Coach"**, run by hand on the daily cave and leaderboard.

It also gives:
- A first Facebook post (in the reply).
- A month plan: week 1 intro, week 2 whiteboard, week 3 first Open, week 4 hand over to members.
- Targets, its own guesses: 20–40 players, 10–20 returning weekly, 30–50% of week-1 players back in week 2.

---

# Claude replies (2026-12-22), and the second-opinion session

These ran as separate Claude Code sessions, now merged here. The checks below were made in this session.

## Prompt 2: UX and game feel (Claude; played the live site with scripted taps at 5 screen sizes)

The bug it found is FIXED: the start-screen name field never showed on the live site. `API` is `''` there, and
`API && …` is false. Now `API !== null`.

Ranked changes:
1. **First-run death at 1.9 s.** Tap once and wait, and you hit the floor. Fix: on the first run only, slow the
   clock (not the physics) near the floor, and show "TAP TO FLY UP". Make the title-screen demo bat hop with each
   ring. (M)
2. **Empty opening.** The median first rock arrives at 9.4 s (500 caves). Fix: `safeStartX` 1600 → 700 gives 4.9 s.
   Needs the fairness sim, a build bump and a server deploy. (S–M)
3. **One-tap retry plus `deathLockS` 0.15 → 0.4,** so fast tappers still see why they died. (S)
4. **Remembered walls are almost invisible.** Contrast is 1.16:1, and 1.05 with screen glare. Try `#5AA0FF` at about
   0.45 and raise rocks to match. A/B it, because it makes the game easier. (S–M)
5. **Death panel.** In portrait it covers the rock that killed you. At 320 px the name line is clipped. Add one near
   goal ("41 short of your best"). Skip "NEW BEST" on run 1. (M)

Other findings:
- The light ends in a hard vertical edge: fade its last 80–120 units.
- Rocks are drawn only as outlines: fill them `#3A0A2E`, and add hatch marks for colour-blind players.
- x3 is hard to see with green-blindness: also show it by ring thickness.
- Death is small: 24 shards over 500 ms, the bat tumbles, and a 30 ms vibration.
- Near-miss reward: sparks; points would need a replay change.
- Thin sound between taps: a cave drone that gains a layer per multiplier, and a falling note when a step is lost.
- The trail gets longer with speed.
- UI and layout:
  - Title screen crowded on phones: "Play daily cave" wraps; the stats notice collides with the buttons.
  - The mode switch should be a two-part "Endless | Daily" toggle.
  - Hide BEST until one exists.
  - Show "x3" beside the bat.
  - Open the board on All time while the week is thin.
  - Put the link in share text.
  - The notch covers the multiplier: add the left safe-area inset.
  - The mute button is live mid-run in the thumb corner.
  - Show the rotate hint only after the 3rd death.
- Accessibility and performance:
  - Reduced motion is ignored.
  - Text is under 14 px in places.
  - The mute emoji is unreadable at 60% opacity.
  - Steady 60 fps with the CPU slowed 6×.
- Side effect: its first run (score 39, daily) was in the owner's Chrome, so one test run may be in the stats/board.

## Prompt 4: challenge and community (Claude; played a local copy with an autopilot)

Launch bugs:
- **Gym Wi-Fi.** `OPEN_PER_IP = 8` open tickets per network per mode. In its local test, 6 phones got 4 "expired";
  10 got all rejected. Proposal: about 200, and raise 30 scores/min and 300/day per network. **Needs an owner decision**
  (it is an anti-abuse limit).
- Name field: same bug as above, FIXED.
- Share has no link and shares the last run, not the best.
- On the 375 px daily death screen, Share overlaps the mute button by 14 px.

Plan:
1. **Box board** `/b/yourbox`: join by link plus a name. A whiteboard of today's cave and weekly points (1 for
   playing; 3/2/1 for the top three). "12 of 31 have played". The owner gets a secret admin link to hide or rename.
2. **Challenge link** `/c/…` with a per-link Open Graph title ("Kristi flew 1,240. Beat that."). The Worker must
   serve these pages.
3. **Sunday Open**: Friday 17:00 to Sunday 21:00 local, 3 attempts spent at run start, its own "Start attempt 1 of 3".
4. PR margin on the death screen ("PR +212"), try count shown ("1,240 on try 4").
5. Its own idea, a "pacer": "Next: Kristi, 1,240" during the run.

Difficulty sim, 480 runs per setting:
- Shorter ping breaks the 0.7 s fairness rule.
- A tighter cave is the fair way to make it harder (median 20.0 s survival).
- A wider, slower cave makes a good Scaled (43.9 s).

Launch and community:
- Seed 5 friends first; launch post on Mon 4 Jan, link in the post body; at most 2 posts a week.
- List the owner as a "house score" outside the ranking.
- Don't use CrossFit's name or logo.

Bats and seasons:
- Free colours: yellow, white, orange, sand, lavender.
- Earned marks for proof (Open finish).
- Hats inside the bat outline.
- Holiday looks only on the title screen, bat, sound and share image.
- Seasons give spikes, not lasting growth.

## Second opinion on ChatGPT's Prompt 2 (Claude session in the repo folder)

- **Caught a flaw in this session's ad fix:** the failsafe timer was never cancelled. FIXED: the timer is tied to its request.
- **Agreed with ChatGPT** on:
  - the tagline "Tap to fly. Ping to see."
  - a short death reason, with "HIT A ROCK" instead of "MISSED THE GAP"
  - reduced motion
  - the stats-notice safe area (FIXED: it now uses the bottom inset)
- **Disagreed:**
  - Drop "Stay silent. Fly blind.", which leads to the 1.85 s death.
  - Raise wall and rock memory together, or neither.
  - The 600 ms retry delay is low value.
  - 8–10 playtesters can't compare 3 versions.
- **New:** tapping no faster than every 0.7 s costs no multiplier, and the game never says so.

## Prompt 3: engagement and portals (Claude; played the live site and the CrazyGames build, local server test, 480 sim runs)

Verdict: the core is strong, but don't submit yet.

Ranked:
1. One-tap retry plus a single "next target" on death: the nearest of next medal, own best (if within 25%), or the
   player above. Provisional rank for unnamed players; ask for a name only when there's something worth saving.
2. Daily cave with medals: 300 / 900 / 1,400 / 2,300 from sims, re-tune after about 200 real players. Add a "new cave
   in 6h 12m" countdown and a days-played record (never punishing). Make Daily the main button after a few runs.
3. Skill goals that unlock bat looks (8–10, visual only). This disagrees with ChatGPT: CrazyGames names unlocks as a
   day-1 lever.

Mastery:
- Teach "climb, then glide".
- Show "SILENCE = x3" the first time x3 is reached.
- Show "Average x2.8, your best x3.1" after each run.
- Put average multiplier and longest glide on the share card.
- Use the scoring tagline for everyone at launch.

Social, in order:
1. Share with a link (on CrazyGames, link the CrazyGames page).
2. A ghost of your own best on the daily (the taps are already stored for ranked bests).
3. A friend challenge.
4. The CrazyGames leaderboard (invite-only).

Portal gaps (verified in this session):
- **Ad request after every death from the 3rd on** if no ad plays: `runsSinceAd` resets only in `adStarted`, so each
  death can lock input for up to 15 s. Ads are off in Basic Launch anyway: the fix is no ad requests in the Basic
  build, and counting from the request.
- **No gameplayStop on pause** (`pause()` in main.ts): needed for Full Launch.
- **Name hint overlaps the menu buttons** at 800×450 and touches them at 907×510 (CrazyGames frame sizes).
- **Shared IP:** 4 others opening the game during a run made an honest score "expired". Same cause as
  `OPEN_PER_IP = 8`.
- Privacy notice, preview videos, loading events, cloud save, and the CrazyGames username (Full Launch).
- One measurement had the load event at 9 s (the page was playable at 0.2 s). Recheck.
- Poki:
  - external requests need approval
  - SDK
  - Escape to pause
  - animated thumbnail
  - a 500-player test (over 3 min average, 25%+ of plays over 3 min)
  - **ask about exclusivity before launching on CrazyGames** (5-year default; seen by its research agent, not opened)

Metrics:
- The CrazyGames build has run stats off: turn them on with the privacy notice, or use ByteBrew.
- Keep going if: 80%+ of visits play 1+ minute, 5+ min average, D1 10%+, 75%+ retry after the first death.
- Our roadmap's "15% D1 = OK" is too strict; CrazyGames calls 10–15% strong.
- Basic Launch ends after 7 days and 500 plays; it can be restarted once, within the first 7 days.
