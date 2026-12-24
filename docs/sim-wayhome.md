# The ten caves of "Way home" (2026-12-24, sim/wayhome.ts)

The caves are in `src/wayhome-caves.ts` (seed, length, highest flying score). The generator and physics are the Daily's;
only seed and length differ. These seeds are public. Nothing is read from the Daily pool.

## Commands
Build once, then run the file:

    npx esbuild sim/wayhome.ts --bundle --platform=node --outfile=sim/.wayhome.cjs
    node sim/.wayhome.cjs table            # the table below (3 processes)
    node sim/.wayhome.cjs pick 4 5 6       # choose caves for these slots again, one JSON line each
    node sim/.wayhome.cjs shape <seed> <m>

`pick` can stop early on its time limit (`--limit <seconds>`, default 3600), so a slower machine may choose other caves.

## How they were chosen
- **Shape** (measured up to the cave's length): candidates from a fixed seed sequence must fit the slot's description.
- **Difficulty**: simulated players with a usual best of about 450 m (`pick` set of sim/panels.json; 9 of them, 18 for
  cave 7, 24 for caves 3 and 6, where the smaller group misjudged), up to 30 tries each, learning a little per try.
  The cave whose middle number of tries is closest to the target wins; caves 1-3 also count the weak players.
- **Best score**: search over tap times at least 40 steps (1/3 s) apart, 20 units from every wall and rock, then flown
  through the real `Game` to the length without a crash or a wall touch. The search keeps one height per unit, moment and
  multiplier, so the true maximum can be slightly higher.

## Table
Fresh simulated players (`check` set): weak = 24 with usual best 170-260 m, middle = 24 with 410-490 m, strong = 12 with
600 m or more. "tries" is the middle player's number of tries until the finish (>30: not within 30); in brackets the
share that finish within 5. Narrowest and width are in game units, climb is the height change of the middle line per
100 m in units, calm is the longest stretch without a rock after the flat first 80 m.

| cave | m | rocks | narrowest | mean width | climb/100 m | calm m | best | weak: tries (in 5) | middle | strong | middle crashes at 60-80% |
|---|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 250 | 2 | 198 | 321 | 453 | 114 | 974 | 3 (71%) | 1 (100%) | 1 (100%) | 0% |
| 2 | 270 | 4 | 232 | 327 | 357 | 66 | 1066 | 1 (100%) | 1 (100%) | 1 (100%) | 0% |
| 3 | 300 | 4 | 223 | 314 | 387 | 72 | 1196 | 5 (54%) | 1 (100%) | 1 (100%) | 0% |
| 4 | 300 | 8 | 193 | 320 | 292 | 26 | 1197 | >30 (0%) | 3 (88%) | 1 (100%) | 83% |
| 5 | 330 | 6 | 198 | 310 | 467 | 60 | 1328 | >30 (0%) | 2 (79%) | 1 (100%) | 72% |
| 6 | 370 | 10 | 193 | 304 | 422 | 24 | 1497 | >30 (0%) | 6 (42%) | 2 (75%) | 86% |
| 7 | 380 | 7 | 200 | 309 | 617 | 68 | 1541 | >30 (0%) | 7 (42%) | 2 (75%) | 82% |
| 8 | 420 | 10 | 185 | 306 | 614 | 48 | 1707 | >30 (0%) | 4 (63%) | 2 (92%) | 7% |
| 9 | 460 | 14 | 186 | 297 | 494 | 26 | 1876 | >30 (0%) | 16.5 (21%) | 2 (83%) | 16% |
| 10 | 500 | 14 | 183 | 295 | 476 | 50 | 2055 | >30 (0%) | 16 (29%) | 1 (100%) | 56% |

## Where the targets were missed
| Cave | Target | Got (middle player) |
|---|---|---|
| 1 | almost no rocks | 2 rocks: the generator gives 3-6 by 250 m in most seeds, never a truly empty cave |
| 2, 3 | few, gentle or well-spaced rocks | 4 rocks each; cave 3's closest two rocks are about 26 m apart |
| 3 | weak players within about 5 tries | middle weak player needs 5, but only 54% make it within 5 |
| 6 | about as hard as a Daily cave (about 4-5 tries) | 6 tries, a little harder |
| 7 | 5-6 tries | 7 tries |
| 8 | 5-6 tries | 4 tries, so easier than cave 7 |
| 9, 10 | 10-15 tries | about 16 tries, a little harder |
| 10 | hardest part at 60-80% | 56% of the middle players' crashes are there |

- **Narrow** hardly exists: mean width is 295-327 units in every cave, so "narrow" caves differ only a little.
- **Weak players** practically never finish caves 4-10 (none within 30 tries). No target asked for it, but the skip
  after three crashes (caves 1-6) or five (7-9) is what moves them on; cave 10 has no skip in the plan.

## Not known
- No real player has flown these caves. Simulated players do not learn a cave as people do, so real tries may be fewer.
- The numbers come from small groups; a finish share can be off by about 10-20 points.
