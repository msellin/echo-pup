# Simulation: opening length and first-run rescue (2026-12-22)

Bots, not people. No shipped default, `BUILD_ID` or game code changed.
Reproduce: `npm run opening` (all parts, about 40 min) or one part, e.g. `npm run opening -- exp=first safeStartX=700 rescue=first2`.
Code: `sim/opening.ts` (experiments), `sim/players.ts` (the bots, moved out of `sim/humans.ts`; `npm run sim` output is unchanged).

## Recommendation

- **`safeStartX`: 1100, not 700.** First rock comes 2.5 s sooner for 1.5 s less median first run. The price is early deaths, mostly older players and kids. If those matter most, keep 1600: the bots can measure the cost of a shorter opening, not how dull the long one feels.
- **Rescue: worth building, only until the player's second tap.** As proposed ("floor 0.5 s away", whole first run) it fires about 69 times a run, because ordinary hops come that close to the floor. The first run turns into slow motion.

## 1. Baseline (today, `safeStartX` 1600)

The often quoted 26.8 s (`npm run sim -- people=20 runs=10`) is reproduced. It is the median of all ten runs of a session, not of first runs.
The tables below use per-run seeds (same player and cave seed in every variant), so their 1,200-run median is 24.9 s; the difference is noise.

1,200 runs (6 types × 20 people × 10 runs). "Unseen" overlaps the three wall columns.

| players | median s | <8 s % | floor % | ceiling % | rock % | unseen % | reach x3 % |
|---|---|---|---|---|---|---|---|
| Kid 8-11 | 18.0 | 0 | 56 | 0 | 44 | 2.0 | 88 |
| Teen gamer | 37.3 | 0 | 42 | 1 | 58 | 6.5 | 95 |
| Adult casual | 26.4 | 0 | 48 | 0 | 53 | 2.5 | 88 |
| Adult gamer | 37.1 | 0 | 48 | 0 | 53 | 3.5 | 95 |
| Older 55-70 | 12.7 | 19.5 | 65 | 0 | 35 | 1.0 | 88 |
| Phone on a bus | 20.2 | 0 | 52 | 0 | 49 | 2.5 | 83 |
| **All** | **24.9** | **3.3** | **52** | **0** | **48** | **3.0** | **89** |

## 2. Opening length

First rock: 500 caves. First run: 600 people per type, one run each (3,600 runs).
Fairness: `sim/fairness.ts` default (2,000 caves to x=20,000, escape search on the first 10).

| `safeStartX` | 1600 | 1100 | 700 |
|---|---|---|---|
| First rock, median (p10-p90) s | 9.4 (8.6-11.1) | 6.9 (6.3-8.4) | 5.1 (4.3-7.1) |
| First-run median s | 25.1 | 23.6 | 21.9 |
| First run dies <8 s, all % | 1.1 | 6.4 | 12.1 |
| … Kid | 0.2 | 6.5 | 14.2 |
| … Teen gamer | 0 | 0.3 | 1.3 |
| … Adult casual | 0 | 3.2 | 9.3 |
| … Adult gamer | 0 | 0.3 | 1.5 |
| … Older | 5.8 | 21.2 | 32.5 |
| … Phone on a bus | 0.3 | 7.0 | 13.5 |
| Older median first run s | 15.3 | 12.7 | 10.5 |
| 1,200-run session median s | 24.9 | 23.2 | 21.2 |
| Fairness: warning fails | 0 | 0 | 0 |
| Fairness: worst escape share (need ≥ 0.8) | 0.92 | 0.85 | 0.91 |

## 3. First-run rescue

Model: when an untouched bat would hit the floor within 0.5 s, the clock runs at 30 % until the next tap (physics per tick unchanged). A player who knows the game answers the prompt after their own reaction time.

### Players who know that tapping lifts (first run, 3,600 runs, `safeStartX` 1600)

