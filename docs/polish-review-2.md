# Polish review 2: why Echo Pup still feels raw (2026-12-22)

Review only, no game code changed. Local build (`node build.mjs`, `npm run db:local`, `wrangler dev --local --port 8797`), so nothing touched the live leaderboard. Screenshots: `docs/polish-review-2/<screen>-<size>.jpg` at desktop 1440×900, phone portrait 390×844 and phone landscape 844×390. HTML gallery: `docs/polish-review-2/index.html`.

## Verdict

About 70% of the way to "finished". The game itself (the cave, the rocks, the bat, the death hit) now looks good in motion. What feels raw is everything around it: system-font type with no scale, a text-only death panel plus a second button bar, emoji icons, hard cuts between every screen, a title that is mostly a form, and almost no sound. Items 1–10 are about 5–7 working days. They change no physics and no scoring, and keep every colour rule.

## How it was played

Headless Chromium (Playwright) at each size, with real mouse clicks or touch taps sent on a timer. The tapping decision used only cave the screen had shown: first-timers react to what is lit right now (380 ms reaction, extra nervous taps), casual players remember what they have seen (240 ms), skilled players look further and tap less (160 ms). 10 runs per player type per size, 90 runs in all. The built-in browser was used for a hands-on look; its screenshots are downscaled, so the archive shots come from the headless browser. Sound was judged from `src/audio.ts` (a headless browser cannot listen).

| Player | Runs | Median score | Best | Median run | Runs under 5 s | Taps per s | Top multiplier | Deaths: ceiling / floor / rock |
|---|---|---|---|---|---|---|---|---|
| First-timer | 30 | 58 | 140 | 4.6 s | 17 | 1.46 | x3 | 30 / 0 / 0 |
| Casual | 30 | 291 | 610 | 19.2 s | 0 | 1.25 | x3 | 19 / 0 / 11 |
| Skilled | 30 | 728 | 1192 | 35.5 s | 0 | 1.10 | x4 | 12 / 7 / 11 |

Bots are not people; read these as "how the game responds to each style", not as balance data.

## What makes it feel raw

- **Type.** One system font, bold, 13–18 px, no scale. The logo is the same font. Nothing says "this is a designed game".
- **Hierarchy.** Death panel and title stack many equal lines. The eye has no first, second and third thing to read.
- **Two UI systems.** Canvas text (title, HUD, death panel) and HTML (buttons, panels) look different and do not line up.
- **Cuts, not transitions.** Title → run, death → retry and every panel are hard cuts or a pop.
- **Icons.** Emoji for mute, trophy, groups and close. They change per OS and clash with the neon line style.
- **Framing.** The lit area ends in vertical edges; desktop and portrait show big empty black areas with no vignette or depth.
- **Sound.** Four effects, no ambience, no UI sounds. Silence, the core mechanic, sounds like nothing.
- **First 10 s.** A name form on the first screen; first-timers die in about 5 s, mostly against the ceiling, with no help.

## What polished one-button games do

- Polished one-button games put one huge number and one huge button on screen after a run; everything else is secondary and smaller. Retry is a big physical button, not text.
- They use one custom display face for logo, score and buttons, and a strict size scale. Numbers are the hero typography.
- Every state change is animated: the title flies away, the play field slides in, the result panel springs up, numbers count. Typical timings are 150–300 ms with ease-out or a slight overshoot.
- The idle title is a live demo of the game (attract mode), with the hero in the centre and one call to action.
- Audio carries the mood: an ambient bed, a satisfying core-action sound that changes with combo level, UI clicks, and a distinct reward sting.
- Leaderboards lead with the podium and "you", not a form. The empty state invites a first run.
- Sharing is a generated image card with the score, so the post itself advertises the game.

## Screen by screen

### Title screen (three taglines)

