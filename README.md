# Echo Pup (formerly PING) — playtest build (proto-3)

One input. Each tap sends a sonar ping that lights the cave **and** kicks you upward. Seeing costs altitude.

## Run
```
npm install
npm run dev     # http://localhost:5173 (add ?debug for tuning sliders; D toggles them; PORT=5199 npm run dev for a second copy)
npm run build   # dist/index.html — one self-contained file to share (dist/ping-itch.zip for itch.io)
npm run sim       # simulated playtest: 6 player types x 8 people x 10 runs (people=20, key=value to try settings)
npm run pool      # about-equal Daily caves -> server/.pool/caves.sql, secret, never committed (docs/sim-pool.md)
npm run test:pool # cave pool on a local D1
npm run fairness  # independent check, 2,000 caves: 0.7 s warning, escape search (first 10 caves), wall bends near rocks
npm test          # name rules + ISO weeks, 60 bot replays, tamper cases, golden replays (physics change without BUILD_ID bump fails)
cp .dev.vars.example .dev.vars   # once, on a fresh clone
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
| src/groups.ts | group boards, challenge links, Share (all DOM built there, same neon panel look as the leaderboard) |
| src/deathpanel.ts | the submit and result screens after a run (docs/death-flow.md) |
| src/icons.ts | the SVG icon set (no emoji in the UI) |
| src/ui.ts | shared overlay motion (exit fades, bottom-row fades) and the UI click-sound hook |
| art/fonts/ | Chakra Petch 600/700, subset woff2, inlined by build.mjs (licence: art/fonts/OFL.txt) |
| server/pool.ts, sim/pool.ts | the pool of checked Daily caves: serving it, making it (docs/sim-pool.md) |
| server/groups.ts, server/pages.ts | group + challenge API; /g and /c pages with per-link Open Graph tags |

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
- One tap retries (2026-12-22): the restart tap resets and starts the run with its ping, after a 0.4 s death lock. See docs/design.md §3.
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

## Live: https://echopup.pages.dev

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
  needs an unused ticket, issued at least as long ago as the run lasted and under 24 h ago. This stops choosing your
  own seed, instant posting, one run posted under many ids, and re-posting an old run in later weeks. It does NOT stop
  someone from waiting out a ticket's run length and solving that cave offline (see proto-6 limits below).
- **Rate limits** per IP: 60 tickets/min, 30 scores/min. Errors always return JSON with CORS. Player id travels in a
  header, never the URL. Each player has a short public tag (#k3f) so copied names can be told apart.
- **Names:** one shared rule set (src/names.ts) in game and server: accents stripped, look-alike letters mapped, mixed
  alphabets and invisible characters refused, staff names reserved, short words matched whole (Dickens, Grape OK).
  A refused name never deletes a run; the game checks the name before saving it.
- **Fairness:** a ping only counts if its upward kick still lets you pass a ceiling rock; no rock right where a sharp turn
  bends. 10,000 caves: 0 violations of either rule. (Both rules replaced in proto-7.)
- **Fixes:** ISO week labels (showed W51 for W52, "W00" on 1 Jan); daily best saved under the run's own day; old browsers
  (no `roundRect`) no longer freeze at the first death; render interpolation for 120/144 Hz screens; "TAP TO GO" on the
  retry screen; stale ranks never shown; ?debug-tuned runs not submitted; average multiplier logged (G4 now uses it).
- **Admin:** hide a cheater: `npx wrangler d1 execute ping --remote --command "DELETE FROM scores WHERE name = '…'"`.

## Playtest stats (automatic)
Each finished run's stats (the same fields "Copy my results" used to copy: survival, pings, multipliers, what killed
you, retry delay; no taps, no device details) are sent anonymously to `/api/run` and stored in D1 (`runs` table). The
title screen says so. Leaderboard names show up in the report if the player set one.
- **Visit counter:** each page load adds one to today's `visits.n`, and its first run adds one to `visits.ran` (`/api/visit`,
  table `visits`: two numbers per day, nothing about who). `npm run results` prints visits without a run.
- Report: `npm run results` (live) or `npm run results -- --local`; `--build proto-4` for an older build. Prints per
  player and checks the playtest gates from docs/product.md.
- Off with `PING_TELEMETRY=off` (use this for the CrazyGames build) and whenever the API is off. "Copy my results" only
  shows where stats are off, or with `?debug`.
- Delete everything for one build: `npx wrangler d1 execute ping --remote --command "DELETE FROM runs WHERE build='proto-5'"`.

## proto-6 (second red-team round)
- **Runs are never lost to a server hiccup:** the server replays first, then spends the ticket and writes the score in
  one transaction. A database error leaves the ticket unspent (503, the game retries). The same player re-sending
  after a lost reply gets the success again.
- **Tickets are bound to a player** and recorded when issued. Only the newest 3 open tickets per player (10 in a Daily cave with a way out) and 64 per IP (200)
  (per mode) stay valid; at most 1,000 scores from 200 different players, 3,000 game starts and
  1,000 page visits per IP per day (`server/quota.ts`). The daily cave's seed is keyed with the server secret, so
  it can't be solved before the day starts, and the daily board closes at midnight UTC.
- **Known limit:** offline solving of a held ticket after waiting out its run length stays possible. Review the top of
  the boards by hand.
- **Game:** ticket fetch retries (2 s → 60 s) and switches an idle ready screen to the ranked cave ("GETTING RANKED
  CAVE…"); two taps in one physics step count as one; a ticket older than 20 h is swapped at the first tap; unsent runs
  keep the best per board; a second tab can't lower the saved best; every ?debug control marks the run tuned.
- **Names:** words split on _ . - and camelCase; small capitals, Armenian and other look-alikes mapped; unknown Latin
  look-alikes and mixed alphabets refused; staff words blocked as any word ("Admin 1"); short words only as whole words
  so Spicer, Nazia, Fukuda, Dev and "Rider 455" pass; Indian scripts allowed; common Estonian/European insults.
- **Server:** leaderboard reads rate-limited (120/min/IP) and cached 15 s; player tags are 6 chars keyed with the secret;
  run stats moved to `runlog` (hashed IP, 400/IP/day, 30-day expiry).

## proto-7 (fairness redesign, review group C)
- **Escape rule** replaces the kick-arc rule, for ceiling and floor rocks alike. A player who only starts reacting
  0.45 s before a rock may be anywhere in the gap, at any point of a ping cycle (30 start states). A search over every
  tap/no-tap choice, 30 per second, with the game's own physics and collision (earlier rocks solid), finds which can
  get past. A rock is placed only if at least 80% of the states that could pass without it still can. The old rule
  refused ceiling rocks just for touching the floor afterwards: ceiling/floor went from 219/422 to 351/357 (20 caves).
- **Turn rule** measured on the real wall lines: no rock where a wall's slope changes by more than 0.65 within 3
  columns (max slope 0.4, so only near-reversals), from 140 units before the rock; after a rock the cave keeps its
  course for 140 units. Replaces the target-based `turns[]` check.
- **Independent check:** `npm run fairness` no longer calls the generator's rule. Its own tick-exact clock, the game's
  `distPS` against every segment, a separate brute-force escape search, and wall bends on the real jittered walls.
  It does catch broken caves: with the guard off and 25-40 unit openings it flags 7 unavoidable rocks.
- **Effect** (simulated players): first-run survival 22.1 s -> 25.8 s, older players dying in under 8 s 17% -> 0%,
  about 10% more rocks. Generation: about 3 ms per rock, 2 ms per frame at p99.9; a 427 s replay takes 0.44 s.
- `npm run fairness` (2,000 caves, 69,308 rocks, 34,653 ceiling / 34,655 floor): 0 warning fails (worst 1.00 s),
  escape search on 348 rocks: 0 below 0.8 (worst 0.92); wall bend near rocks p99 0.63, max 0.79.

## Bat character + chirp (after proto-7, visual/sound only, same BUILD_ID)
- The yellow arrow is now a small side-on bat (both Echo Pup visual reviews): yellow body with two ears and an eye,
  one amber wing (amber is used nowhere else, so it never mixes with wall/hazard colours). The wing beats down 70 ms
  and back up 110 ms on each ping, is held up while gliding, and beats slowly on the title screen. Death adds two amber
  wing pieces to the red shards. Collision is unchanged (circle of radius 5 at the body centre); charge ring 16 -> 20.
  `?arrow` shows the old arrow, for the arrow-vs-bat playtest comparison.
- Ping sound: a short 2800 -> 1100 Hz chirp over a quieter sonar body (0.35 -> 0.22), 2400 Hz overtone removed,
  ±3% pitch per tap.
- Simulated playtest on proto-7 caves, 1,200 runs (6 types x 20 people x 10): first-run survival 26.8 s, unseen
  deaths 3%, obstacle deaths 51%, 89% reach x3.

## Echo Pup rebrand (owner 2026-12-22: "Go with Echo Pup")
- Title wordmark ECHO PUP (shrinks to fit narrow phones); the page title "Echo Pup: fly the dark by sonar"; meta
  description, Open Graph and Twitter tags; favicon inlined as SVG; `og.png` (1200x630), `icon-180.png`,
  `icon-512.png` made from `art/*.svg` (`rsvg-convert`) and copied next to the page by `npm run build`.
- Title screen: the bat hangs upside down under a small ledge and flips upright within 160 ms on the first tap.
- Unchanged on purpose: the action is still "ping" ("TAP TO PING"), the repo, the Worker and its URL
  (echopup.sellinmargus.workers.dev), BUILD_ID and the leaderboard.
- Name checks (exact "Echo Pup"/"EchoPup"): none found on Google Play, Apple search, Steam, CrazyGames; itch.io and
  Poki not properly checked; USPTO/EUIPO trademark search not done (forms don't load for automated checks).
  Similar: "Echo Puppy" (a virtual dog app on the App Store, unverified), "Echo Pup" creature in Slime RNG.

## Death screen and HUD fixes (2026-12-22, from the six reviews)
- One-tap retry, death reason, one next target, `NEW BEST +N`, portrait panel kept off the fatal rock, `x3` beside the
  bat, left safe area, reduced motion, daily "New cave in …" countdown, canvas text 14 px or more. Visual and input
  only: physics, cave generation and BUILD_ID are unchanged.

## CrazyGames build and portal covers (2026-12-22)
- Privacy: while the death panel asks for a name, a line under the field says what is saved (both builds, EN/ET). Full
  text in `docs/crazygames.md`.
- Submission kit (their requirements, checks, store texts, upload steps): `docs/crazygames.md`. Preview videos:
  `art/video/` (frame-by-frame renders of real play, tapped by an autopilot; no leaderboard traffic).
- `npm run build:crazygames` -> `dist-crazygames/index.html` + `echo-pup-crazygames.zip` (upload this). Our play stats
  off, leaderboard on (our own server: allowed for a Basic Launch, which forbids only external logins, app-store links
  and cross-promotion). Loads the CrazyGames SDK v3 in <head>; src/portal.ts: `gameplayStart` on run start,
  `gameplayStop` at death, follows the portal's `muteAudio` setting, asks for a midgame ad on the death screen from
  the 3rd death on (CrazyGames decides the real frequency; ads only run under a Full Implementation). During an ad the
  game is muted and ignores taps. Off their domain the SDK reports "disabled" and the game runs as normal.
  Tested with `?useLocalSdk=true` on localhost: start/stop paired per run, test ad on the 3rd death, play resumes after.
- Share picture and covers come from one source, `art/poster.html`; `scripts/art.sh` renders every size. After changing
  `og.png`, raise `?v=` in index.html so Facebook and Messenger fetch it again. `share-square.png` is for Instagram posts.
- Covers in `art/`: `cover-1920x1080`, `cover-800x1200`, `cover-800x800` (title only, no borders,
  logos or other text, per CrazyGames' cover rules) and `poki-tile-800` (no text, for Poki).
- Their docs also ask for a privacy notice if a game collects personal data beyond their SDK events: our leaderboard
  stores a chosen nickname and a random player id (no stats in this build). Decide before submitting.

## Optional name on the start screen (owner 2026-12-22: "so we get more scores")
- A small "Your name (optional)" field under TAP TO PING, shown only while no name is saved; same rules as the
  leaderboard panel; runs already played are sent once a name is set. Typing in it never starts a run (Space is a
  letter there). Tapping anywhere else starts the game as before, so the one-tap start is unchanged.
- `docs/review-prompts.md` Prompt 4: research prompt for making the game more challenging and a community thing in a
  CrossFit Facebook group.
- Touch screens held upright show "↻ Turn your screen sideways to see further ahead" under the tagline for the first
  5 visits (landscape shows more cave ahead). Detected with the `(pointer: coarse)` media query, as CrazyGames asks.
  Checked by eye: phone 375x812 upright, tablet 768x1024 upright (title + mid-run), 1024x768 sideways.

## Shared networks and CrazyGames Basic Launch (2026-12-22, from the review round)
- Shared Wi-Fi (gym, office): open run tickets per IP 8 → 64, accepted scores per IP per day 300 → 1000, per-minute
  limits about 4× (wrangler.toml). Reviews measured honest scores dropped as "expired" from ~5 phones on one network.
  The per-player limit of 3 open tickets is unchanged.
- CrazyGames build: no ad requests unless built with `PING_ADS=on` (Basic Launch has ads off). The ad counter now
  counts from the request. Pausing mid-run sends `gameplayStop` (`portalPause`); the resume tap sends the start
  again. Their SDK delays a start that comes within 1 s of a stop.

## Start-screen layout (2026-12-22, engagement review fixes)
- Tagline variant 1 is now "Tap to fly. Ping to see." (replaces "Stay silent. Fly blind."; index unchanged, so runs logged
  earlier with `tagline=1` belong to the old line).
- Mode switch is an `Endless | Daily` toggle with the current mode lit. `?mode=daily` (or `endless`) opens that mode, for
  group links; like the toggle, it is remembered for later visits.
- Bottom of the screen is one column (copy button, toggle + 🏆 + Share, stats notice), so nothing overlaps. The name field
  sits under TAP TO PING; on short landscape screens (max-height 520px, min-width 600px) it moves into the button row and
  its hint is hidden.
- Mute is top-left (safe-area aware) and hidden during a run (M still works).
- The stats notice is HTML (title screen and leaderboard panel), shown only in builds that send stats.
- Leaderboard (endless) opens on All time while This week has fewer than 10 entries, else This week. A line under the tabs
  says which mode each tab ranks (week and all time are Endless). Without a name, your own local best shows as a dim
  "add a name to rank" row.

## Group boards, challenge links, Share (2026-12-22)
For any group (a gym, an office, a class, friends). No accounts: anonymous player ids plus the chosen name.
- **Make a group**: 🏆 Leaderboard → "👥 Make a group board". Name: same rules as nicknames, up to 24 characters. Gives
  an **invite link** `/g/<code>` (14 random characters, ~69 bits) and a separate **admin link** `/g/<code>#admin=<secret>`
  (128 random bits; only its SHA-256 is stored, never derivable from the code; the `#` part never reaches server logs).
  Up to 5 groups per IP a day.
- **Join**: opening `/g/<code>` loads the game in today's daily cave and asks "Join <group>?" (asks for a name only if
  none is saved; the name is saved only once the join or create succeeds). One group per player; joining another leaves
  the old one; Leave is on the board. 40 joins per IP a day. "Not now" keeps the invite for 7 days: the 🏆 panel then
  offers "👥 Join <group>".
- **Board**: Play today's cave (switches to Daily) / Invite / Leave group first, then today's cave ranked within the group (best score per player, "try 4" = scored runs today),
  "12 of 31 have played today", and week points: 1 per day played + 3/2/1 for that day's top three (Mon–Sun, UTC).
  Scores are the normal server-verified ones; groups only filter by player id.
- **Admin link**: rename the group, hide (or show again) an entry. Nothing else. A hidden player who leaves and joins
  again stays hidden.
- **Share** (death screen, every mode): "🦇 Echo Pup · <date> / <best of today> (#2 of 12 in <group>) / Beat me: <link>".
  Native share sheet if there is one, else clipboard, else a text box (sized to its text) with a Copy button. In the daily cave with a name, the
  link is a **challenge link** `/c/<id>` (signed, stateless: day, score, name): it opens that day's cave with a
  "Beat Kristi's 1,240" target (turns green when beaten; the daily death panel shows how far off you are); after that
  UTC day it says "Kristi's <day> cave has closed. Try today's." The pill sits in the top row on short landscape
  screens, and the title moves down to clear it in portrait.
- **Link previews**: the Worker serves `/g/*` and `/c/*` as the normal page with per-link `og:title`/`og:description`
  ("Kristi flew 1,240. Beat that." / "Same cave for everyone today. One button. No sign-up."), `og:image` stays og.png.
- **Platforms**: groups, challenge links and our URL in Share only when `PORTAL === ''` (own site, itch.io; links point
  to the API host, i.e. the live site). Portal builds (CrazyGames, Poki) forbid links off their site and Poki blocks
  external requests: no group UI there, and Share copies the score text without any URL.
- **Database**: `server/migrations/0001_groups.sql` adds `groups` and `group_members` (idempotent). `npm run db:local`
  applies it locally; for the live database run
  `npx wrangler d1 execute ping --remote --file=server/migrations/0001_groups.sql` once before deploying this build.
- **API**: `POST /api/group`, `GET /api/group/<code>`, `POST /api/group/<code>/join`, `POST /api/group/leave`,
  `POST /api/group/<code>/admin`, `POST /api/challenge`, `GET /api/challenge/<id>` (details at the top of
  server/groups.ts). New rate limit binding `GROUP_LIMIT` (20/min per IP) for create, join, admin and challenge.
- Tests: `npm test` (week points, group names) and `npm run test:api` sections 11–14 (codes, joins, one group per
  player, admin secret, hide, tampered challenge, OG tags, create limit). Checked by eye at 375x812 and 1024x768:
  create → join from a second origin → board → challenge link (open and closed day) → admin hide.

## Address: echopup.sellinmargus.workers.dev (2026-12-22)
- Public address is the tiny `echopup` Worker (`edge/echopup/`), which forwards every request unchanged to the game
  Worker `ping` (service binding). The game Worker keeps its secret (which seeds the daily cave), D1 and limits, so
  nothing reset. Deploy order for a fresh setup: `npm run deploy` (game), then `cd edge/echopup && npx wrangler deploy`.
- The old `ping.sellinmargus.workers.dev` 301-redirects every page (including `/g/…` and `/c/…` links) to the new
  address; its `/api/*` keeps answering for open tabs and older builds. `run_worker_first = true` so the Worker sees
  page requests too, and serves assets via `env.ASSETS`.
- Player data in the browser (name, best, player id) is per address, so players who played on the old address start
  fresh locally; their scores stay on the boards.
- A custom domain later: attach it to the `echopup` Worker; nothing else changes.

## Death panel 2.0, type, transitions, icons (2026-12-22, polish review 2 items 1, 2, 4, 5)
- **Font:** Chakra Petch 600 and 700 by the Chakra Petch Project Authors (Cadson Demak), from google/fonts, licensed
  under the **SIL Open Font License 1.1** (art/fonts/OFL.txt). The OFL allows embedding and subsetting it in a
  product, including a commercial one, as long as the licence travels with the font and the font is not sold on its
  own. Subset to Basic Latin plus · × – — ‘ ’ “ ” … (about 5 KB per weight) and inlined as base64 data URLs by
  build.mjs, so the single-file and CrazyGames builds load nothing from another origin. The "Chakra Petch" name is not
  a Reserved Font Name, so the subset may keep it.
- Death panel, type scale, transitions and icons: docs/design.md §3, §4b, §7.

## Languages (2026-12-22)
- Our own site has English and Estonian (`src/i18n.ts`, keyed by the English text; a missing entry falls back to English).
  Order: the player's own choice (ET/EN button on the title) > `?lang=et|en` in the link > the browser's language.
- Links shared from an Estonian game carry `?lang=et`, which also gives an Estonian preview (`server/pages.ts`).
- Portal builds (`PING_PORTAL=...`) are English only: the table is removed at build time and there is no switch.
- New player-facing text: write it as `t('English text')` and add the Estonian line to the table.

## Names, arcade style (owner 2026-12-22)
- After a run of 100+ a submit screen asks for a name with the last one filled in. Only "Submit score" posts a run; the result
  screen then says whether it was submitted. Shorter runs go to the result, with a small Submit button. See docs/death-flow.md.
- Every name typed on a device is its own player id (`ping.ids.v1`, `useName` in src/net.ts), so friends can take turns
  and each name keeps one row per board with its best score. Typing a name used before on that device returns to its row.
- `/api/score` takes `by`: the player the ticket was issued to, when the score goes to another name on the same device.
- There is no rank preview and no Rename.

## Address: echopup.pages.dev (2026-12-22)
- A Pages project (`edge/pages`) that forwards every request to the game Worker `ping`, as `edge/echopup` did before.
  Deploy it only when it changes: `cd edge/pages && npx wrangler pages deploy --branch main`. Timed equal to the old one.
- `echopup.` and `ping.sellinmargus.workers.dev` still answer: `/api` works, previews and images get a 301, and a browser
  gets a small page that carries its saved name, bests and player id to the new address (`movePage`, src/move.ts).

## Soft walls, goals, home-screen app (proto-8, 2026-12-22)
- Until the first rock the walls bounce the bat (`Game.soft`, `bump`; `CFG.soft*`); docs/sim-soft-walls.md. Runs saved unsent by proto-7 are dropped.
- Result screen: multiplier reached and one next goal (src/places.ts). Records: `ping.records.v1`, shown in the leaderboard panel.
- Home-screen app, own site only: art/manifest.webmanifest, art/sw.js (network first, never /api), src/install.ts. The play stats get
  `home: open | added` (started from the icon | installed, played in the browser).
- Post pictures with the current top three (ET, EN): `node scripts/post.cjs all` -> art/post-et.png, art/post-en.png.

## Robots (2026-12-22)
- A run with more than 2 taps that did not come from a real finger, mouse or key (`isTrusted`, src/main.ts `act`) is sent with `auto`. The server
  also applies the two rules in server/bots.ts, at submit and every 5 minutes (cron, `sweepBots`), from 500 points up. Such rows get `scores.bot = 1`: shown at the end of the board
  with a robot, no rank. A hand-played run under the same name replaces the bot row. The player reads "Nice bot!".
- `window.__ping` exists only with `?debug` and on localhost. A bot that drives a real browser from outside still passes; `npm run results`
  lists scripted runs. Never label a player by tapping rhythm alone.
- Column: server/migrations/0002_bots.sql (applied to the live database). Checks: `dev/tools/flow-bot.cjs`, `flow-hand.cjs`, `test:api` 6b.

## Start screen: two buttons (2026-12-22, docs/start-screen-plan.md; built, not yet live)
- **Play Daily cave** (bright, first) and **Play Endless** start the game with one tap (src/start.ts). A tap on the
  background starts nothing: the buttons pulse and "Choose a cave" shows for 2 s. During a run a tap anywhere works as before.
- Both seed tickets are fetched when the page opens. A button whose ticket is on its way says "Loading" and starts when
  it arrives; after 5 s, or when the request fails (offline), the run starts unranked as before.
- Keyboard: Space / Enter start the focused button (Daily until it is played today). Mute, Language and the other buttons
  keep their own keys.
- Home-screen offer: a line at the bottom of the start screen after the first finished run, and on the result screen after a
  submitted run. One shared "closed", never both in one visit; "Add" shows only where it works (src/install.ts).

## Leaderboard: week race and reasons to play again (docs/leaderboard-plan.md; built, not yet live)
- **API:** list `points:YYYY-Www` (week race of the Daily cave, computed from the `daily:` rows, cached 15 s; on Monday and
  Tuesday also `last`, last week's winner). `score=N` on a list call returns `preview` (the place that score would get).
  The score reply also carries `next` (player above, points needed) and, for the Daily, `points {total, added}`.
- **Week points** (server/points.ts): 10 per day with a run, plus 20/15/12/10/8/6/4/3/2/1 for the day's top ten, at most 4
  per player beaten; one bonus place per device per day; robots count for nothing.
- A Daily run belongs to its ticket's day and is accepted until 00:15 UTC the next day.
- **Database:** new column `scores.dev` (random device id sent with the score). Live database, once, before deploying:
  `npx wrangler d1 execute ping --remote --file=server/migrations/0003_dev.sql`
- **Screens** (src/leaderboard.ts, src/deathpanel.ts): switch Daily cave | Endless with two tabs each; My stats page (icon at
  the top left) holds records, the group board button and what the play stats contain. The submit screen has one line over
  the name field; after submitting the place is big, with one small line under it.
- **Checked caves:** Daily caves come from the table `caves` from 2026-12-24 (`POOL_FROM` in server/api.ts; `docs/sim-pool.md`).
- Screens and layout checks: `npm run server`, then `node dev/tools/flow-shots.cjs <folder> [en|et] [WxH]`.
