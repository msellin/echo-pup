# PING: visual review and upgrade spec (2026-12-22)

Reviewed: docs/design.md, src/render.ts, src/config.ts, src/game.ts, src/cave.ts. Hard rules for every item below: Canvas 2D only, **no per-frame `shadowBlur`, no `filter`, no per-frame gradients built** (build once at resize and cache them), and **no cave geometry drawn unless a ring or the 40 px lit area has revealed it**. Costs assume ~150 visible segments and a mid-range phone.

## 1. Top 3 problems (first 5 seconds, first-time player)
1. **The start screen looks unfinished.** It is a black screen with a 21 px dart and 18 px text. There is no title, no hint of a cave and nothing that says "sonar". On a CrazyGames/Poki thumbnail-to-play click, this reads as "still loading".
2. **Obstacles do not look dangerous.** Spikes are the same 3 px cyan line as the ceiling and floor, so the eye cannot sort "wall" from "thing that kills me". At 12 % alpha on a 3 px line, memory is invisible in sunlight, and the cave pops in and out instead of building a remembered map.
3. **The reveal has no punch and the scroll has no speed.** The ring is a plain white circle, and walls switch on with no moment of contact. Between pings the screen is empty black, so there is no motion cue and the dart looks like it hovers in place. The death (10 small red dashes, ±6 px shake) is over before you register it.

## 2. Upgrades, ordered by impact per effort
| # | Upgrade | Exact values | Technique / per-frame cost |
|---|---|---|---|
| 1 | **Contact flash on reveal** | For a segment with age < 90 ms after `revealedAt`, draw an extra core in `#E8FFFF`, width 4.5 px, α 1→0 ease-out-quad. Then fall back to the normal cyan. | One more bucket (age < 90 ms) gets one extra `stroke()`. Under 0.1 ms. |
| 2 | **Danger colour for spikes** (`kind==='spike'`) | Core `#FF3DCB` (hot magenta, distinct from death `#FF2D55`), core 3.5 px, glow 11 px @ .30. Memory floor α **.22** (walls stay .12), because hazards should be remembered longer. Spike tip: filled circle r 2.5 px at the same α. | Separate bucket set for spikes: 2 strokes per used level. ~0.1 ms. The memory change affects gameplay, so A/B it in the playtest. |
| 3 | **Memory readable in sunlight** | Wall memory α .12 → **.16**, memory core 2.5 px. Interpolate the colour with brightness: α 1 = `#00F5FF`, memory = `#1E6BFF` (deep blue). Precompute 10 colour strings, one per bucket. | Zero cost (bucket colour lookup). |
| 4 | **Filled rock mass behind revealed walls** | For each revealed ceiling or floor segment, fill the quad from the segment to the world edge (y=0 or y=600). Colour `#00303A`, fill α = 0.9 × bucket brightness (memory ≈ .14). Do not fill spikes; they stay outline-only, so they read as protruding hazards. | One `fill()` per bucket, same paths as the strokes. ~0.2 ms. Only covers pinged segments, so the reveal rule holds. This is the single biggest "finished game" upgrade. |
| 5 | **Start screen / title** | "PING" 72 px (portrait 56), weight 800, letter-spacing 0.3 em, centred at H×0.32. Draw it twice: stroke `#00F5FF` 6 px α .25, then fill `#00F5FF`. Every 1.6 s, while in `ready`, auto-emit a real ring from the player. It reveals the real opening corridor and plays the ping sound only after the first user gesture. "TAP TO PING" moves to H×0.68. | Reuses the ring and reveal code. The text glow is a cached offscreen canvas rendered at resize, then one `drawImage`. |
| 6 | **Ping ring upgrade** | Colour `#CFFFFF`. Add an echo ring 36 px behind the leading edge, 1.5 px, α .35×a. For the first 100 ms, fill a disc at α .06 `#FFFFFF` inside the ring. Then the existing fade. | +1 arc stroke per ring (max 4), +1 fill. Negligible. |
| 7 | **Player trail** | Ring buffer of the last 14 positions (sampled every frame). Draw as 3 polylines (oldest third α .08, middle .18, newest .32), `#FFF04D`, width 2 px. At x≥3 the trail turns `#39FF14`. Add the 3 px wake dot from design.md §2 if it is still missing. | 3 strokes, ~14 points. Negligible. Gives speed and arc readability. |
| 8 | **Ring-lit dust (atmosphere)** | 60 world-space motes (1.5 px squares `#9FEFFF`), seeded per run, parallax factor 0.6. Base α **.04**. When a ring front passes, α .5 decaying to .04 over 600 ms. | One `fillRect` loop, ~0.05 ms. Gives a speed cue between pings without revealing geometry. Motes never cluster into lines. |
| 9 | **Vignette** | Radial gradient from the centre: transparent at 55 % of the diagonal to `#000` α .55 at the corners. | Pre-render to an offscreen canvas at resize, then one `drawImage` per frame (~0.1 ms). Draw it under the HUD and over the world. |
| 10 | **Death juice** | 50 ms hit-stop (freeze the world, keep drawing). 14 shards with length 6–14 px random, speed 160–280 px/s, `#FF2D55`. Red ring r 8→90 px over 220 ms, 3 px, α 1→0. Shake: ±7 px, 180 ms, ease-out-cubic, never more than 8 px. Never shake on ping or on a multiplier step. | All cheap strokes. The hit-stop must not delay the restart window (keep `deathLockS`). |
| 11 | **Death screen legibility** | Behind the score block, a rounded rect 220×150 px, `#000` α .6, radius 12. Score counts up 0→final over 350 ms (ease-out). "TAP" becomes "TAP TO RETRY" 16 px `#FFFFFF` α pulsing .5–1 at 1 Hz, starting 400 ms after death. | 1 fill. Keeps the frozen, lit cave visible but readable. |
| 12 | **Multiplier / silence feel** | Replace the 64×6 bar with 4 pips (12×6, gap 4) that fill in sequence. During silence at x≥2, the player glow ring breathes slower (1200 → 1800 ms period) and the ping sound's next pitch is unchanged. On the x5 pulse, also tint the trail green. Multiplier pop 1.4→1.0 over 150 ms ease-out-back. | 4 `fillRect`. Zero risk. |
| 13 | **HUD numbers** | Draw digits with a fixed advance (measure "0" once, place each glyph at i×adv), so the score does not jitter. Score 32 px → 36 px in landscape. | Cached width. Negligible. |

