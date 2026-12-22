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