| variant | median s | <8 s % | runs rescued % | rescues per run | reach x3 % |
|---|---|---|---|---|---|
| none | 25.1 | 1.1 | 0 | 0 | 88 |
| every time (as proposed) | 74.1 | 0 | 100 | 69 | 97 |
| once | 25.4 | 0.4 | 100 | 1.00 | 81 |
| until second tap | 25.2 | 0.4 | 41 | 0.41 | 81 |

Per type, "until second tap" (none → rescue). Almost none of these bots die before a second tap (older 0.7 → 0 %, all others 0).

| players | median s | <8 s % | runs rescued % |
|---|---|---|---|
| Kid | 20.1 → 19.7 | 0.2 → 0.5 | 51 |
| Teen gamer | 38.9 → 39.1 | 0 → 0 | 9 |
| Adult casual | 26.7 → 26.7 | 0 → 0 | 43 |
| Adult gamer | 36.9 → 37.3 | 0 → 0 | 22 |
| Older | 15.3 → 15.4 | 5.8 → 2.0 | 71 |
| Phone on a bus | 20.2 → 20.7 | 0.3 → 0 | 51 |

The lower x3 share comes from the prompted tap landing at about 1.4 s, just as the first x3 would arrive.
At `safeStartX` 700 / 1100 the variant leaves the picture of section 2 almost as it was (all-player <8 s: 11.1 % / 5.7 %).

### Newcomers who tap once and wait (1,000 per row, adult casual once they understand, `safeStartX` 1600)

Times are medians of a log-normal (sigma 0.5). **These times are assumptions**; the result depends mostly on them.

| newcomer | dies before 2nd tap: no rescue → rescue | median s: no rescue → rescue |
|---|---|---|
| never works it out alone; reads prompt in ~0.7 s | 100 → 4 % | 1.8 → 26.9 |
| … in ~1.2 s | 100 → 24 % | 1.8 → 21.3 |
| … in ~2 s | 100 → 62 % | 1.8 → 1.8 |
| works it out alone in ~1 s; prompt ~1.2 s | 17 → 6 % | 24.0 → 25.7 |
| works it out alone in ~2 s; prompt ~1.2 s | 69 → 18 % | 1.8 → 23.0 |
| works it out alone in ~3 s; prompt ~1.2 s | 90 → 24 % | 1.8 → 22.1 |

The rescue stretches the time to make the second tap from about 1.9 s to about 3.1 s of real time.
It only teaches one tap: a newcomer who taps when prompted but does not learn from it hits the floor at 2.8 s.
Keeping the prompt on every approach (not only the first) holds such a player up to a median 12.9 s, at the price of the slow-motion problem above.

## Limits

- The bots know the rules, tap in time almost always, and do not use wall memory to plan or learn cave patterns.
- They do not get bored, so a long empty opening costs nothing here. The benefit of a shorter one is not measured.
- They never press too often in panic and never hit the ceiling much (under 1 % without rescue); real first-timers may.
- "Older" and "Phone on a bus" are guesses about reaction and eyesight, not measurements.
- Escape search covers the rocks of 10 caves (about 350); the warning rule covers all of them.

## Before shipping either

- A new `safeStartX` changes every cave (and starts the difficulty ramp earlier): bump `BUILD_ID`, make new golden replays.
- The rescue changes only the clock, so tap ticks and replays stay valid. Check that nothing on the server limits wall-clock run time, and decide whether a rescued run may be ranked.

## Decision (owner, 2026-12-22)
- `safeStartX` stays 1600: the gym crowd includes older and non-gamer players, the group that shorter openings hurt
  most. Revisit with real friend data.
- Rescue built as "until the second tap" (`src/main.ts`, `Game.floorWithin`): only on the first run of a session, only
  for a player with no best in that mode, at most once per run, 30% clock with a "TAP TO FLY UP" prompt until they tap.
  The clock alone slows; each physics tick is unchanged, so replays and the server's "too fast" check stay valid.
