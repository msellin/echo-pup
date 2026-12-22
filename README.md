# PING — playtest build (proto-3)

One input. Each tap sends a sonar ping that lights the cave **and** kicks you upward. Seeing costs altitude.

## Run
```
npm install
npm run dev     # http://localhost:5173 (add ?debug for tuning sliders; D toggles them)
npm run build   # dist/index.html — one self-contained file to share (dist/ping-itch.zip for itch.io)
npm run sim       # simulated playtest: 6 player types x 8 people x 10 runs (people=20, key=value to try settings)
npm run fairness  # geometric check over 10,000 caves: every obstacle revealable >= 0.7 s before contact
npm test          # name rules + ISO weeks, 60 bot replays, tamper cases, golden replays (physics change without BUILD_ID bump fails)
npm run server    # game + leaderboard API + local D1 database on http://localhost:8787 (no Cloudflare account needed)
npm run test:api  # with `npm run server` running: real HTTP tests incl. attacks (reused/forged tickets, seed shopping, floods)
```

## Code map
| File | What |
|---|---|
| src/config.ts | every tuning number (all live-editable in ?debug) |
| src/cave.ts | procedural cave: ceiling/floor polylines + spikes, all as segments |
| src/game.ts | physics, rings/reveal, silence multiplier, collision, run log, fairness speed cap |
| src/render.ts | Canvas drawing (palette and timings from docs/design.md) |
| src/audio.ts | procedural Web Audio sounds |
| src/stats.ts | localStorage run log + "Copy my results" |

## Team docs
- docs/product.md: scope, success gates, **friend playtest protocol**, decision rules
- docs/design.md: visual, HUD, onboarding and sound spec
- docs/test-plan.md: QA checklist + playtest-day smoke test
- docs/marketing.md: name candidates (top pick: Pingfall, availability unchecked), pitch, thumbnail
- docs/roadmap.md: phases and gates from prototype to CrazyGames to mobile (producer review)
- docs/obstacle-review.md: obstacle shape and warning-time review (game-design expert)
- docs/visual-review.md: visual upgrade spec V1–V13 (visual-design expert)
- dev/active/: working plan, context and task list

## Decisions made while building
- Ring is world-anchored; scroll speed is capped so any hazard can be revealed ≥0.7 s before contact (`fairSpeedCap`).
- Restart tap does not ping: it resets to a hover; the next tap starts the run.
- An all-seeing bot found the first cave tuning too tight (hop ≈ 64 units vs 120-unit spike gaps). Gaps were widened to 240–340, spike clearance 150–205.
- Because ping is also thrust, staying level needs a steady ping rhythm. The multiplier steps up after 0.7 s of silence, so it rewards deliberately stretched glides. Watch this in playtests.

## Tuning from the simulated playtest (proto-2)
`sim/humans.ts` plays with bots that only see lit walls and act after a human reaction delay (180–400 ms), with aim error, attention lapses and weaker eyesight for some types. It's a sanity check, not real players.
- proto-1: slow reactors mostly died falling into the floor; nobody reached x3 (hovering needed a ping every 0.85 s but silence only paid after 1.0 s).
- proto-2: floatier (gravity 500, ping 250, fall cap 220), silence step 0.7 s, safe opening 8 s, fewer early spikes. Simulated first-run survival is about 15–30 s for every type, no early deaths under 8 s, and 56–81% of runs reach x3. Most deaths are now spikes (the skill) instead of falls.

## proto-3 (expert reviews applied)
- Obstacles (docs/obstacle-review.md): rounded rocks that light up whole, ping radius 400, top speed 270, wider hard-mode spacing. Simulated median warning went from 0.46 s to 1.0 s; obstacle deaths 68% → 51% (1,200 simulated games). `npm run fairness`: 10,000 caves, 378,284 obstacles, 0 violations, worst best-case warning 0.86 s, median 1.01 s.
- Visuals (docs/visual-review.md V1–V13): title screen with demo pings, magenta hazards remembered at 22%, wall memory fading to deep blue at 16%, filled rock behind revealed walls, contact flash, echo ring, trail, dust, vignette, hit-stop + shards death, death panel with count-up, multiplier pips, steady digits. Portrait shows a narrower world slice so the cave fills the screen.
- Daily cave: same cave for everyone per UTC date (mode button on the title/death screen), separate best per day, Share copies a result line.
- Playtest summary compares the opening 10 s of runs (pings/sec), survival, longest silence and max multiplier, first 3 vs last 3 runs.

