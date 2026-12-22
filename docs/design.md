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

## 4. HUD (font `700 system-ui, sans-serif`, tabular digits; respect `env(safe-area-inset-*)`, margin 16)
| Element | Landscape | Portrait |
|---|---|---|
| Score, 32 px | top centre, y=16 | top centre, y=16 |
| Multiplier, 24 px + meter | top left | centred under score, y=58 |
| Best, 14 px secondary (`BEST 1234`), hidden until a best exists | top right | top right |

- Canvas text is never under 14 px. The left safe-area inset (`--sal`) applies to the multiplier (notch in landscape).
- When the multiplier rises, `x3` (etc.) also shows beside the bat for 400 ms.
- Daily mode: `New cave in 6h 12m` (time to the next UTC midnight) on the ready screen and the death panel.
- Reduced motion (`prefers-reduced-motion`): no shake, no pulsing or pop animations, much softer flashes.
- Show score as integer. HUD draws on top of walls with a black 4 px text stroke.
- Multiplier meter: `x2` in green with a bar 64×6 beneath. Bar fills 0→100% over 1000 ms of silence; on full, level +1, number pops 1.4→1.0 (150 ms), tick plays, bar empties. At x5 bar stays full and pulses α .6–1 at 2 Hz.
- On ping: bar resets to 0, level −1 (min x1), number flashes white 100 ms.
- Charge also shows on the player: glow ring radius 16 + 2×(mult−1), green from x3, so eyes need not leave the action.

## 5. Onboarding (no tutorial screen)
- Start state: black screen, player hovering (no gravity, no scroll), one line centred below: **TAP TO PING** (18 px, white, pulses α .5–1 at 1 Hz).
- The anonymous-stats notice is in the page HTML, not on the canvas.
- First tap: ring lights a wide, easy tunnel, player hops, gravity and scroll start. This teaches lift + light together. Text fades in 300 ms, never returns this session.
- First 5 s: flat wide corridor (gap ≥ 55% H), no spikes. First spike appears ahead of where it can be revealed by one ping.
- Never explain the multiplier; the filling bar and tick do it.

## 6. Sound (all synthesized; master gain .5; mute button 44×44 bottom right, state in localStorage)
- iOS: create/`resume()` AudioContext inside the first `pointerdown`/`keydown` handler and on any later tap if `state !== 'running'`. The hardware silent switch may still mute it, so never depend on audio.
- Envelopes: linear attack, `exponentialRampToValueAtTime(0.001)` release.
- Chain: every sound → bus → soft limiter (WaveShaper: straight to ±.6, then tanh, never past ±.95; no added gain) → master (.5; 0 when muted or the portal forces mute) → speakers.
- Game paused or tab hidden: the AudioContext is suspended. It exists only after a user gesture.
- Button clicks come from one capture-phase `click` listener on `document` for any `button`.
- One-shot nodes disconnect when they end; the drone and shimmer are 21 fixed nodes (with bus and limiter) built once.

| Sound | Osc | Frequency | Gain / envelope |
|---|---|---|---|
| Ping | sine + sine ×2 at 30% | 1200→600 Hz exp over 180 ms | peak .35, A 5 ms, R 250 ms |
| Echo (**optional bonus**, not needed to survive) | sine | base f = 400 + 800×(1 − d/Rmax) Hz, glide f→0.9f | peak .12, A 5, R 140 ms |
| Multiplier step | square | 660 / 784 / 988 / 1175 Hz for x2…x5 | peak .08, A 2, R 50 ms |
| Death | sawtooth + 120 ms white noise | 220→55 Hz over 250 ms; noise lowpass 1000 Hz | peak .4 / .2, A 2, R 280 ms |
| New best | triangle + sine | 880 → 1108.7 → 1318.5 Hz, 90 ms apart; sine 2637 Hz with the last | peak .18 (sine .05), A 5 (sine 20); R 120 / 120 / 500 ms (sine 450) |
| Multiplier lost | sine | 140→90 Hz over 120 ms (each ping that drops the multiplier) | peak .18, A 4, R 120 ms |
| Button click | sine | 1800→1200 Hz over 30 ms | peak .08, A 2, R 28 ms |
| Cave drone | 3 sines → lowpass 400 Hz | 55, 82.4, 164.8 Hz; LFOs 0.11 / 0.07 Hz move the two low notes ±0.3 Hz | mix .5 / .5 / .17 × gain .032; only during a run: 1 s fade in, 600 ms fade out on death |
| Silence shimmer | looped white noise → bandpass 4 kHz Q 6 | 6 Hz tremolo ±35% | gain .12 × c², c = time since last ping ÷ 2.8 s (x1→x5), max 1; cut with τ 20 ms on a ping, follows with τ 100 ms |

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
Rocks are filled (`#3A0A2E`, 45° magenta hatching for colour-blind players; fatal rock `#4A0A18`). Death: 80 ms
hit-stop, 28 shards, red + white rings, the bat tumbles 540°, 9 px shake, red vignette. New best: 1.35× pop and green
sparks. All render-only: physics, scoring and replays are unchanged. Details: docs/ux-review-merged.md.

## First-run rescue (2026-12-22)
A brand-new player's first run: if the bat, left alone, would hit the floor within 0.5 s before their second tap, the
clock slows to 30% and "TAP TO FLY UP" pulses above the bat until they tap. Once per run, never for a player with a
best. Clock only; physics, scores and replays unchanged. Numbers: docs/sim-opening-rescue.md.


## Leaderboard panel (2026-12-22, polish review 2 item 9)
`#lb` in index.html, logic in src/leaderboard.ts. Top to bottom: title, one sub-line per tab ("Today's cave · new cave
in 9h 34m", counted to the next UTC midnight; "Endless · best run this week / ever"), a 40 px segmented control
(Today / This week / All time), then one scroll area: a podium of the top three as cards (order 2 · 1 · 3, 1st raised
12 px; gold `#FFF04D`, cyan, magenta edges and score) and ranks 4+ as rows. Player tags (`#xxxxxx`, 11 px, 50 %
opacity) show only when two shown names are equal (case-insensitive). Under the scroll area one line holds the pinned
"You · #23 of 30 · score" row (green outline; hidden while your own row or card is in view, via IntersectionObserver)
and the name row: unnamed it reads "Your best today: 312 — add a name to rank" (or "Add a name to put your runs on the
board") with a 44 px yellow "Add name" button that opens the field in place; named it is a "Rename" button. Empty board:
a 120 px SVG bat with three pulsing sonar rings, "No one has flown today's cave yet. Your first run takes #1." and a
cyan "Play today's cave" / "Play Endless" button that switches mode and closes the panel. Height ≤ 640 px: compact
group button, no stats notice; ≤ 520 px (landscape phones): 560 px wide panel, single-line podium cards, empty state
side by side. The group-board entry (`#glb`) is still inserted by src/groups.ts above the notice.

## Light pool (review 2, item 7)
The rock fill behind the walls is lit by a round pool per ping (last 12 pings), radius = ping radius, full to 70% and
fading to nothing at the edge; it opens with the ring and dims with the same curve as wall memory. Pool centre height is
halfway between the ping and mid-cave, so the ceiling rock is lit even though most pings are fired low. Overlapping
pools blend and never get brighter than one. Where the revealed wall stops, the last 100 world units of fill darken.
Death adds one full pool of 1.5 × ping radius around the crash. Only the fill fades: wall and rock outlines, rock
fills and hatching are as before, and so is the V9 vignette (clear to 55% of the half diagonal, black 0.55 in the
corners). Render-only.
