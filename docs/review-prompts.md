# Review prompts for external AI reviewers

Paste one prompt per reviewer, together with the repo link (https://github.com/msellin/ping) and the live game
(https://ping.sellinmargus.workers.dev). Each prompt is one kind of review, so the answers stay focused.

## 1. Echo Pup: name and visual direction

```text
I'm making an original one-button browser arcade game, currently called PING, and I'm considering renaming it "Echo Pup".
Play it: https://ping.sellinmargus.workers.dev. Code: https://github.com/msellin/ping (src/render.ts draws everything; docs/design.md and docs/visual-review.md describe the look).

WHAT IT IS
You fly through a pitch-black cave. Each tap sends a sonar ping that lifts you and briefly lights the cave walls as an expanding ring. The walls then fade to a faint memory line. Staying silent raises a score multiplier (up to x5), so the skill is tapping as little as possible.
Current look: black background, cyan neon wall lines, magenta rocks, a small yellow arrow as the player, glow, procedural sound. No characters, no story.

THE QUESTION
If it's called "Echo Pup" (a pup is a baby bat), how should the visuals change, and how far?
1. Does "Echo Pup" fit this game and its audience on CrazyGames/Poki and later mobile? Be honest, and suggest better names if you think so (they must be original and not used by an existing game).
2. The player character: should the arrow become a small bat pup? Give 2–3 concrete designs that read at 12–20 px in flight and still work with neon line art. For each: silhouette, colours, idle/tap/glide/death animation, and how the ping ring comes from it.
3. What should stay exactly as it is (the black cave, reveal-and-fade walls, neon palette)? What would break the game's core idea if changed?
4. Cave and world: should a "pup" theme add anything (a home roost, other bats, a mother calling, background texture, collectibles)? Separate what helps play from pure decoration.
5. Key art: describe a CrazyGames thumbnail (it must read at small size), a 1200×630 share image, and a logo/wordmark. Include composition, colours and type style.
6. Sound: should the ping become a chirp? Describe it.
7. Risks: does a cute character push the game toward kids or make it feel less skillful? How do you keep the "hard but fair" tone?

RULES
- It must stay original: no existing characters, games or art styles copied.
- One person builds it with Canvas 2D and procedural graphics (Blender is possible for key art). Prefer ideas that are cheap to build and test.

OUTPUT
A short recommendation first (keep the name or not, and the one visual change that matters most). Then sections 1–7, with concrete specs rather than adjectives. Mark which ideas you'd test with players before committing.
```

## 2. UX, onboarding and game feel

```text
Review the user experience and game feel of PING, a one-button browser arcade game.
Play it on desktop and on a phone: https://ping.sellinmargus.workers.dev. Code: https://github.com/msellin/ping (src/render.ts, src/audio.ts, src/game.ts, src/leaderboard.ts; design intent in docs/design.md and docs/product.md).

CONTEXT
Each tap sends a sonar ping that lifts you and briefly lights the cave walls; the walls then fade. Silence raises a multiplier. The target audience is web-portal players (CrazyGames, Poki) who give a game about 10–30 seconds before leaving.

PLEASE PLAY IT FRESH AND REPORT
1. First 30 seconds: what you understood, what confused you, when you first felt "I get it". Is there anything a new player can't figure out without being told?
2. Death and retry: is it always clear why you died? Was it your fault? How fast can you try again, and does the retry screen pull you back in?
3. Game feel ("juice"): tap response, the ping ring, wall reveal, speed, death effect, screen shake, sound. What feels weak, what feels great, what's missing? Be specific (timings, sizes, sounds).
4. Readability: can you always see yourself, the walls and the rocks? Check small phone screens, bright rooms and colour-blind viewing.
5. UI: title screen, score and multiplier HUD, leaderboard, name entry, mode switch (endless/daily), the stats notice. What's cluttered, unclear or missing?
6. Mobile: touch response, accidental taps, safe areas, portrait vs landscape, performance on a mid-range phone.
7. Accessibility: one-handed play, reduced motion, sound off, text size.

OUTPUT
Top 5 changes ranked by impact on "a new player keeps playing". Then each finding with: what you saw, why it matters, a concrete fix (with numbers where possible), and the effort (S/M/L). Label each [played] or [code] so I know which came from playing.
```

## 3. Engagement, retention and portal readiness

```text
Review PING for engagement, retention and readiness for web portals (CrazyGames first, then Poki, later mobile).
Play: https://ping.sellinmargus.workers.dev. Code and docs: https://github.com/msellin/ping (docs/product.md has the playtest gates; docs/roadmap.md the plan; README.md the current features).

CONTEXT
A one-button skill game: each tap is a sonar ping that lifts you and lights the cave for a moment, and silence raises a score multiplier. It has endless mode, a daily cave, weekly/daily/all-time leaderboards and anonymous run stats. The CrazyGames benchmarks I've heard are about 10+ minutes average play time and 10–15% day-1 return; please correct these if they're wrong.

QUESTIONS
1. Session loop: what makes someone play run 2, run 10, run 30? Where does motivation drop? What short-term goals between deaths would help (next rank, personal best, a target score)?
2. Long-term loop: what brings someone back tomorrow (daily cave, streaks, unlocks, progression, cosmetics)? Which fit a skill game without turning it into a grind?
3. Mastery: is the "tap less" skill visible and rewarding? How do players learn it, and how do they show it off?
4. Social: leaderboards, sharing, ghosts or replays, friend challenges. Which is worth building first?
5. Monetisation on portals: where rewarded ads or interstitials could go without hurting retention (for example "continue once" or a cosmetic).
6. Portal readiness: what CrazyGames/Poki will require or reward (SDK events, loading time, ad breaks, mute, save data, thumbnails, mobile support, the stats notice). List gaps between the current build and their requirements as you understand them, with sources.
7. Metrics: what to measure in the first 1,000 players, and which numbers would say "keep going" or "stop".

RULES
Cite sources for portal facts and benchmarks, with dates, and mark anything unverified. Separate facts from opinion.

OUTPUT
The 3 features most likely to raise retention, ranked, each with the expected effect and the build effort. Then sections 1–7. End with a short pre-launch checklist.
```
