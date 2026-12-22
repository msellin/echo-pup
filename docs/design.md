# PING: visual, UI and audio spec (Canvas 2D + Web Audio only)

All px are logical (CSS) px; canvas backing = css × min(devicePixelRatio, 2). W,H = viewport; S = min(W,H).

## 1. Palette and lines
| Role | Colour | Stroke |
|---|---|---|
| Background | `#000000` | none |
| Wall (lit) | `#00F5FF` cyan | core 3, glow 9 @ α .25 |
| Wall (memory) | `#00F5FF` @ α **.12** (start value, tune .10–.25) | core 3, no glow |
| Player | `#FFF04D` yellow | fill; glow ring 6 @ α .3 |
| Ping ring | `#FFFFFF` | core 4, glow 12 @ α .18 |
| Death | `#FF2D55` | core 4, glow 12 @ α .35 |
| HUD text | `#FFFFFF`; secondary `#9AA4AD` | |
| Multiplier / new best | `#39FF14` green | |

- Glow: build one `Path2D` per wall chunk, stroke twice (wide low-α, then thin bright) with `lineJoin/lineCap='round'`. No `shadowBlur`, no blend modes.
- Wall alpha per segment, t since the ring front reached it: 0–400 ms α 1; 400–1900 ms linear to .12; glow α = .25 × (α−.12)/.88. Re-lit walls restart at t=0.
- Always-lit area: radius 40 around player. Clip to a circle and draw walls at α 1; faint disc `#FFF04D` α .06. No outline.
- Spikes use the same stroke as walls (no fill). Unrevealed geometry is never drawn.

## 2. Player and ring
- Player: dart/kite pointing right: (+12,0), (−9,−8), (−5,0), (−9,+8). Hitbox: circle r=7 (forgiving).
- Idle: tilt = clamp(vy/600,−1,1)×25°; glow ring r=16 breathes α .2–.35, period 1200 ms.
- Ping: scale 1.35→1.0 over 140 ms (ease-out), fill flashes `#FFFFFF` for 60 ms; 3 px wake dot drops behind, fades 250 ms.
- Ring: starts r=14, +900 px/s, world-anchored at emit point. Rmax = 0.5×W. α = 1 to 0.6 Rmax, then linear to 0 at Rmax. Core width 4→2. Draw leading edge only; max 4 rings alive.

## 3. Feedback
**Death (input ignored for 400 ms, so the player sees what hit them):**
- 0–60 ms: all on-screen walls snap to α 1; the struck segment (or whole rock) turns `#FF2D55`.
- 50–350 ms: the bat breaks into shards and an expanding red ring (visual-review V10).
- 0–230 ms: screen shake ±7 px decaying. No full-screen flash.
- From 400 ms: death panel over the revealed cave, then **one tap retries**: it resets and starts the run with its
  opening ping, the same as the first tap. (Until 2026-12-22 the restart tap only reset to a hover; reviews found
  that the extra stop breaks the retry loop.) The longer lock keeps a fast tapper from skipping past the death.
- Panel, top to bottom: score (48 px), reason (`TOO HIGH` ceiling / `TOO LOW` floor / `HIT A ROCK`), one of
  `41 short of your best` (only within 25% of it) or `BEST 1234` (nothing before a best exists),
  longest silence, in daily mode `New cave in 6h 12m`, rank line, `TAP TO RETRY`. Width at most screen − 32 px,
  long lines wrap. On a new best `NEW BEST +212` comes first (green) and the reason drops to grey. With a challenge
  link for today, the best row is `17 short of Mia's 32` / `Tied with …` / `You beat Mia's 32 ✓` (green).
- Placement: never on the red fatal geometry or the bat. Portrait: above or below it. Landscape: centred, else slid
  sideways, else above or below it; if nothing fits, a compact panel (smaller line spacing) is tried the same way.
