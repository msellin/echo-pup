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
**Death (300 ms total; input ignored for first 150 ms, restart live by 250 ms):**
- 0–60 ms: all on-screen walls snap to α 1, so the player sees what hit them; the struck segment turns `#FF2D55`.
- 0–250 ms: player replaced by 10 line shards (8 px, red), 220 px/s outward, fading.
- 0–150 ms: screen shake ±6 px decaying. No full-screen flash.
- Then hold the revealed cave with score + `TAP` (16 px, `#9AA4AD`). A tap restarts instantly (same frame, no fade). That tap does not also ping.

**New best:** during play, the first frame score > best: BEST label turns green, "NEW BEST" 14 px under score for 900 ms, two-note chime. On death screen: score green, scale 1.3→1.0 over 200 ms.

## 4. HUD (font `700 system-ui, sans-serif`, tabular digits; respect `env(safe-area-inset-*)`, margin 16)
| Element | Landscape | Portrait |
|---|---|---|
| Score, 32 px | top centre, y=16 | top centre, y=16 |
| Multiplier, 24 px + meter | top left | centred under score, y=58 |
| Best, 14 px secondary (`BEST 1234`) | top right | top right |

- Show score as integer. HUD draws on top of walls with a black 4 px text stroke.
- Multiplier meter: `x2` in green with a bar 64×6 beneath. Bar fills 0→100% over 1000 ms of silence; on full, level +1, number pops 1.4→1.0 (150 ms), tick plays, bar empties. At x5 bar stays full and pulses α .6–1 at 2 Hz.
- On ping: bar resets to 0, level −1 (min x1), number flashes white 100 ms.
- Charge also shows on the player: glow ring radius 16 + 2×(mult−1), green from x3, so eyes need not leave the action.

## 5. Onboarding (no tutorial screen)
- Start state: black screen, player hovering (no gravity, no scroll), one line centred below: **TAP TO PING** (18 px, white, pulses α .5–1 at 1 Hz).
- First tap: ring lights a wide, easy tunnel, player hops, gravity and scroll start. This teaches lift + light together. Text fades in 300 ms, never returns this session.
- First 5 s: flat wide corridor (gap ≥ 55% H), no spikes. First spike appears ahead of where it can be revealed by one ping.
- Never explain the multiplier; the filling bar and tick do it.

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
