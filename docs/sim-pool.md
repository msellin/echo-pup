# The pool of Daily caves (2026-12-23, sim/pool.ts)

Random daily caves differ far too much for one finish line. The pool keeps only caves in a band, measured with simulated
players. The server gives each day one unused cave from it (server/pool.ts). **Seeds are secret**: the repo is public, so
they exist only in `server/.pool/caves.sql` (gitignored) and in the database.

## Commands
- `npm run pool`: keeps 60 caves (`-- --n 90` for another number), at most 8 processes. Took 7 minutes, 2,228 caves tried.
  It will not overwrite an existing `caves.sql`.
- `npm run pool -- check`: the table below, for the caves in `caves.sql`. About 5 minutes.
- `npm run pool -- calibrate`: measures the simulated players again and rewrites `sim/panels.json`.
- `npm run test:pool`: server module on a local D1, and a check that the cave cache changes no run.

## Which simulated players stand for which real ones
360 simulated players (the six kinds in sim/players.ts, 60 of each) flew 24 random caves, best of 5 tries on each. A
player's **usual best** is the middle one of those 24 numbers. Real players: a quarter under 245 m, half under 455 m,
three quarters under 605 m (22 players, docs/winning-ideas.md). Simulated: 278, 407, 543 m.

**Correction for real players being better:** players are chosen by their measured usual best, not by kind, and the mixed
group is re-weighted to the real quarters (15 players from each). Metres are px / 20. Two separate sets of players were
measured: one picks the caves, fresh ones check them.

## The band (share of 24 players who get there within 10 tries)
| Players (usual best) | Must reach | Kept if |
|---|---|---|
| weak, 170-260 m | 200 m | 75-100% |
| good, 300-350 m | 350 m | 60-90% |
| strong, 410-490 m | 500 m (out) | 55-80% |

A cave is dropped as soon as one row can no longer be met. Each kept cave also gets `quiet`: the best flying score (no
finish bonus) over the first 500 m by 12 strong players (usual best 600 m or more), 5 tries as they are and 5 without
curious taps. In this pool: 977 to 1,792, middle 1,485.

## Before and after
60 random caves against the 60 kept ones, fresh players, %, within 10 tries, hardest / middle / easiest cave.

| | Before | After |
|---|---|---|
| Mixed players reach 200 m | 50 / 85 / 100 | 80 / 93 / 100 |
| Mixed players reach 350 m | 12 / 63 / 92 | 63 / 72 / 77 |
| Mixed players reach 500 m | 2 / 45 / 68 | 25 / 57 / 63 |
| ~450 m players get out | 0 / 38 / 100 | 46 / 79 / 100 |
| 300-350 m players reach 350 m | 0 / 67 / 100 | 63 / 92 / 100 |
| Weakest players reach 200 m | 0 / 58 / 100 | 33 / 83 / 100 |

The mixed group (60 players) shows the real gain. The last three rows are 24 players each, so one cave's number can be
off by about 10 points either way. The weakest group still varies most: a few kept caves have a hard opening for them.
The fresh strong group got out more often (middle 79%) than the picking group did (67%).

## Not known
- Simulated players do not learn a cave over tries, real players do: real finish rates may be higher.
- The 22 real players are a small sample, and their numbers come from random caves before this change.
- Whether `quiet` suits real players is untested (the plan's quiet flight is a share of it).
- The plan's "gentler in the first days" is not built: caves are handed out in random order.

## Server
Table `caves` (server/migrations/0004_caves.sql, also in schema.sql). `poolSeed(db, day)` returns the day's cave, or
null if there is none or no table (the caller then uses `serverDailySeed`). `cavesLeft(db)` counts unused ones; warn
under 30. A cave belongs to the day that first asked for it and is never used again.

- Load: `npx wrangler d1 execute ping --remote --file=server/.pool/caves.sql`
- Switch the pool on just after 00:00 UTC: doing it mid-day changes that day's cave under people already playing.
- After any cave or physics change (new `BUILD_ID`) delete the unused rows, move `caves.sql` away, run and load again.
