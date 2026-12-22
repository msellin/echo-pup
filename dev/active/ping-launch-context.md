# Context — ping-launch

Key files: src/config.ts (all tuning), src/cave.ts (generator, maybeSpike shapes), src/game.ts (rings/reveal/scoring/run log), src/render.ts (all drawing), sim/humans.ts (simulated playtest), docs/*.md (team + expert reviews).

Decisions so far:
- proto-2 physics: gravity 500, impulse 250, maxFall 220, silenceStepS 0.7, safe opening 1600.
- Spike height is NOT what kills (killer height/gap median 0.31, none > 0.5). Late warning is: median 0.46–0.48 s first-sight-to-impact.
- pingRadius 420 + revealWholeObstacle → warning 0.69 s, unseen deaths 1% (sim, 1,200 games).
- Rounded rocks vs triangles: no meaningful sim difference; shape choice deferred to docs/obstacle-review.md.
- Phone check (Chrome iframes 390x844, 844x390, 360x640): portrait cave fills only middle third; death-screen text overlaps cave.

Next steps: see ping-launch-tasks.md.

## 2026-12-22 state
- proto-3 built: obstacle fixes, visual V1–V13, portrait layout, daily cave, `npm run fairness` (0 violations / 10,000 caves).
- ChatGPT review applied: geometric fairness check, test-plan formula, opening-10 s learning summary. Rejected: screen-relative ping radius (would give portrait players less warning).
- Fairness check proves an adequate ping exists for each obstacle (best-case); it does not prove a given player pings in time. Human playtest decides that.
- Next: friends playtest (8–10 people, no instructions), then CrazyGames SDK check. Leaderboard backend waits on owner decision.

## 2026-12-22 leaderboard
- Built: src/replay.ts, src/net.ts, src/leaderboard.ts, src/boards.ts, server/{api,worker}.ts, server/schema.sql, wrangler.toml.
- Verified: npm test (replay), npm run test:api against local wrangler dev + D1, browser flow at :8787.
- Hosting decision: Cloudflare Workers Paid (owner has some paid Cloudflare plan, exact plan unknown). Replay 70 ms worst case.
- Next: owner runs `npx wrangler login` (their account), then D1 create + deploy. Then rebuild itch/CrazyGames zips with PING_API.

## 2026-12-22 deployed
- Live: https://echopup.sellinmargus.workers.dev (Worker `ping`, D1 `ping` id 2c35d0d7…, Workers Paid confirmed: cpu_ms accepted).
- Live check: 9 bot scores accepted (0.3–0.6 s round trip, runs up to 331 s), inflated score 422; test rows deleted (board empty).
  First-ever write returned a Cloudflare error page once; client keeps + retries such runs.
- proto-4 = ChatGPT audit fixes (its audit read a stale cached copy; real findings: pause exploit, death labels, generator-level fairness).
- Next: friends playtest on the live URL; CrazyGames SDK check; `npm run build:itch` for itch.io.

## 2026-12-22 proto-5
- Reviews: first one partly stale; second ran real attacks. Applied list in dev/active/ping-launch-plan.md Phase 2b.
- Not applied: limited daily attempts/streaks/glide rewards (after playtest), keeping previous build's replay code
  (show 'refresh' instead), CrazyGames SDK (next phase). All-time board kept (tickets limit the damage).
- Secret TICKET_SECRET set on Cloudflare (random, not stored anywhere else; rotating it voids unspent tickets only).

## 2026-12-22 — proto-7 (fairness group C)
- src/fairness.ts: escapeMask/escapeShare (bucket-array search per tap group; exact capsule free ranges per column);
  isFair(parts, segs) = warning >= reactionS && escapeShare >= escapeMinShare. CFG: escapeS 0.45, escapeMinShare 0.8,
  bendMax 0.65 (turnClearFrac 0.35 is the window). cave.ts: wTop/wBot lines, maxBend, noTurnUntil, refusedTurn.
- sim/fairness.ts is independent (no src/fairness rule code); default 2,000 caves + escape on first 10 (~0.6 s/rock).
- Two Echo Pup visual reviews in (2026-12-22). Both: keep the cave/colours, replace the arrow with a small side-on bat
  (yellow body, one contrasting wing), chirp before the ping. Disagree on the name. Not yet acted on.
- Next: name decision -> rename + meta/OG; friends playtest; CrazyGames SDK.
