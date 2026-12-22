# Soft walls in the opening: plan (2026-12-22, not started)
The owner said "continue with next items" after the new screens; this is the next one (docs/roadmap.md §1).

**Problem:** half of the new players die within seconds on the ceiling or floor, before the first rock. The opening is flat and rock-free up to
`CFG.safeStartX` = 1600 units (about 8 s).

**Rule:** until the first rock, touching the ceiling or floor bounces the bat back into the cave instead of ending the run. A touch sets the
multiplier to x1 and restarts the silence count. After that, walls end the run as today. Same caves.

## Steps
1. `src/game.ts`, collision block at the end of the run step (~line 283-297): soft while px is before the end of the soft zone. Decide where
   that is: `safeStartX` or the first placed rock (measure both). Also cover the `py < -40` exit. Must be deterministic: the server replays it.
2. Simulate first (`npm run sim`, `npm run opening`): beginner types, share past the first rock, median run, effect on good players' scores.
   Also a player who never taps and one who taps wildly: how many points do they get? Above 100 opens the submit screen for doing nothing.
3. Feedback: a soft thud and a small wall flash; nothing that looks like a death. The player must see when the walls turn deadly.
4. New `BUILD_ID` (proto-8), new golden replays, `npm test`, `npm run fairness`, `npm run test:api`. Decide what happens to saved runs of
   proto-7 and to open pages; old scores stay on the board.
5. Try it by hand, docs, commit, deploy, live check, rebuild the CrazyGames and itch zips.

**Risks:** learning that walls are harmless and then dying at once after the opening; easy points; a mismatch between client and server.
**Done when:** the simulation shows clearly more beginners past the first rock and no real gain for good players. Goal with real players: 60%
past the first rock within 5 runs.