- Big screens (≥ 900 × 640): everything ×1.3 (rows 18 px). The plate has a 1 px cyan edge at 35%.
- Paused (tab hidden mid-run): the frame dims 40%, mute shows, "PAUSED · TAP TO RESUME". A tap starts a 3-2-1
  (0.4 s each) and the game stays paused until it ends: display only, physics and replays unchanged.

**New best:** needs an earlier best and a score of 100 or more. During play, the first frame score > best: BEST
label turns green, "NEW BEST" 14 px under score for 900 ms, two-note chime. On death screen: score green, scale
1.3→1.0 over 200 ms, margin shown.

## 4. HUD (font `FONT()`, tabular digits; respect `env(safe-area-inset-*)`, margin 16)
One unit at top centre (polish review 2, item 6), the same in landscape and portrait:
| Element | Spec |
|---|---|
| Score | 40 px (34 px in portrait or under 600 px wide), white, glow 0 0 10 px rgba(255,255,255,.35) |
| Multiplier pill | 6 px under the score, 22 px tall, 999 px radius: `x3` (15 px) in green `#39FF14` on rgba(57,255,20,.12) and the silence pips as 14×4 px rounded bars. Brightness steps up per level: x1 40%, x2 70%, x3+ 100% with a soft glow (6 px stroke at 25%). |
| Best label | 12 px caps under the pill, only while the score is within 25% of the best: `BEST 514 · 38 TO GO`; once beaten `NEW BEST` in green. |
| Daily chip | top right, 12 px caps `DAILY 12-22` in a 20 px outlined chip (under `BEST 1234` on the title and death screens). |

- Small labels: 12 px, 600 weight, .08em spacing, `#B8C2CA` (never the dim grey under 14 px).
- Multiplier up: the pill pops 1.25→1 (150 ms, ease-out-back), tick plays, and `x3` also shows beside the bat for 400 ms.
- Multiplier lost (a ping at x2+): the pill flashes white for 100 ms and shakes 3 px horizontally for 150 ms. No red.
- Pips: the next pip fills over 1000 ms of silence; at the top level all pips pulse α .6–1 at 2 Hz.
- Daily mode: `New cave in 6h 12m` (time to the next UTC midnight) on the title and the death panel.
- Reduced motion (`prefers-reduced-motion`): no shake, no pulsing, pop or camera ease, much softer flashes.
- Show score as integer. HUD draws on top of walls with a black 4 px text stroke.
- Charge also shows on the player: glow ring radius 16 + 2×(mult−1), green from x3, so eyes need not leave the action.

## 5. Onboarding (no tutorial screen)
**Title screen (polish review 2, item 3).** Attract mode: the bat flies in the screen centre (wing beat on each demo
ping, a slow hover bob), and the demo pings light the cave around it. Render only: the camera puts the bat at 50% of
the width; after the first tap it eases to the play position over 300 ms (instant with reduced motion). No roost on the
title (the roost stays for the plain ready screen).
- Wordmark: the in-game bat at about 3× beside "ECHO PUP" in the display font, clamp(44 px, 9vw, 96 px), cyan with an
  18 px glow; pre-rendered per resize and again once web fonts load. Then the tagline (15/17 px, white 90%).
- One call to action under the bat: a 56 px "TAP TO PLAY" pill, outlined cyan, with a ring that pulses outward every
  1.6 s (steady with reduced motion). The daily countdown and "GETTING RANKED CAVE…" sit under it.
- Keep-out rule: no title text within 12 px of a wall line. The wordmark + tagline go in the open cave between the
  ceiling and the bat, else above the ceiling line, else split (wordmark above, tagline below the line), shrinking the
  wordmark to 85/70/60%; the pill goes between the bat and the floor, else below the floor. If nothing fits, the block
  gets a 70% black backing plate. The portrait rotate hint goes under the pill or below the floor, else is left out.
- No name field on the title. After a run of 100+ with no saved name, a "Put 312 on today's board?" line and the name
  field show above the bottom row of the death screen.
