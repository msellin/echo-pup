# The 30 caves of "Way home" (2026-12-24, sim/wayhome.ts)

A ladder in small steps: caves 1-10 for weak players to climb, 11-20 for middle ones, 21-30 for strong ones
(dev/active/stars-wayhome-plan.md, part 3). The caves are in `src/wayhome-caves.ts` (seed, length, highest flying
score). The generator and physics are the Daily's; only seed and length differ. These seeds are public. Nothing is read
from the Daily pool.

## Commands
    npx esbuild sim/wayhome.ts --bundle --platform=node --outfile=sim/.wayhome.cjs
    node sim/.wayhome.cjs table       # the table below (checks src/wayhome-caves.ts)
    node sim/.wayhome.cjs beginner 10 # how the beginners were fitted, and their tries

To choose the caves again (`--out <dir>` keeps results, default /tmp/wayhome; each command takes a minute or a few, and
skips what is already saved):

    node sim/.wayhome.cjs eval 1 0 160
    node sim/.wayhome.cjs eval 2 0 130
    node sim/.wayhome.cjs eval 3 0 256
    node sim/.wayhome.cjs ladder
    node sim/.wayhome.cjs eval <1|2|3> 0 0 --from 12 --to 24   # more players for the caves close to being chosen
    node sim/.wayhome.cjs eval <1|2> 0 0 --from 24 --to 48
    node sim/.wayhome.cjs ladder      # repeat the last three until `eval` finds nothing to do
    node sim/.wayhome.cjs ladder --write 1

Then caves 26 and 27 were swapped by hand, because the check put them the other way round. A different order of those
steps may choose some other caves.

## How they were chosen
- **Candidates:** a fixed seed sequence. Each player's flights are saved, so one candidate can be judged at any length.
- **Difficulty:** tries until the length, for players of sim/panels.json (`pick` and `check` sets together: 48 weak with a
  usual best of 170-260 m, 48 middle with 410-490 m, 24 strong with 600 m or more), up to 40 tries, learning a little
  per try. Each cave gets the candidate and length nearest its wanted tries and length.
- **Shape:** neighbours should differ in rocks, climbs or calm stretches; in 21-30 one hard spot and long rock-free
  stretches count against a cave.
- **Lengths:** 120-290 m, then 300-500 m, then 500-800 m (21-27) and 900-1,170 m (28-30).
- **Best score:** search over tap times at least 40 steps (1/3 s) apart, 20 units from every wall and rock, then flown
  through the real `Game` to the length without a crash or a wall touch. All 30 flew. The search keeps one height per
  unit, moment and multiplier, so the true maximum can be slightly higher.

## Table
"tries" is the middle player's number of tries (>40: not within 40); in brackets the share that finish within 10. The
last column is the middle beginner (below). Narrowest is in game units, climb is the height change of the middle line per
100 m in units, calm is the longest stretch without a rock after the flat first 80 m.

