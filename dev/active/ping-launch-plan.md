# PING launch plan (accepted 2026-12-22)

Follows docs/roadmap.md (phases + gates). Owner asked to "move on with the whole roadmap", towards CrazyGames.

## Phase 1 — proto-3, playtest-ready (this session)
1. Obstacle fairness fix per docs/obstacle-review.md, verified by `npm run sim` (6 types x 20 people x 10 runs) — warning median ≥ 0.7 s target.
2. Visual upgrades from docs/visual-review.md (items 1–13), plus portrait layout fix (cave only filled the middle third on tall phones).
3. Daily cave mode (seed per UTC date) + endless; per-mode best. Pulled forward from Phase 2 because owner asked; needs no server.
4. Headless 10,000-seed fairness check (`npm run fairness`), fails on violations.
5. Rebuild, update claude.ai link + itch zip, commit + push main.

## Phase 2+ (later, gated)
- Leaderboards: Cloudflare Worker + D1 (not KV: KV is last-write-wins, bad for concurrent top-N), daily board only, anti-cheat by server re-simulating the submitted input log (game is deterministic with a seed). Needs owner's Cloudflare account. Check first whether CrazyGames SDK offers leaderboards/user data (VERIFY) — roadmap cut list prefers portal services.
- Art: keep in-game procedural (identity = pinged-only neon). Blender for key art only: portal cover/thumbnail, logo render, trailer stills.
- CrazyGames: SDK integration + their requirements checklist (roadmap Phase 2 item 8, all VERIFY).

## Risks
- Visual polish can hurt readability (Gate 2 rule): re-run sims + phone check after visuals.
- Sim bots are not people; friends playtest still decides.

## Phase 2a — global leaderboard (owner asked 2026-12-22: "full build")
- Boards: today's daily cave, this ISO week (endless), all-time (endless). Best score per player per board.
- Identity: anonymous random player id in localStorage + chosen nickname (2–14 chars, filtered). No accounts.
- Anti-cheat: game records seed + physics-step of every tap/unpause; server replays (src/replay.ts, shared code) and
  stores only the score it computes itself. Math.cos replaced by a polynomial so every JS engine builds identical caves.
  Bots can still play; fabricated scores cannot. Replay cost measured: 574 s run = 73 ms.
- Hosting: Cloudflare Worker (serves dist/ + /api) + D1. Workers Paid $5/mo (30 s CPU default) — free plan's 10 ms is too tight for long runs. Server logic is a plain Request→Response handler over a tiny SQL interface so it can move to Node+SQLite.
- Client: submit on death, retry the unsent best on next load, rank on death panel, leaderboard overlay (3 tabs).
- Risks: bot farming of top spots (mitigation later: report/purge tool); D1 id needs owner's account at deploy.

## Phase 2b — proto-5 hardening (two external red-team reviews, 2026-12-22)
Apply:
- Seed tickets: server issues signed {mode, day, seed, iat, nonce, build}; submit must carry an unused ticket whose seed matches,
  issued ≥ ticks/120 s ago, < 24 h old. Kills seed shopping, instant offline solving, duplicate-run flooding, weekly resubmission.
- Rate limits (Cloudflare ratelimit binding, per IP): tickets 60/min, scores 30/min. Index on player. Body size via content-length.
  Errors always JSON + CORS. Player id in a header, not the URL. Short public tag per player (impersonation).
- Names: shared cleanName (client + server); strip accents, map look-alike letters, reject invisible chars, reserved names,
  whole-word match for short words (no Scunthorpe). Rejected name never deletes a run.
- Old build (409): tell the player to refresh. Daily best keyed by the run's day. ISO week fixed (was W51 for W52, W00 on Jan 1).
- Fairness: a ping only counts if its no-more-ping arc clears a ceiling rock (ping kicks you up); no rock within 0.35·R of a sharp turn.
- Client: roundRect fallback + rAF first; render interpolation (144 Hz screens); retry prompt in ready state; stale rank guard;
  tuned (?debug) runs not submitted; avg multiplier logged; G4 metric → longest silence / avg multiplier.
- Tests: golden replays (physics change without BUILD_ID bump fails), real tamper test, API attack cases.
Skip / defer (with reason): limited daily attempts + streaks + glide rewards (design, after playtest); keep previous build's
replay code (too heavy, show refresh instead); CrazyGames SDK (next phase); all-time board kept (tickets limit the damage).

## Phase 2c — proto-6: second red-team round (2026-12-22)
Two reviews of 223f3e0. Reviewer 2 ran real attacks; its claims spot-checked and confirmed.
**A (before friends playtest — these lose real runs):**
1. Server: replay before spending the ticket; spend ticket + write scores in one batch; 409 only when another
   player used it; same player retrying gets the stored result back; DB errors are 503 (client keeps the run).
2. Client: retry ticket fetch with backoff; reseed when any ticket arrives; "GETTING RANKED CAVE" on ready;
   honest "unranked" message.
3. Same-step double taps collapse to one in the game.
4. Ticket age checked at first tap; 24 h limit explained.
5. Pending runs: best per board (daily vs endless), up to 12.
6. Best re-read before saving (two tabs); world-anchored debug checkbox marks run tuned.
**B (before promoting the leaderboard):**
7. Names: map/refuse unmappable letters, any-script mixing, split on _ . - digits CamelCase, plurals, KKK,
   reserved words per word (Dev allowed), short slurs whole-word only, Indic marks allowed, Estonian/common
   foreign insults; digit-only tokens never become letters.
8. Tickets bound to player and stored at issue; newest 2 open per player and 6 per IP stay valid; 300 scores/IP/day;
   daily seed = HMAC(secret, day); daily board closes at midnight (+run length).
9. Board: rate limit + 15 s cache of top 50 and total; run stats: new `runlog` table with hashed IP, 400 rows/IP/day,
   30-day expiry; tags = HMAC(secret, player), 6 chars; `.dev.vars.example`.
BUILD_ID -> proto-6 (protocol change; old pages get "refresh").
**Accepted:** offline solving after waiting out a ticket stays possible; README no longer claims otherwise.
**C (done as proto-7):** escape search (0.45 s late reaction, 30 start states, 80% must still pass) replaces the
kick arc; turn rule on real wall slopes (bendMax 0.65) plus 140 units of straight course after a rock; independent
`sim/fairness.ts`. Tuning notes: escape rule refuses ~0 rocks at current settings (it guards future tuning); bendMax
0.5 thinned rocks 18%, 0.65 keeps density. Generation 13 -> ~70 ms per 20,000-unit cave.
