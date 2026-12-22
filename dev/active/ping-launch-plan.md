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
