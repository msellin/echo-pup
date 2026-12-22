# Obstacle review (proto-2 → friends playtest)

Reviewer stance: one-button arcade level design / game feel. Evidence: code (src/cave.ts `maybeSpike`, src/game.ts reveal loop) plus 8 bot runs of `sim/humans.ts` (20 people x 10 runs each). Bots are a sanity check, not people.

## Verdict in one line
Height isn't what kills players. They see the obstacle too late. Fix the warning first and switch to rounded rocks second. Don't fix it by making obstacles shorter.

## What I measured (ALL-types summary line)
| Variant | survival | obstacle deaths | warning median | unseen |
|---|---|---|---|---|
| proto-2 (triangle, radius 300) | 20.5 s | 68% | 475 ms | 8% |
| pingRadius 380 | 21.0 s | 63% | 600 ms | 5% |
| + revealWholeObstacle | 20.4 s | 62% | 658 ms | 6% |
| + rounded rock 4 cols | 20.3 s | 52% | 775 ms | 5% |
| rock 4, radius 420, whole reveal | 22.0 s | 55% | 908 ms | 5% |
| rock 4, r380, whole, spacingHard 320, clearHard 170 | 23.0 s | 52% | 692 ms | 8% |
| same + speedMax 270 | 23.0 s | 51% | 908 ms | 6% |

Survival barely moves because the bots then die from falling. That's the core tension (seeing costs altitude), so it's fine. What matters is that obstacle deaths stop being "I never saw it". A warning of about 700 ms or more is the threshold for a death to feel fair. Run-to-run noise is about ±80 ms, so don't read anything into small differences.

## 1. Shape: ship the rounded rock (`spikeShape=1`, `rockCols=4`)
- **Readability in this lighting.** A neon outline that fades to 12% memory has to be read from the silhouette alone. A 80-wide triangle is two line segments. If the ring catches one flank you get a single diagonal line that looks just like a sloped wall. A 160-wide cosine hump is made of about 12 segments, so any partial reveal still reads as a bump on the wall. That's why the rock gets more warning than the triangle with the same reveal settings (775 vs 658 ms).
- **Game feel.** A sharp tip asks for pixel-precise threading. That suits a twitch game where you can always see. Here vision is rationed, so precision demands feel cheap. A smooth hump asks "rise over it or dip under it", which is a decision about rhythm. That fits a game where you pace your taps.
- **Hitbox fairness.** With a triangle, a 7-radius circle dies on a tip that's a single pixel wide on screen and fading. With a rock, the deadly surface is the broad, visible face. Near-misses look like near-misses.
- **Where I differ from the bots.** The bots ignore aesthetics. For people, the rock also stops the cave from looking like a spike-trap game, which is not what PING is. I don't recommend a family of mixed silhouettes yet. Give the first playtest one readable shape and add variety only after it's learned (see §3).

## 2. Warning-time rules (exact values)
1. **`revealWholeObstacle = true`.** One touch of the ring lights the whole rock. This is the biggest single fix and it costs nothing in difficulty.
2. **`pingRadius = 400`** (380–420 tested). The ring reaches far enough ahead that a ping fired for lift, not timed for sight, still finds the next rock. `fairSpeedCap` scales with the radius, so keep `speedMax` as the real limit.
3. **`speedMax = 270`** for friends. It adds warning without making the game less tense (908 ms).
4. **Spacing: `spikeSpacingHard = 320`, `clearHard = 170`.** After a rock there must be at least one ping's worth of free cave before the next one. Back-to-back rocks with 240 spacing ask the player to look twice before they've finished dodging once.
5. **Placement rule (generator, next build).** Never put a rock's leading edge within about `0.35 * pingRadius` of where the cave turns sharply (`cT` change). Turns and rocks arriving together is the "came out of nowhere" death.
6. **Echo glint (next build, optional).** When a ring reaches its full radius, any rock tip within `pingRadius + 150` flashes once at 30% brightness for 0.15 s. That gives a hint, not a full reveal. Add it only if real players still report unseen deaths.

## 3. Obstacle vocabulary for the next version (max 3, in this order)
1. **Rock** (from the start of the difficulty ramp). A single hump on the floor or ceiling. The question: "when do I look?"
2. **Low ceiling** (introduce at about 30 s). The ceiling drops for 2–3 s of scroll and leaves a band about 160–180 high. Each ping lifts you toward the roof, so the player must glide on memory and drift down. The question: "can I trust what I saw?" This also rewards the silence multiplier, which is the game's best idea.
3. **Pinch pair** (introduce at about 45 s). A ceiling rock followed 200–260 later by a floor rock, which forces an up-then-down weave. The first ping that reveals the pair also kicks you toward the first rock. The question: "do I spend lift now or later?"
Introduce each one alone, on a gentle stretch of cave, before mixing them.

## 4. Do not
- Don't cap obstacle height as a fix. Killers are 0.31 of the gap, so a cap changes nothing.
- Don't add a second input, a shield, or slow-motion.
- Don't ship several silhouettes to first-time players. Learn one shape first, then vary it.
- Don't let obstacles go unlit while they can still kill (no rocks inside the memory-faded zone that were never pinged at all).
- Don't tune based on bot survival alone. Watch real players for the moment where they say "what hit me?"

## Ship for the friends playtest
| Key | Value | Was |
|---|---|---|
| spikeShape | 1 | 0 |
| rockCols | 4 | 4 |
| revealWholeObstacle | true | false |
| pingRadius | 400 | 300 |
| speedMax | 270 | 300 |
| spikeSpacingHard | 320 | 240 |
| clearHard | 170 | 150 |
| spikeMaxFrac | 1 | 1 (leave) |