| cave | m | rocks | narrowest | climb/100 m | calm m | best | weak: tries (in 10) | middle | strong | beginner |
|---|---|---|---|---|---|---|---|---|---|---|
| 1 | 120 | 2 | 267 | 267 | 20 | 420 | 1 (100%) | 1 (100%) | 1 (100%) | 1 |
| 2 | 130 | 1 | 310 | 535 | 30 | 462 | 1 (100%) | 1 (100%) | 1 (100%) | 1 |
| 3 | 150 | 2 | 244 | 282 | 36 | 547 | 2 (90%) | 1 (100%) | 1 (100%) | 1 |
| 4 | 160 | 2 | 262 | 515 | 36 | 593 | 2 (77%) | 1 (100%) | 1 (100%) | 2 |
| 5 | 180 | 4 | 207 | 391 | 20 | 681 | 3 (83%) | 1 (100%) | 1 (100%) | 2 |
| 6 | 200 | 4 | 223 | 400 | 44 | 764 | 4 (83%) | 1 (100%) | 1 (100%) | 1 |
| 7 | 220 | 4 | 237 | 518 | 32 | 853 | 6.5 (71%) | 1 (100%) | 1 (100%) | 3 |
| 8 | 240 | 4 | 213 | 465 | 60 | 938 | 6.5 (56%) | 1 (100%) | 1 (100%) | 2.5 |
| 9 | 300 | 7 | 190 | 487 | 36 | 1197 | 8.5 (60%) | 2 (100%) | 1 (100%) |  |
| 10 | 270 | 5 | 195 | 362 | 68 | 1068 | 11 (48%) | 1 (100%) | 1 (100%) | 2.5 |
| 11 | 290 | 3 | 200 | 470 | 114 | 1155 | 14 (44%) | 1 (100%) | 1 (100%) | 2.5 |
| 12 | 340 | 8 | 191 | 376 | 32 | 1368 | 17.5 (31%) | 3 (96%) | 1 (100%) |  |
| 13 | 320 | 6 | 207 | 386 | 48 | 1281 | 26.5 (17%) | 2 (94%) | 1 (100%) |  |
| 14 | 360 | 9 | 190 | 485 | 32 | 1451 | >40 (2%) | 3.5 (79%) | 1 (100%) |  |
| 15 | 380 | 8 | 206 | 590 | 46 | 1535 | >40 (2%) | 5 (90%) | 1 (100%) |  |
| 16 | 400 | 10 | 188 | 461 | 32 | 1622 | >40 (0%) | 6 (83%) | 1.5 (100%) |  |
| 17 | 420 | 12 | 191 | 347 | 28 | 1712 | >40 (2%) | 7 (79%) | 1 (100%) |  |
| 18 | 450 | 12 | 183 | 336 | 48 | 1841 | >40 (0%) | 9 (58%) | 1.5 (100%) |  |
| 19 | 470 | 12 | 188 | 418 | 42 | 1925 | >40 (0%) | 11.5 (46%) | 2 (100%) |  |
| 20 | 500 | 15 | 178 | 356 | 32 | 2048 | >40 (0%) | 15 (31%) | 3 (96%) |  |
| 21 | 600 | 20 | 172 | 364 | 30 | 2481 | >40 (0%) | 5.5 (69%) | 3.5 (83%) |  |
| 22 | 500 | 13 | 181 | 463 | 36 | 2055 | >40 (0%) | 20.5 (35%) | 2 (96%) |  |
| 23 | 550 | 15 | 174 | 541 | 46 | 2271 | >40 (0%) | >40 (10%) | 2.5 (88%) |  |
| 24 | 640 | 20 | 177 | 450 | 36 | 2654 | >40 (0%) | >40 (4%) | 5 (83%) |  |
| 25 | 760 | 26 | 171 | 475 | 36 | 3167 | >40 (0%) | >40 (0%) | 6.5 (58%) |  |
| 26 | 800 | 28 | 173 | 447 | 34 | 3343 | >40 (0%) | >40 (0%) | 7 (58%) |  |
| 27 | 750 | 24 | 170 | 503 | 44 | 3126 | >40 (0%) | >40 (0%) | 9 (58%) |  |
| 28 | 900 | 31 | 170 | 436 | 42 | 3766 | >40 (0%) | >40 (0%) | 9.5 (54%) |  |
| 29 | 1010 | 37 | 171 | 415 | 46 | 4245 | >40 (0%) | >40 (0%) | 16.5 (42%) |  |
| 30 | 1170 | 42 | 171 | 434 | 40 | 4924 | >40 (0%) | >40 (0%) | 17.5 (33%) |  |

## Uneven places
- Every part rises (or stays level) for its own players: 1-10 weak 1 to 11, 11-20 middle 1 to 15, 21-30 strong 2 to 17.5 (21 is 3.5, 22 is 2).
- Order changed after a review (2026-12-24), by the measured tries: old 11 now stands 9th, old 12 and 13 swapped, old 23 straight after 20. For weak players
  the tries now never fall from cave 1 to 13. The table has the new numbers; sim/wayhome.ts `ladder` would give the old order.
- For middle players cave 21 (5.5 tries) is a breather between 20 (15) and 22 (20.5).
- Bigger steps than the rest: 12 to 13 (weak, 17.5 to 26.5) and 28 to 29 (strong, 9.5 to 16.5).
- Where parts meet: a middle player who managed cave 20 (15 tries) meets 21 at 5.5 and 22 at 20.5; a weak one who managed cave 10 (11)
  meets 11 at 14.
- Strong players find caves 1-20 easy (middle strong player: 3 tries at most).

## Beginners
Real first flights (49 players) reach 18 / 86 / 200 m at the 10 / 25 / 50% points, and 24% crash before 80 m; no
simulated player of the panels crashes that early. The 24 beginners are the "Kid" profile of sim/players.ts with a
reaction of 350 ms, aim 12, planning 0.45 s ahead and more lapses; on the very first flight 3 do not tap at all and 2 tap
far too often. Up to 30 tries.

| First flight | 10% | 25% | 50% | under 80 m |
|---|---|---|---|---|
| Real | 18 m | 86 m | 200 m | 24% |
| Beginners, hard walls in the opening | 18 m | 95 m | 164 m | 21% |
| Beginners, walls as now | 95 m | 127 m | 181 m | 0% |

- With today's soft walls nobody can crash before the first rock (86 m or later), so the short first flights in the real
  data must come from before the soft walls (22 Dec evening) or cannot be explained here. The fit is therefore made with
  hard walls; the cave tries use the game as it is.
- The first flights do not pin the players down: aim and planning barely change them but change later tries a lot.
- From the second try on these beginners fly far better than the weak panel (cave 10: 2.5 tries against 14), so the
  column shows that the opening is passable, not how long a real beginner takes.

## Not known
- No real player has flown these caves. Simulated players get a little better with each try but do not learn a cave by
  heart, so real tries may be fewer.
- The table's players include the ones that chose the caves; there is no untouched group left. A first check with an
  untouched half was much harder for several caves (strong 27-29 over 40 tries), so single numbers can be far off,
  above all for the 24 strong players.