- The logo is the system font in bold capitals with wide letter spacing and a glow. It reads as a placeholder, not a brand: there is no mark, no mascot and no lettering of its own.
- Nothing leads the eye. The title, tagline, a tiny bat on the far left, "TAP TO PING", a name field, a hint, the mode toggle, a trophy emoji and the stats notice all compete, and most are 13–15 px grey.
- Text collides with the cave. In portrait the tagline and the rotate hint sit on the ceiling line, and the name field sits on the floor line. In landscape the logo overlaps the top wall.
- The cave is lit only to about 55% of the width on desktop, then cuts off hard. A teal column of rock fill ends in a vertical edge, which looks like a rendering bug rather than light.
- The name field on the very first screen asks for commitment before the player has had any fun. It turns the title into a form.
- All three taglines are fine. "The less you tap, the more you score." is the only one that teaches the scoring twist; keep it as the default.

Screenshots: [title-tag0-desktop](polish-review-2/title-tag0-desktop.jpg), [title-tag0-portrait](polish-review-2/title-tag0-portrait.jpg), [title-tag0-landscape](polish-review-2/title-tag0-landscape.jpg), [title-tag1-desktop](polish-review-2/title-tag1-desktop.jpg), [title-tag1-portrait](polish-review-2/title-tag1-portrait.jpg), [title-tag1-landscape](polish-review-2/title-tag1-landscape.jpg), [title-tag2-desktop](polish-review-2/title-tag2-desktop.jpg), [title-tag2-portrait](polish-review-2/title-tag2-portrait.jpg), [title-tag2-landscape](polish-review-2/title-tag2-landscape.jpg), [title-daily-desktop](polish-review-2/title-daily-desktop.jpg), [title-daily-portrait](polish-review-2/title-daily-portrait.jpg), [title-daily-landscape](polish-review-2/title-daily-landscape.jpg)

### First run: the first ping and the rescue

- The first tap swaps the title for the run in a single frame. There is no "go" beat, no title exit and no camera move, so the first second feels like a page change, not a launch.
- The ping ring is a 1–2 px pale line at low alpha. As the game's core verb it is under-sold: there is no bright leading edge, no second echo ring and no bloom where it touches a wall.
- The rescue prompt "TAP TO FLY UP" is small text placed away from the bat, while the bat sits on the floor line. It works, but it reads as a debug message.
- Play data: simulated first-timers who tap a lot died in a median of about 5 s, and every one of those deaths was against the ceiling ("TOO HIGH"). The rescue only catches falling, so the most common first death gets no help.

Screenshots: [firstrun-ping-desktop](polish-review-2/firstrun-ping-desktop.jpg), [firstrun-ping-portrait](polish-review-2/firstrun-ping-portrait.jpg), [firstrun-ping-landscape](polish-review-2/firstrun-ping-landscape.jpg), [firstrun-rescue-desktop](polish-review-2/firstrun-rescue-desktop.jpg), [firstrun-rescue-portrait](polish-review-2/firstrun-rescue-portrait.jpg), [firstrun-rescue-landscape](polish-review-2/firstrun-rescue-landscape.jpg)

### Mid-run at x1, x2 and x3

- The HUD is three loose pieces: a 32–36 px score in the middle, a tiny green "x2" with 12×6 px pips top-left on desktop (under the score in portrait), and grey 14 px "BEST" text top-right. Nothing groups them, and on 1440 px they are lost in the corners.
- The multiplier is the scoring idea of the game, yet x3 and x1 look almost the same apart from the digit. There is no colour step, no glow increase and no sound bed that rises with the multiplier.
- Desktop and portrait show a lot of dead black. The cave band fills about 60% of the height in portrait, and the lit area ends mid-screen on desktop. A polished game frames the play with a vignette, depth or edge glow so the black looks deliberate.
- The bat is about 16 px on a 1440 px screen. Its glow halo is nice, but the hero is tiny and there is no trail or wing particles to show speed.

Screenshots: [run-x1-desktop](polish-review-2/run-x1-desktop.jpg), [run-x1-portrait](polish-review-2/run-x1-portrait.jpg), [run-x1-landscape](polish-review-2/run-x1-landscape.jpg), [run-x2-desktop](polish-review-2/run-x2-desktop.jpg), [run-x2-portrait](polish-review-2/run-x2-portrait.jpg), [run-x2-landscape](polish-review-2/run-x2-landscape.jpg), [run-x3-desktop](polish-review-2/run-x3-desktop.jpg), [run-x3-portrait](polish-review-2/run-x3-portrait.jpg), [run-x3-landscape](polish-review-2/run-x3-landscape.jpg)

