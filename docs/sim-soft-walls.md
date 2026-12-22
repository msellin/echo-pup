# Simulation: soft walls in the opening (2026-12-22)
Bots, not people. `npm run soft` (about a minute; `-- n=60` for 30 s). Code: `sim/soft.ts`. 60 people per type, one first run each.

**Rule (proto-8):** until the first rock the ceiling and floor bounce the bat. A touch sets the multiplier to x1, and the score stands still
until the next tap. From the first rock on, walls end the run as before. Same caves, same opening length (`safeStartX` 1600).

| Past the first rock | hard walls (proto-7) | **soft walls, 1600** | soft, 1100 | soft, 700 |
|---|---|---|---|---|
| Taps too much, learns after ~3 s | 1% | **87%** | 87% | 78% |
| Taps too much, learns after ~6 s | 0% | **71%** | 52% | 42% |
| Waits, works it out after ~2 s | 26% | **87%** | 83% | 74% |
| Waits, works it out after ~5 s | 0% | **76%** | 59% | 38% |
| Casual, kid, older; knows the game | 85% | **88%** | 89% | 92% |
| Skilled | 100% | **100%** | 100% | 99% |

- Skilled players gain nothing: median score 892 before and after, so old scores stay comparable.
- Doing nothing: 32 points, as today. Without the "score stands still" rule it was 114, enough for the leaderboard.
- Tapping blindly every 0.15-0.6 s: at most 90 points. Every 1 s: about 300, the same as with hard walls (it happens to hover).
- **A shorter opening makes it worse** for people who need longer to learn. Kept at 1600.