- The anonymous-stats notice is in the page HTML (12 px, 50% opacity), not on the canvas.
- First tap: ring lights a wide, easy tunnel, player hops, gravity and scroll start. This teaches lift + light together.
- First 5 s: flat wide corridor (gap ≥ 55% H), no spikes. First spike appears ahead of where it can be revealed by one ping.
- Never explain the multiplier; the filling bar and tick do it.

**First-run ceiling hint (polish review 2, item 10).** Visual only. On the first run of a session, when the bat is
rising and, left alone, would hit a ceiling it has seen within 0.35 s: "EASY — LET IT FALL" (20 px, white) above the bat
(below it when there is no room under the ceiling), for 1 s, and the ceiling ahead is drawn in memory blue at 30%.
At most once per 1.5 s, never while the floor rescue runs. No slow-down near the ceiling: that is an open owner decision.

## 6. Sound (all synthesized; master gain .5; mute button 44×44 bottom right, state in localStorage)
- iOS: create/`resume()` AudioContext inside the first `pointerdown`/`keydown` handler and on any later tap if `state !== 'running'`. The hardware silent switch may still mute it, so never depend on audio.
- Envelopes: linear attack, `exponentialRampToValueAtTime(0.001)` release.

| Sound | Osc | Frequency | Gain / envelope |
|---|---|---|---|
| Ping | sine + sine ×2 at 30% | 1200→600 Hz exp over 180 ms | peak .35, A 5 ms, R 250 ms |
| Echo (**optional bonus**, not needed to survive) | sine | base f = 400 + 800×(1 − d/Rmax) Hz, glide f→0.9f | peak .12, A 5, R 140 ms |
| Multiplier step | square | 660 / 784 / 988 / 1175 Hz for x2…x5 | peak .08, A 2, R 50 ms |
| Death | sawtooth + 120 ms white noise | 220→55 Hz over 250 ms; noise lowpass 1000 Hz | peak .4 / .2, A 2, R 280 ms |
| New best | triangle | 880 then 1320 Hz, 90 ms each | peak .2, A 5, R 90 ms |

- Echo: d = distance to nearest wall in the forward cone (±30°), only if d < Rmax; delay = 2d/900 s after ping (compressed to max 500 ms).
- Keyboard: Space = ping (ignore `repeat`), M = mute. Use `pointerdown` (not click), `touch-action:none`.

## Collision (as built, proto-4)
- The player collides as a circle of radius `hitR - wallInset` = 7 - 2 = **5 world units** around its centre.
  `hitR` 7 is the nominal body size; `wallInset` 2 is deliberate forgiveness so a dart whose drawn tip or tail
  (12 units forward, 9 back) visibly brushes a line does not die. Grazes are forgiven; the centre passing within 5 kills.
- To revisit only with real players watching grazing deaths, not from numbers alone.

## Fatal-wall visibility labels (run log)
- `bright`: revealed ≤ 0.4 s before impact (full brightness). `fading`: 0.4–1.9 s. `memory`: older, at memory level.
  `never`: never lit. The log also stores the actual brightness at impact (0–1) and ms since the wall was last lit.

## Polish pass (2026-12-22)
Rocks are filled (`#3A0A2E`, 45° magenta hatching for colour-blind players; fatal rock `#4A0A18`). The wall fill fades
over the last 100 world units of the lit span instead of ending in a hard edge; outlines stay sharp. Death: 80 ms
hit-stop, 28 shards, red + white rings, the bat tumbles 540°, 9 px shake, red vignette. New best: 1.35× pop and green
sparks. All render-only: physics, scoring and replays are unchanged. Details: docs/ux-review-merged.md.

## First-run rescue (2026-12-22)
A brand-new player's first run: if the bat, left alone, would hit the floor within 0.5 s before their second tap, the
clock slows to 30% and "TAP TO FLY UP" pulses above the bat until they tap. Once per run, never for a player with a
best. Clock only; physics, scores and replays unchanged. Numbers: docs/sim-opening-rescue.md.