## Live: https://ping.sellinmargus.workers.dev

## Global leaderboard (proto-3, live since proto-4)
- Boards: today's daily cave, this week (endless), all time (endless). One best score per player per board.
- No accounts: an anonymous random id in the browser + a nickname (2–14 chars, rude words filtered).
- Anti-cheat: the game records its seed and the physics step of every tap. The server (`server/api.ts`) re-plays the run
  with the same game code (`src/replay.ts`) and stores only the score it computed itself. A 9.5-minute run replays in ~70 ms.
  Bots that really play can still post; made-up scores cannot.
- Hosting: one Cloudflare Worker serves the game (`dist/`) and `/api/*`, with a D1 database (`server/schema.sql`).
  Needs Workers Paid (free plan's 10 ms CPU limit is too tight for long replays).
- Builds for other hosts: `npm run build:itch` makes dist/ping-itch.zip pointed at the live server. `PING_API=off` hides the leaderboard.
- Deploy: `npx wrangler login`, `npx wrangler d1 create ping`, paste the id into wrangler.toml, `npm run deploy`.
- wrangler is pinned to 4.86 because newer versions need Node 22 (this machine has Node 20).

## proto-4 (ChatGPT audit fixes)
- Fairness is now enforced by the generator: an obstacle that cannot be revealed 0.7 s before contact by the best possible
  ping is never placed (src/fairness.ts, shared with `npm run fairness`). Current tuning: 0 refused, 0 violations in 10,000 caves;
  with a stricter 0.95 s rule the guard refuses ~12% of rocks and still leaves 0 violations.
- Pausing no longer zeroes downward speed (it was a free move via tab switching).
- Death log: fatal wall is bright / fading / memory / never, plus brightness at impact and ms since last lit; full config per run.
- Results summary only compares runs of the current build, needs 8 runs for first-vs-last.
- Collision size documented in docs/design.md (5-unit circle, deliberate graze forgiveness).

## proto-5 (two external red-team reviews applied)
- **Seed tickets:** the server picks every ranked run's seed and signs it (HMAC, Worker secret `TICKET_SECRET`). A score
  needs an unused ticket, issued at least as long ago as the run lasted and under 24 h ago. This stops seed shopping,
  instant offline solving, one run posted under many ids, and re-posting an old run in later weeks. The game fetches
  the next ticket during the current run, so restarts stay instant; offline runs are played but not ranked.
- **Rate limits** per IP: 60 tickets/min, 30 scores/min. Errors always return JSON with CORS. Player id travels in a
  header, never the URL. Each player has a short public tag (#k3f) so copied names can be told apart.
- **Names:** one shared rule set (src/names.ts) in game and server: accents stripped, look-alike letters mapped, mixed
  alphabets and invisible characters refused, staff names reserved, short words matched whole (Dickens, Grape OK).
  A refused name never deletes a run; the game checks the name before saving it.
- **Fairness:** a ping only counts if its upward kick still lets you pass a ceiling rock; no rock right where a sharp turn
  bends. 10,000 caves: 0 violations of either rule.
- **Fixes:** ISO week labels (showed W51 for W52, "W00" on 1 Jan); daily best saved under the run's own day; old browsers
  (no `roundRect`) no longer freeze at the first death; render interpolation for 120/144 Hz screens; "TAP TO GO" on the
  retry screen; stale ranks never shown; ?debug-tuned runs not submitted; average multiplier logged (G4 now uses it).
- **Admin:** hide a cheater: `npx wrangler d1 execute ping --remote --command "DELETE FROM scores WHERE name = '…'"`.

## Playtest stats (automatic)
Each finished run's stats (the same fields "Copy my results" used to copy: survival, pings, multipliers, what killed
you, retry delay; no taps, no device details) are sent anonymously to `/api/run` and stored in D1 (`runs` table). The
title screen says so. Leaderboard names show up in the report if the player set one.
- Report: `npm run results` (live) or `npm run results -- --local`; `--build proto-4` for an older build. Prints per
  player and checks the playtest gates from docs/product.md.
- Off with `PING_TELEMETRY=off` (use this for the CrazyGames build) and whenever the API is off. "Copy my results" only
  shows where stats are off, or with `?debug`.
- Delete everything for one build: `npx wrangler d1 execute ping --remote --command "DELETE FROM runs WHERE build='proto-5'"`.
