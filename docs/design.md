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
- **Changed 2026-12-22: the start, submit and result screens follow docs/death-flow.md; it wins over older lines here.**
- From 400 ms: the **death panel** (HTML, src/deathpanel.ts) over the revealed cave, then **one tap retries**: it
  resets and starts the run with its opening ping, the same as the first tap. (Until 2026-12-22 the restart tap only
  reset to a hover; reviews found that the extra stop breaks the retry loop.) Retry: the Play again button, a tap
  anywhere outside the card, Space or Enter (a focused panel button keeps its own Space / Enter).
- Panel 2.0 (polish review 2, item 1), top to bottom: cause chip (`TOO HIGH` ceiling / `TOO LOW` floor / `HIT A ROCK`;
  12 px caps, red `#FF2D55` on 14% red); score in the display font, 64 px (52 px under 600 px wide, 40 px on short
  portrait screens), counting up over 350 ms; a two-column stats row (12 px labels: LONGEST SILENCE, and in daily mode
  NEW CAVE IN 6h 12m); one 16 px context line (`41 short of your best` within 25% of it, else `Best 1234`; with a
  challenge link for today `17 short of Mia's 32` / `Tied with …` / `You beat Mia's 32` in green); the rank chip
  (cyan on 12% cyan, `#19 this week · #22 all time`; other leaderboard notes are plain grey text, a 🏆 in them is drawn
  as the trophy icon); then the buttons: **Play again** (52 px, full width, cyan fill, black 20 px 700 caps, glow),
  Share + Leaderboard (44 px, outlined, icons), and an Endless / Daily segmented switch (switching goes to the ready
  screen of that mode). An empty `.extra` slot under the rank is kept for a later "add your name" prompt.
- New best (earlier best, score ≥ 100): a green `NEW BEST +212` chip beside the cause (which turns grey), green card
  edge and glow, green score that pops 1 → 1.3 → 1 over 350 ms once the count-up lands, context line `Old best 312`.
- Look: the leaderboard's skin (dark teal gradient, 1 px cyan edge, 16 px radius). Enter: opacity 0→1 and
  translateY 16→0 px over 220 ms, cubic-bezier(.2,.8,.2,1); exit 120 ms fade. The bottom mode bar is not shown while
  the panel is up (it is only on the ready screen now).
- Placement (Renderer.drawDeathPanel, from the card's measured size): never on the red fatal geometry or the bat.
  Portrait: above or below it, wherever there is more room. Landscape: centred, else slid sideways, else above or
  below it, else centred. Short landscape (height ≤ 520 px) lays the card out in two columns (info left, buttons
  right, about 210 px tall). If a small portrait phone has no clear room, the card may still overlap it.
- Paused (tab hidden mid-run): the frame dims 40%, mute shows, "PAUSED · TAP TO RESUME". A tap starts a 3-2-1
  (0.4 s each) and the game stays paused until it ends: display only, physics and replays unchanged.

**New best:** needs an earlier best and a score of 100 or more. During play, the first frame score > best: BEST
label turns green, "NEW BEST" 14 px under score for 900 ms, two-note chime. On death screen: score green, scale
1.3→1.0 over 200 ms, margin shown.

## 4. HUD (display font, 700; respect `env(safe-area-inset-*)`, margin 16)
| Element | Landscape | Portrait |
|---|---|---|
| Score, 32 px | top centre, y=16 | top centre, y=16 |
| Multiplier, 24 px + meter | top left | centred under score, y=58 |
| Best, 14 px secondary (`BEST 1234`), hidden until a best exists | top right | top right |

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

## 4b. Type system (polish review 2, item 2)
- One display font: **Chakra Petch** 600 / 700 (SIL OFL 1.1, art/fonts/), subset to Basic Latin and inlined by
  build.mjs as woff2 data URLs. Used for every canvas word (`FONT(px, weight)` in render.ts), numbers, labels, buttons
  and headings. Body copy (notes, long sentences in panels) stays `system-ui`. CSS: `--font-display`, `--font-body`.
- Size scale, the only sizes to use: **12 / 14 / 16 / 20 / 28 / 40 / 64 px** (`--fs-12` … `--fs-64`). Exceptions on
  record: the death score at 52 px on phones (review spec) and older canvas text not yet moved to the scale.
- Labels at 12 px: 600 weight, .08em letter spacing, colour no darker than `--dim` `#B8C2CA` on black (never `#9AA4AD`
  under 14 px).
- The font has no tabular figures (`tnum`): counting numbers use one fixed box per digit (canvas `number()`, the
  death score's `<i>` per digit), so they do not jitter.
- Canvas text drawn before the font has loaded uses the fallback; main.ts redraws the cached title once it loads.

## 4c. Icons (polish review 2, item 5)
- One inline SVG set (src/icons.ts): 24×24, 2 px stroke, round caps and joins, `currentColor`: speaker on / off,
  trophy, share, group, close, calendar, infinity, replay. No emoji in the UI; 🦇 stays only in the share text.
- Icon buttons (`.ib`): 44×44, 10 px radius, `rgba(255,255,255,.06)` fill, 1 px `rgba(0,245,255,.35)` border;
  hover / focus: `#00F5FF` border and a 12 px glow.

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
| Multiplier lost | sine | 320→200 Hz over 120 ms (each ping that drops the multiplier; 140→90 was lost on phone speakers) | peak .12, A 4, R 120 ms |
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

## 7. Transitions (polish review 2, item 4)
All display only: game state changes on the same tick as before, so physics, scoring and replays are unchanged.
`prefers-reduced-motion`: opacity only, 120 ms, no ring, no movement.
- Title → run: the title HUD (logo, tagline, prompt) is kept as an image for 200 ms, fading out and rising 12 px while
  the first ring launches (render.ts `beginTransitions` / `drawTransitions`). The bottom row (mode bar, name field,
  stats notice) fades out over 150 ms (`fadeShow` in src/ui.ts).
- Death → retry: the panel fades out over 120 ms; the last dead frame is kept as an image and a cyan ring
  (`#00F5FF` at 60%, 3 px) sweeps from the bat to the screen corners over 280 ms (ease-out); the old revealed cave
  shows only outside the ring and fades as it goes.
- Overlays (leaderboard, group / share panel): enter scale .96 → 1 + fade over 180 ms (the backdrop and its blur fade
  in with it); exit a 120 ms fade, input off at once (src/ui.ts `layerExit`, checked once per frame from the game loop).
- Death panel: enter fade + rise 16 px over 220 ms; exit 120 ms fade.
- UI sounds: every HTML button calls `uiClick()` (src/ui.ts), which plays `sfx.click` once src/audio.ts has one.

## Merge notes, polish build (2026-12-22)
- The name ask (`#startname`) sits inside the death panel (`#dp .extra`) and replaces the plain "add a name" note.
- One click sound: the delegated listener in src/audio.ts covers every button (real clicks only).
- Light ends (`softEnds`) darken the fill's own shape and only where the known wall really stops, not at the screen edge.
- Short landscape: the death panel is 500 px wide; with no clear spot it moves as far right as it can.

## Smooth cave lines (2026-12-22)
Walls and rocks are drawn as curves through the collision vertices (`src/smooth.ts`): neighbours share a tangent and the
handles are capped, so the drawn line stays within 1.69 units of the collision line (500 caves, `npm run smooth`), under
the 2-unit `wallInset` leeway. Drawing only: collisions, caves, scores and replays are unchanged.
