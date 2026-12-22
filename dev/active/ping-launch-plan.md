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