Budget check: all items together add ≈ 1 ms/frame on a mid-range phone. Total code is about +3–4 KB, with no assets.

## 3. What must NOT change (identity)
- Pure black world. Cyan neon outlines are the only cave light source, and you see only what you pinged (plus the 40 px lit area).
- One input. A tap is both light and lift; no second button, no tutorial screen.
- Memory fade: bright → faint remembered map. Tune the numbers, keep the mechanic.
- Yellow dart player, red only for death, green only for multiplier / new best.
- Instant restart (same-frame tap). No fades, no menus between runs.
- No full-screen flashes (also a photosensitivity guard), no per-frame blur, no bitmap assets.

## 4. Later "final art" pass (wait until after the friends playtest)
- Name check and a logo mark: a dart inside two concentric arcs, usable as the 512×512 portal tile and favicon.
- A palette per depth zone every ~3000 units (e.g. cyan → teal `#00FFB2` → violet `#9D7BFF` → ice `#BFF6FF`), with spikes always magenta. Test the contrast of each zone in sunlight.
- Zone-specific dust (bubbles, embers) and a subtle background "far wall" layer revealed only by pings at a 0.3 parallax factor.
- Typeface: a custom stroke-drawn numeral set to replace `system-ui` (about 1 KB of path data).
- Portal thumbnails and trailer capture, made once the final look is locked.