### Rock reveal

- The filled, hatched magenta rocks are the best-looking thing in the game: clear, on-palette and readable.
- The reveal itself has no "hit": the rock just appears when the ring passes. A 90 ms brighter outline and a short tick sound, given only to rocks, would make the danger register (this was item 5 of the last review and is still open).

Screenshots: [run-rock-reveal-desktop](polish-review-2/run-rock-reveal-desktop.jpg), [run-rock-reveal-portrait](polish-review-2/run-rock-reveal-portrait.jpg), [run-rock-reveal-landscape](polish-review-2/run-rock-reveal-landscape.jpg)

### Death screens: rock, too high, too low

- The panel is a 60%-black rounded box with a 1 px cyan edge, drawn on the canvas. Inside are 5–7 centred lines of 14 px text in five colours (white, red, grey, yellow, white). There is no hierarchy after the score: the cause, the best, the silence, the rank and the countdown all look equally important.
- "TAP TO RETRY" is pulsing text, not a button. Share, the trophy and the mode toggle sit far below in a separate HTML bar with a different look. The death screen is two UI systems stacked on top of each other.
- The rank line ("#19 this week · #22 all time") is yellow, which is the bat's colour. The best thing on the screen (you are ranked) is styled like a footnote.
- Retry is a hard cut. One tap snaps from the fully revealed cave to a black new cave in one frame. There is no wipe, no fade and no breath.
- The death itself (hit-stop, shards, rings, tumble, vignette) is good now. The panel that follows is what feels raw.

Screenshots: [death-rock-desktop](polish-review-2/death-rock-desktop.jpg), [death-rock-portrait](polish-review-2/death-rock-portrait.jpg), [death-rock-landscape](polish-review-2/death-rock-landscape.jpg), [death-toohigh-desktop](polish-review-2/death-toohigh-desktop.jpg), [death-toohigh-portrait](polish-review-2/death-toohigh-portrait.jpg), [death-toohigh-landscape](polish-review-2/death-toohigh-landscape.jpg), [death-toolow-desktop](polish-review-2/death-toolow-desktop.jpg), [death-toolow-portrait](polish-review-2/death-toolow-portrait.jpg), [death-toolow-landscape](polish-review-2/death-toolow-landscape.jpg)

### New best

- The green count-up with the 1.35× pop and the spark ring is a real reward moment. It is still small: the sparks are thin 2 px strokes at a 70 px radius and last 0.6 s.
- The rest of the panel does not change: same box, same edge, same retry text. A new best should take over the panel: a green border, a "NEW BEST" ribbon above the number, the old best struck through beside it, and a longer, two-part sound.

Screenshots: [death-newbest-pop-desktop](polish-review-2/death-newbest-pop-desktop.jpg), [death-newbest-pop-portrait](polish-review-2/death-newbest-pop-portrait.jpg), [death-newbest-pop-landscape](polish-review-2/death-newbest-pop-landscape.jpg), [death-newbest-desktop](polish-review-2/death-newbest-desktop.jpg), [death-newbest-portrait](polish-review-2/death-newbest-portrait.jpg), [death-newbest-landscape](polish-review-2/death-newbest-landscape.jpg)

### Daily death with the countdown

- "New cave in 9h 34m" is grey 14 px text in the middle of the stack. The daily cave is the reason to come back tomorrow, but the countdown has no visual of its own.
- The challenge result ("You beat Kai's 266 ✓") is the most social line in the game, and it is the same size as "longest silence 1.6s".
- The "Add a name in 🏆 today to get ranked" line uses an emoji as a UI reference inside canvas text.

Screenshots: [death-daily-desktop](polish-review-2/death-daily-desktop.jpg), [death-daily-portrait](polish-review-2/death-daily-portrait.jpg), [death-daily-landscape](polish-review-2/death-daily-landscape.jpg), [death-daily-ranked-desktop](polish-review-2/death-daily-ranked-desktop.jpg), [death-daily-ranked-portrait](polish-review-2/death-daily-ranked-portrait.jpg), [death-daily-ranked-landscape](polish-review-2/death-daily-ranked-landscape.jpg)

