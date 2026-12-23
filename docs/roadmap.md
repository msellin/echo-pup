# Echo Pup roadmap: next tasks (2026-12-22, from both Prompt 5 and both Prompt 6 replies)
Why each item is here: `docs/new-modes-review.md`, and `docs/power-ups-review.md` for section 6. Nothing below is approved or started; the owner picks. One at a time,
tested with real people before the next. Sizes: S = hours, M = a day or two, L = more.

**Owner's direction (2026-12-22): keep the game simple.** Add nothing to the core game, no pickups for now. Keep people coming back with
different levels and caves. The empty space on desktop screens is fine: the simplicity is part of the charm.

## 0. Now (2026-12-22): a reason to play again. Waiting for the owner's go
- [x] **Robots label themselves:** two rules at submit and every 5 minutes (server/bots.ts).
- [x] **Start screen (S-M), released 2026-12-23:** two buttons that start the game, Daily first; no start by tapping the background. Only 2 of 44 players began with
      the Daily. "Add to home screen" on the start screen after the first run. `docs/start-screen-plan.md`
- [x] **Leaderboard, small version (M), released 2026-12-23:** reasons to submit, to play again and to come back (week race in the Daily), clean window, My stats page.
      `docs/leaderboard-plan.md`; the larger version is parked in `docs/leaderboard-plan-full.md`.
- [ ] **Then: a Daily cave you can finish (L, 8-12 days):** ends as a win at 500 m, three stars, checked caves so days are equally hard.
      Done: checked caves (`docs/sim-pool.md`, from the cave of 2026-12-24) and the win rule (off, `ESCAPE.from` in src/config.ts). The win and
      crash screens, stars and quiet flights are built too. Left: the switch-on on a Monday. `docs/three-modes-plan.md`, section 1. Whole plan 9.1 from five reviewers, 8.6 and 8.9 from two newcomers.
- [ ] **Two weeks of numbers, then the Way home (L, 8-11 days):** ten short caves with an ending, as a third mode; caves 1-3 to friends first. Same plan, section 2.
- [ ] **Later, if people finish them:** moths to catch in the caves (no points), five more caves. Not planned: weekly levels, a collecting mode, weekend
      caves, friend duels, badges, daily missions, accounts. Scores: `docs/third-mode-options.md`, `docs/winning-ideas.md`

- [ ] **44 ideas scored (2026-12-23), nothing approved:** `docs/ideas-review.md`. Top: group board after a run + invite 8.6, lights-on crash 8.2, lights-out opening 7.9,
      CrazyGames 7.7, posts on Show HN / Reddit / itch.io 7.7. Accounts: `docs/accounts-review.md`.

## 1. First: beginners survive the start
- [x] **Soft walls in the opening (proto-8, 2026-12-22).** docs/sim-soft-walls.md.
- [x] **Shorter opening tested with them:** worse for slow learners, so it stays at 1600.
- [ ] **Watch 5 new people play without explaining (owner),** including the 70-year-old. Count runs until the first rock.
- [x] **Numbers in `npm run results`:** new players past the first rock within 5 runs, runs in the first visit, visits over 1 minute,
      later-day return, taps per second, soft-wall touches, home-screen use.

Go on when at least 60% of new players pass the first rock within 5 runs.

## 2. Then: visible progress
- [x] **Multiplier reached + one next goal on the result screen.**
- [x] **Named places:** First rock, The Narrows 250 m, Deep Dark 600 m, The Abyss 1200 m, World's End 2500 m (src/places.ts).
- [x] **Personal records** at the bottom of the leaderboard: deepest, longest silence, best multiplier, days this week. This device only.
- [x] **Home-screen app (PWA)** with a suggestion on the result screen after 4 runs (src/install.ts). iPhone: a picture guide. Name and bests may
      start empty there on iPhone. Not tested on real phones yet.