### Pause and the 3-2-1

- Pause is a 40% black dim with "PAUSED · TAP TO RESUME" in 18 px text. The countdown digit is 48 px with no ring or scale animation.
- It is functional and clear. Small upgrades (a ring that shrinks with each digit, a tick sound per digit) would make it feel finished.

Screenshots: [pause-desktop](polish-review-2/pause-desktop.jpg), [pause-portrait](polish-review-2/pause-portrait.jpg), [pause-landscape](polish-review-2/pause-landscape.jpg), [pause-countdown-desktop](polish-review-2/pause-countdown-desktop.jpg), [pause-countdown-portrait](polish-review-2/pause-countdown-portrait.jpg), [pause-countdown-landscape](polish-review-2/pause-countdown-landscape.jpg)

### Leaderboard: empty and full, every tab

- The neon panel (gradient, cyan edge, scanlines, staggered rows, gold/cyan/magenta top three) is the most finished screen. It still reads as a styled list, not a leaderboard people want to climb.
- The name form sits above the list in every tab, with a bright yellow Save button, so the first thing you see is a form, not the ranking.
- Every name carries a grey "#1fnyk7" tag. It is needed to tell two "Pip"s apart, but on every row it adds noise and looks technical.
- The empty state is one grey line: "No scores yet. Be the first." On launch day most boards will be empty or thin, so this is the state most players will see.
- The "Make a group board" button is a full-width outlined button inside the list area. It is as loud as the list itself.
- Your own row is outlined green, but when it is off-screen there is no sticky "You" row at the bottom, so you scroll to find yourself.
- At 390 px the panel fills the screen and scrolls the whole list. The top three do not stand out beyond their text colour.

Screenshots: [lb-empty-daily-desktop](polish-review-2/lb-empty-daily-desktop.jpg), [lb-empty-daily-portrait](polish-review-2/lb-empty-daily-portrait.jpg), [lb-empty-daily-landscape](polish-review-2/lb-empty-daily-landscape.jpg), [lb-empty-week-desktop](polish-review-2/lb-empty-week-desktop.jpg), [lb-empty-week-portrait](polish-review-2/lb-empty-week-portrait.jpg), [lb-empty-week-landscape](polish-review-2/lb-empty-week-landscape.jpg), [lb-empty-all-desktop](polish-review-2/lb-empty-all-desktop.jpg), [lb-empty-all-portrait](polish-review-2/lb-empty-all-portrait.jpg), [lb-empty-all-landscape](polish-review-2/lb-empty-all-landscape.jpg), [lb-full-daily-desktop](polish-review-2/lb-full-daily-desktop.jpg), [lb-full-daily-portrait](polish-review-2/lb-full-daily-portrait.jpg), [lb-full-daily-landscape](polish-review-2/lb-full-daily-landscape.jpg), [lb-full-week-desktop](polish-review-2/lb-full-week-desktop.jpg), [lb-full-week-portrait](polish-review-2/lb-full-week-portrait.jpg), [lb-full-week-landscape](polish-review-2/lb-full-week-landscape.jpg), [lb-full-all-desktop](polish-review-2/lb-full-all-desktop.jpg), [lb-full-all-portrait](polish-review-2/lb-full-all-portrait.jpg), [lb-full-all-landscape](polish-review-2/lb-full-all-landscape.jpg), [lb-full-daily-me-desktop](polish-review-2/lb-full-daily-me-desktop.jpg), [lb-full-daily-me-portrait](polish-review-2/lb-full-daily-me-portrait.jpg), [lb-full-daily-me-landscape](polish-review-2/lb-full-daily-me-landscape.jpg)

### Share

- Without a native share sheet (desktop browsers), Share opens a panel with a raw textarea showing the text and a long base64-looking /c/ link. It works, but it looks like a developer tool.
- There is no share card (an image of your run). Polished games share a picture, because a picture gets the tap in a chat or on Facebook.

Screenshots: [share-desktop](polish-review-2/share-desktop.jpg), [share-portrait](polish-review-2/share-portrait.jpg), [share-landscape](polish-review-2/share-landscape.jpg)

### Group create, invite, board and join