- [ ] **Notifications (owner's question 2026-12-22), only if he wants them:** opt-in, rare ("new levels are out"). Android: browser or app;
      iPhone: only from the home screen, iOS 16.4+. Needs a server part and a table of subscriptions. After seeing how many install it.

## 3. New mode: Levels
- [ ] **Five test levels behind a private link (M).** 12-30 s each, start close to the action, one lesson each, generated and then
      hand-picked, finishing opens the next, offer to skip after 5 fails. *Both.*
- [ ] **Make caves differ by shape alone (part of the five):** wide, narrow, downhill, uphill, many rocks, long quiet stretches. No new objects.
- [ ] **Decide the stars on paper first (S):** finish + two score targets is the simplest. Tap targets do not separate players on level
      ground. Silence goals must stay under about 2.2 s.
- [ ] **Later, if plain levels work:** warm air columns (M), moths (M, see section 6), side caves opened with stars (M).
- [ ] Grow to 12-15 levels only if at least 40% of those who start level 1 finish level 5.

## 4. Friends and the Daily
- [ ] **Mark where a friend died in the challenge cave (S), then their ghost (M),** seen only when your ping hits it. Risk: it shows the
      safe route. *Both.*
- [ ] **Daily twist or daily mission (M):** one named rule or goal a day, same for all; try three over a week. *Both, in different forms.*
- [ ] Shared group distance (M): only if a hand-made version in the training group is fun. *Claude.*

## 5. Later, only with returning players
- [ ] Cosmetic bats earned by playing (S-M), never with different physics.
- [ ] Themes and seasons (S-M), best with a new cave rule. No Christmas this year.
- [ ] Unlock systems, more than 15 levels, mobile apps.

- [ ] **Easy / moderate / hard in Endless (owner's idea, not now):** all five reviewers said no: Endless already gets harder with distance, and three lists would
      split about 20 players a day. Revisit as one "Hard" start if good players ask. `docs/difficulty-idea.md`
- [ ] **Live counters on the start screen (owner's idea):** scored 4.6 of 10; low numbers can put people off. Perhaps "games in the last 24 hours" on a stats
      page once there are 100 a day. `docs/counters-plan.md`

## 6. Maybe later: Moth Hunt (working name; the power-up idea)
Parked by the owner's direction above. Look at it again only if Levels work and people ask for more.
- [ ] **Moths only, behind a hidden link, no leaderboard (M).** Same moths as in Levels. 5-10 friends: 5 minutes of Endless, 5 of moths,
      then free choice. Stop if fewer than half choose moths, or their average multiplier drops by more than 0.15. *Claude; ours to start with.*
- [ ] **Then Hush and Soft Wings with one free tap (S each).** Three free taps is too strong. *Claude, corrected by us.*
- [ ] **Later: True Dark (S), a "less sight for a reward" pickup (S).** Always the player's choice, never a surprise. *Both.*
- [ ] Own leaderboard and server replay (M) only if the test works. Endless and Daily stay as they are.

**Decided against (both replies):** streaks that reset, energy, lives, paid continues, random boxes, nagging notifications, fake
near-misses, bats with better abilities, insects as plain coins,
pickups that light the whole cave, purely bad or surprise pickups.

---

# PING roadmap: prototype to portal hit to mobile

The owner works on this in spare time. Effort is counted in **evenings** (about 2–3 h) and **weekends** (about 2 days). Each phase ends with a **GATE**: the evidence needed to go on, and what makes us stop. Don't start a phase before the previous gate passes. Numbers marked *provisional* are the owner's own targets, not industry benchmarks.

The earlier 21-day plan (physics, obstacles, feel, release, retention) had the right order but assumed full-time days and no kill test. This roadmap keeps that order and puts a gate between each block.

## Phase 0: done (honest)
- Grey-box proto-2 (TypeScript + Canvas, about 21 KB single file): procedural cave, ping = light + recoil, wall memory fade, silence multiplier, instant restart, local run log with "Copy my results", debug sliders.
- Simulated playtest (`npm run sim`): bots with human reaction delays. It is a sanity check only; no real stranger has played yet.
- Opening length and first-run rescue experiments (`npm run opening`): [sim-opening-rescue.md](sim-opening-rescue.md). Nothing shipped yet.
- On GitHub and as a shareable link. Not yet tested on real phones against docs/test-plan.md.
- **Known problem:** players first see deadly spikes about 0.46 s before impact. That breaks our own 0.7 s rule (docs/product.md) and would fail G3 ("I couldn't see it"). It is being fixed now.
- "Days 1–3: physics" from the old plan is about 80% done. Feel is tuned by bots, not by hands.

## Phase 1: friends playtest (about 4–6 evenings plus 1–2 weeks of calendar time)
**Minimum before handing it to anyone:**
1. Fairness fix: every lethal shape revealable ≥0.7 s before contact. Prove it with a headless check over 10,000 seeds that fails the build on any violation. Softer, rounder obstacle shapes only if docs/obstacle-review.md recommends them.
2. Death screen shows *what* killed you (the struck segment in red, cave revealed) so players can blame themselves.
3. Visual pass, *minimum only*: the docs/design.md palette, glow and ring readability. Apply docs/visual-review.md items that affect readability; postpone the rest to Phase 2.
4. Run the playtest-day smoke test in docs/test-plan.md on one iPhone, one Android phone and one laptop.
5. Debug panel unreachable without `?debug`. Build ID bumped (`proto-3`) and frozen for the whole round.
6. itch.io page (private or unlisted) or the existing link. One URL for everyone.

**Then:** run the protocol in [docs/product.md §3](product.md) with 8–10 first-time players and score G1–G5 there. Don't change the build mid-round.

**GATE 1:** apply the Continue / Tune / Kill rules in docs/product.md §4 exactly as written. At most 2 tune rounds (about 2 evenings each plus 5 new friends). **Stop** if it hits Kill: archive it, write a one-page post-mortem and take the lesson to the next idea. That is a good result for about 10 evenings of work.

## Phase 2: the real game (about 4–6 weekends)
Only if Gate 1 says Continue. Ship order:
1. **Daily seeded cave.** One seed per UTC date, the same cave for everyone, plus endless mode. Local personal best per mode. The share text gives the date, score and longest silence, with no link spam. This is the retention hook; build it first.
2. **Final name and look.** Pingfall is the top pick in docs/marketing.md; check name availability first (VERIFY). Final palette, ship shape, death and new-best feedback, cover tile and 5 s clip.
3. **Audio.** Ship the sound table in docs/design.md, then one ambient drone layer. Don't add music unless playtesters ask for it.
4. **Onboarding.** The no-text start in docs/design.md §5. Measure it (below); don't add tutorial screens.
5. **Settings (one small overlay):** mute, reduced flashing (no full-bright flash, softer ring, no screen shake), high-contrast walls, and maybe a left-handed HUD. Keep them in localStorage.
6. **Analytics events,** anonymous and counts only: `game_load`, `first_input_ms`, `run_start`, `run_end` {duration, distance, score, pings, longest_silence, death_cause, revealed_state, reveal_to_impact_ms, mode}, `restart_ms`, `session_end` {runs, total_s}, `settings_change`, `share_click`. Use the portal SDK's analytics if it has them (VERIFY); otherwise use a privacy-friendly counter with no cookies. Check consent and GDPR needs for EU players (VERIFY).
7. **Performance budget:** 60 fps on a mid-range Android phone from about 2021 with 4 rings. First playable in under 2 s on 4G. Total size under 500 KB including audio code. No external requests except the SDK.
8. **CrazyGames requirements (all VERIFY against their current developer docs):** SDK init, `gameplayStart`/`gameplayStop` (or the current equivalents), loading events, ad-break hooks that mute audio and pause the game, required cover/thumbnail sizes, a ban on external links, keyboard and mouse support on desktop, mobile support flag, iframe sandbox behaviour (localStorage may be partitioned, so fall back to SDK data storage), and any review or quality bar for "basic launch". Check Poki's very similar list separately (Poki is invite/selective; VERIFY).

**GATE 2:** 5 *new* strangers (not round-1 friends) play the release candidate. It passes if G1–G3 still pass and median session ≥3 runs. Bot-checked fairness at 0 violations, and the budget met on a real mid-range phone. **Stop and fix** if polish made it harder to read (G3 drops). Pull visual effects back before adding anything.

## Phase 3: portal launch and retention test (about 2 evenings, then 3–4 weeks of watching)
- Submit to CrazyGames first (VERIFY the current submission flow: basic/soft launch, then a wider launch if metrics hold). Post on itch.io at the same time for a public link.
- **Metrics,** all *provisional* targets:

| Metric | Weak | OK | Hit signal |
|---|---|---|---|
| Played ≥1 run after load (load → first input) | <70% | 80% | 90%+ |
| Median runs per session | <3 | 5 | 8+ |
| Median session length | <2 min | 4 min | 8+ min |
| Next-day return (D1, if the portal reports it; VERIFY) | <10% | 15% | 25%+ |
| Daily-mode share of sessions after week 1 | <10% | 20% | 35%+ |

- **What to change, by result:** low first input → start screen and first-tap prompt. Few runs → early deaths (check `death_cause` and `reveal_to_impact_ms` in the first 15 s), restart speed. Short sessions → difficulty ramp and the multiplier payoff. Low D1 → daily cave visibility and the "come back tomorrow" end screen. Change one thing per portal update and give each 1 week.

**GATE 3:** at least "OK" on runs and session length after 2 iterations → Phase 4. Mostly "Weak" after 3 iterations → leave it live, stop active work, no mobile port.

## Phase 4: monetisation and mobile (web: 1–2 weekends; mobile: 3–5 weekends)
**Web monetisation (portal rules VERIFY):**
- **Rewarded revive:** offered once per run, only after the player passes their personal best or after ≥45 s. Never in the first run of a session, never in daily mode (it keeps the shared leaderboard honest). Respawn into a 2 s slow-mo hover with the cave revealed.
- **Midgame ads:** only on the death screen, using the portal's own rate limiting (VERIFY minimum gap; assume no more often than every ~3 minutes). Never during a run, never on the first death. Mute audio and pause during every ad.
- Watch whether runs per session drop after ads go in. If more than 15% fewer, reduce how often ads show.

**Mobile port:**
- Capacitor wrapping the same build (smallest change; VERIFY current version). Use a native ad SDK, AdMob or similar, for rewarded ads only.
- Store needs (VERIFY): Apple developer fee and Google Play fee, privacy labels / data safety form, ATT prompt only if ads track, age rating, screenshots per device size, the Google Play closed-testing requirement for new personal accounts (VERIFY tester count and days).
- **Touch:** tap anywhere, act on touch start (no click delay), safe areas, portrait-first layout. No on-screen button except mute/settings in a corner that does not ping.
- **Haptics:** a light tick on ping, a medium buzz on death, a double tick at a new multiplier step. Respect the system setting and add a toggle.
- **Mobile-only work:** pause on app background, offline play, daily seed from device date (accept the clock-change cheat), Game Center / Play Games leaderboard for the daily mode (optional, later).

**GATE 4:** mobile only if web D1 is "OK" or better. The store is a weaker discovery channel for an unknown solo game than portals are, so port only what already retains players.

## Cut list (tempting, don't build)
- **Coins, currencies, shops, upgrade trees, skins store:** they muddy a pure skill score and cost weeks. The old plan agreed.
- **Power-ups (shields, radar):** they remove the core tension of "can you afford to look?". (Moth Hunt above avoids these.)
- **Levels or hand-made stages:** the daily seed already gives a shared, fresh cave for almost no work.
- **Accounts, cloud saves, own server leaderboards:** use portal and store services if needed.
- **Story, characters, multiple biomes:** one biome done well. A second palette at most, after Gate 3.
- **Multiplayer or ghosts:** fun but big. Reconsider only after Gate 3, as "race yesterday's best ghost".
- **New obstacle types for variety:** add only what fairness and readability reviews ask for, each proven by the seed check.
- **A Steam version:** wrong audience for a 2-minute arcade loop.

## Risks and the cheapest test for each
| Risk | Cheapest test |
|---|---|
| Deaths feel unfair (G3) | Headless 10,000-seed reveal-time check + death cause/revealed state in the run log |
| Players just spam ping; silence never matters | Phase 1 G4 + question 3; compare pings/sec, first 3 runs vs last 3 |
| Fun for friends, ignored by strangers | Gate 2 with 5 strangers before any portal work |
| Neon visuals unreadable on small or dim phones | Play 3 runs at minimum brightness on the cheapest phone you can borrow |
| Portal rejects it on SDK or tech rules | Read the current CrazyGames docs and run their SDK test/QA tool (VERIFY) before polishing |
| Name taken or confusing | 20-minute search: portals, app stores, trademarks, domain, before final art |
| Ads kill the loop | A/B with and without ads for 1 week if the portal allows; otherwise before/after |
| Owner burnout | One gate at a time; if a phase overruns 2× its estimate, cut scope, don't extend |