- All panels now share the neon skin, which is a big step. Inside they are plain web forms: 13 px labels, default-looking inputs, and paragraphs of explanation.
- The invite panel shows two long URLs in input boxes (invite and admin). The admin link warning is the most important line and it is the smallest.
- The group board is a good, clear list. It lacks a header moment: the group name is plain bold text, with no badge and no "3 of 8 played today" progress bar.
- On desktop the panels stay at phone size (about 420 px wide) with small text in the middle of a 1440 px screen.

Screenshots: [group-create-desktop](polish-review-2/group-create-desktop.jpg), [group-create-portrait](polish-review-2/group-create-portrait.jpg), [group-create-landscape](polish-review-2/group-create-landscape.jpg), [group-invite-desktop](polish-review-2/group-invite-desktop.jpg), [group-invite-portrait](polish-review-2/group-invite-portrait.jpg), [group-invite-landscape](polish-review-2/group-invite-landscape.jpg), [group-board-new-desktop](polish-review-2/group-board-new-desktop.jpg), [group-board-new-portrait](polish-review-2/group-board-new-portrait.jpg), [group-board-new-landscape](polish-review-2/group-board-new-landscape.jpg), [group-board-full-desktop](polish-review-2/group-board-full-desktop.jpg), [group-board-full-portrait](polish-review-2/group-board-full-portrait.jpg), [group-board-full-landscape](polish-review-2/group-board-full-landscape.jpg), [group-join-desktop](polish-review-2/group-join-desktop.jpg), [group-join-portrait](polish-review-2/group-join-portrait.jpg), [group-join-landscape](polish-review-2/group-join-landscape.jpg)

### Challenge link

- The yellow "Beat Kai's 266" pill at the top of the title is clear and good.
- The title does not change otherwise: no "Kai challenged you" moment, and no preview of the target. The challenge result on the death panel is a single line among many.

Screenshots: [challenge-title-desktop](polish-review-2/challenge-title-desktop.jpg), [challenge-title-portrait](polish-review-2/challenge-title-portrait.jpg), [challenge-title-landscape](polish-review-2/challenge-title-landscape.jpg), [challenge-death-desktop](polish-review-2/challenge-death-desktop.jpg), [challenge-death-portrait](polish-review-2/challenge-death-portrait.jpg), [challenge-death-landscape](polish-review-2/challenge-death-landscape.jpg)

## Polish plan, ranked

Every item keeps the visual rules (black until a ping, cyan walls, magenta rocks, red crash, green multiplier, amber/yellow bat) and changes no physics or scoring. Effort: S ≈ half a day, M ≈ 1–2 days, L ≈ 3+ days.

### Must, before the 4 Jan post and CrazyGames

**1. Death panel 2.0: one panel with real buttons** (M). The death screen is seen after every run, more than any other screen. It is where "raw" is felt most: flat text, a text-only retry, and a second button bar below.

- Move the panel to HTML (the same skin as the leaderboard), shown 400 ms after death (the current lock). Enter: opacity 0→1 and translateY 16→0 px over 220 ms, cubic-bezier(.2,.8,.2,1).
- Layout, top to bottom: cause chip (pill, 12 px caps, red #FF2D55 text on rgba(255,45,85,.14)); score in the display font at 64 px desktop / 52 px phone; one context line at 16 px (best, "12 short of your best", or the challenge result); a rank chip in cyan (#00F5FF on rgba(0,245,255,.12)): "#19 this week"; then buttons.
- Buttons: primary "Play again" 52 px tall, full panel width, cyan fill #00F5FF with black 18 px 700 text, a 2 px glow; then a row of two 44 px secondary buttons, Share and Leaderboard (outlined, SVG icons). Space and Enter still retry; a tap outside the panel also retries.
- Move "longest silence" and the daily countdown into a small 13 px stats row under the score (two columns). Hide the bottom mode bar while the panel is up.
- Keep the placement rule that never covers the fatal rock (it moves to the HTML panel position).
- Files: src/render.ts (drawDeathPanel removed or reduced), index.html (panel markup and CSS), src/main.ts (buttons, show and hide)

**2. A type system and one display font** (S). Every word is system-ui bold at 13–18 px. One font family with a clear size scale is the cheapest way to make every screen look designed.

- Display font: Chakra Petch 600/700 (SIL OFL), subset to A–Z, 0–9 and punctuation, inlined as a woff2 data URI (about 18 KB) so the single-file CrazyGames build still works. Body stays system-ui.
- Scale: 12 / 14 / 16 / 20 / 28 / 40 / 64 px. Labels at 12 px use 600 weight and .08em letter spacing; never grey under 14 px on black (use #B8C2CA, not #9AA4AD, for small text).
- Numbers: tabular figures everywhere (score, ranks, countdown).
- Files: build.mjs (inline font), index.html (@font-face, CSS variables), src/render.ts (FONT constant)

**3. Title screen redesign** (M). The first screen decides whether a portal player taps. Now it is a form with a logo in system font.

- Wordmark: "ECHO PUP" in the display font at clamp(44px, 9vw, 96px), cyan #00F5FF with a 0 0 18px glow, plus a small bat glyph (the in-game bat at 3×) sitting on the "O" or beside the word.
- Attract mode: the bat flies in the middle third of the screen and pings every 1.1 s (the demo pings already exist), so the cave lights around it. The bat moves to the screen centre horizontally on the title, then eases to its play position (frac) over 300 ms on the first tap.
- One call to action: a 56 px pill "TAP TO PLAY" (outlined cyan, pulsing ring) 24 px under the tagline. Remove the name field from the title; ask for a name on the death panel after the first run of 100+ ("Put 312 on today's board?").
- Bottom row: the mode toggle as a segmented control with SVG icons (∞ Endless, calendar Daily) and a leaderboard icon button, 44 px tall. Move the stats notice to a 12 px line at 50% opacity, or into a small "i" button.
- Keep-out rule: no title text may sit within 12 px of a wall line. On short or narrow screens the walls start further apart on the title, or the text gets a 70% black backing plate.
- Files: src/render.ts (drawHud ready branch), index.html (#startname, #modebar), src/main.ts

**4. Screen transitions** (M). Every state change is a hard cut now (title → run, death → retry, panels). Transitions are what make a game feel produced.

- Title → run: title, tagline and CTA fade out and move up 12 px over 200 ms while the first ping ring launches. Bottom bar fades out over 150 ms.
- Death → retry: on the retry tap, the death panel fades out over 120 ms, then a cyan ring from the bat sweeps the screen (radius 0 → screen diagonal over 280 ms, 3 px, #00F5FF at 60%) and the revealed cave fades to black behind it. Purely visual: the new run starts on the same tick as now.
- Panels (leaderboard, groups, share): one shared enter (scale .96→1, opacity 0→1, 180 ms) and exit (120 ms, opacity only). The backdrop blur fades in over 180 ms.
- Reduced motion: opacity only, 120 ms.
- Files: src/render.ts, src/main.ts, index.html (CSS), src/groups.ts, src/leaderboard.ts

**5. SVG icons instead of emoji** (S). Emoji (🔊 🔇 🏆 👥 🦇 ✕) look different on every OS. In a neon UI they look like they came from a different game.

- One 24×24 inline SVG set, 2 px stroke, round caps, currentColor: speaker on/off, trophy, share, group, close, calendar, infinity.
- Buttons: 44×44 px, 10 px radius, rgba(255,255,255,.06) fill, 1 px rgba(0,245,255,.35) border; hover/focus: border #00F5FF, 0 0 12px glow.
- Keep 🦇 only in the share text (that goes to chat apps).
- Files: index.html, src/main.ts, src/groups.ts, src/leaderboard.ts, src/render.ts (the 🏆 line on the death panel)

**6. HUD as one unit** (S). The score, multiplier and best are three loose items. The multiplier is the scoring idea and should be the thing the eye checks.

- Top centre: score in the display font, 40 px desktop / 34 px phone, white with a 0 0 10px rgba(255,255,255,.35) glow.
- Directly under it: a multiplier pill (green #39FF14 text on rgba(57,255,20,.12), 999 px radius, 22 px tall) holding "x3" and the four pips as 14×4 px rounded bars. The pill grows one step brighter per level: x1 at 40% opacity, x2 70%, x3+ 100% with a soft glow.
- Losing the multiplier (a ping during x2+): the pill flashes white for 100 ms and shakes 3 px horizontally for 150 ms. No red (red is the crash colour).
- "BEST" moves under the pill as a 12 px label, only while the score is within 25% of it ("BEST 514 · 38 to go"). DAILY CAVE becomes a small chip top-right.
- Files: src/render.ts (drawHud)

**7. Light that ends like light** (M). The lit area ends in vertical edges (a teal column on desktop, a hard cut where walls stop). It looks like a bug and makes the screen feel half-drawn.

- Rock fill behind walls fades radially from each ring's centre (falloff over the last 30% of the ping radius), not in vertical strips, so a ping makes a round pool of light.
- Add a full-screen vignette: radial gradient from transparent at 55% to rgba(0,0,0,.55) at the corners, drawn last before the HUD.
- Wall strokes outside the light keep the memory blue fade; nothing new is shown in the dark, so the "black until a ping" rule holds.
- Files: src/render.ts (rock fill pass)

**8. Sound bed and UI sounds** (M). There are four effects and silence between them. Silence is the scoring mechanic, so it needs a soundscape that makes silence feel tense, not empty.

- Cave drone: two detuned sines (55 Hz and 82.4 Hz, ±0.3 Hz LFO) through a 400 Hz low-pass, at −30 dB, starting on the first tap and fading over 600 ms on death.
- Silence tension: a soft high shimmer (filtered noise, 4 kHz band-pass) whose volume rises with the multiplier pip charge, cut on each ping.
- UI: a 30 ms click (sine 1800→1200 Hz) on every button; a two-note rising tick on multiplier up exists; add a low thud (sine 140→90 Hz, 120 ms) on multiplier lost; a 3-2-1 tick on resume.
- Death: add a 400 ms reverb tail (a convolver with generated noise impulse) to the existing sting. New best: a three-note arpeggio (880, 1108, 1320 Hz, triangle, 90 ms each).
- Mute: an SVG icon; remember the choice (already done).
- Files: src/audio.ts, src/main.ts

**9. Leaderboard redesign** (M). On launch day most boards are empty or thin, and the board is the main reason to post the game in a gym group.

- Header: "LEADERBOARD" becomes a title in the display font at 28 px (no letter spacing beyond .04em), with a sub-line per tab: "Today's cave · new cave in 9h 34m".
- Tabs: "Today", "This week", "All time" as a segmented control, 40 px tall.
- Podium: the top three as three cards in a row (gold #FFF04D, cyan, magenta edges), 1st raised by 12 px, each with rank, name and score in the display font. Ranks 4+ as the current rows.
- Tags: hide "#tag" unless two visible names are equal; then show it at 11 px, 50% opacity.
- Your row: sticky at the bottom of the list when you are not in view ("You · #23 · 312"), green outline as now.
- No name yet: replace the form with a single row at the bottom: "Your best today: 312 — add a name to rank" with a 44 px "Add name" button that expands the field.
- Empty state: a 120 px sonar illustration (bat plus three rings, drawn in SVG) and "No one has flown today's cave yet. Your first run takes #1." with a primary "Play today's cave" button.
- Group entry: a compact row under the tabs ("👥" replaced by the group icon): "Make a board for your gym" as a text button, not a full-width box.
- Files: index.html (#lb markup and CSS), src/leaderboard.ts, src/groups.ts (entry button)

**10. First 10 seconds: help with the ceiling too** (S). In play tests the most common first death was the ceiling, after a few quick taps. The rescue only catches a fall.

- Visual only, no physics change: on the first run of a session, when the bat is within 0.35 s of a seen ceiling and rising, show "EASY — LET IT FALL" (20 px, white) above the bat for 1 s, and draw the ceiling line in memory blue at 30% while the hint shows.
- Owner decision: whether to also slow time near the ceiling on the very first run, as the floor rescue does. That changes the first-run feel, not scoring or replays of later runs.
- Files: src/main.ts (rescue), src/render.ts

### Should

**11. Share card image** (M). A picture gets far more taps in a chat or a Facebook post than a line of text.

- Render a 1200×630 PNG on an offscreen canvas: black, the run's revealed cave strip, the bat, the score at 120 px, "Today's cave · Tue 22 Dec", the rank chip, and "echopup" small. Pass it to navigator.share({files}) where supported; else show it in the share panel with a Copy button.
- The share panel: show the card, the text in a styled block (not a textarea), one primary "Copy link" button.
- Files: src/groups.ts (shareRun), new src/card.ts

**12. New best takes over the panel** (S). The biggest reward moment should be bigger than a normal death.

- Panel border turns green #39FF14 with a 0 0 20px glow; a "NEW BEST" ribbon (12 px caps, black on green) sits above the score; the old best is shown struck through at 16 px beside the new one.
- Sparks: 32 instead of 20, 3 px, radius ×1.5, 0.9 s. A soft green flash over the whole screen at 10% for 150 ms.
- Files: src/render.ts or the new death panel

**13. Bat and ping juice** (S). The hero and the core verb should feel great every tap.

- Ping ring: a 3 px bright leading edge (#CFFFFF) with a 10 px soft trailing glow at 25%, plus a second thin ring 90 ms behind.
- Bat: 1.25× size on screens ≥ 900 px wide (render only, hit radius unchanged); a 6-point amber trail at 30% alpha fading over 150 ms; wing flap squash (scaleY 0.8 for 60 ms) on each ping.
- Multiplier up: the bat's halo turns green for 200 ms.
- Files: src/render.ts

**14. Daily countdown and challenge as features** (S). The daily cave and challenges are the return hooks; they need their own visuals.

- Countdown: a chip "NEW CAVE 9:34:12" with a thin ring that empties over 24 h, on the death panel and on the daily title.
- Challenge: on the title, a "Kai challenged you · beat 266" card under the logo; on death, the result as a big line with a ✓ or "12 short", in green or white.
- Files: src/render.ts, src/groups.ts, index.html

**15. Group panels as screens, not forms** (M). The group board is what the CrossFit post sells.

- Board header: the group name at 28 px in the display font, "Tue 22 Dec · today's cave", and a progress bar "3 of 8 played today" (cyan fill).
- Invite: one big "Copy invite link" button; the URL as small text under it; the admin link folded behind "Admin link (keep private)" with the warning at 14 px in yellow.
- Desktop: panel width 520 px and body text 16 px at ≥ 900 px.
- Files: src/groups.ts (CSS and markup)

**16. Pause polish** (S). Small, but seen on every tab switch on phones.

- A 120 px ring around the countdown digit that empties per second; the digit scales 1.3→1 over 200 ms; a tick sound per digit. "PAUSED" in the display font at 28 px with "Tap to resume" at 16 px.
- Files: src/render.ts (drawPaused), src/audio.ts

### Later

**17. Depth layers behind the cave** (M). Makes the black feel like a space.

- Two parallax layers of very faint far walls (#00303A at 15% and 8%), lit only by the ping (so the rule holds), moving at 0.5× and 0.25× speed.
- Files: src/render.ts

**18. Rock reveal flash and dust motes** (S). Open from the last review (items 5 and 6).

- Rocks: #FFC8F0 outline at 5 px for 90 ms when first lit, plus a two-frame fill pulse; dust motes only inside the light.
- Files: src/render.ts

**19. Shorter challenge links** (M). The /c/ id is a long base64 string; a short id looks trustworthy in a Facebook post.

- Store challenges server-side with an 8-character id.
- Files: server/groups.ts, src/groups.ts

**20. Music** (L). A short loop helps portal retention, but it is a content job.

- A 60–90 s dark synth loop at 80 bpm, ducked under the effects, off by default if the portal asks.
- Files: src/audio.ts, an audio asset

## Proposals in short

- **Title screen:** items 2, 3, 5 — wordmark in the display font with the bat glyph, attract-mode bat in the centre, one "TAP TO PLAY" pill, no name field, icon buttons, text kept off the wall lines.
- **Leaderboard:** item 9 — podium cards, sticky "You" row, tags only on name clashes, a designed empty state that asks for the first run, the name form replaced by one row.
- **Transitions:** item 4 — title exit 200 ms, retry ring wipe 280 ms, one shared panel enter (180 ms) and exit (120 ms), opacity only under reduced motion.
