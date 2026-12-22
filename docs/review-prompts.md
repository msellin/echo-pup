# Review prompts for external AI reviewers

Paste one prompt per reviewer, together with the repo link (https://github.com/msellin/echo-pup) and the live game
(https://echopup.pages.dev). Each prompt is one kind of review, so the answers stay focused.

## 1. Echo Pup: name and visual direction

```text
I'm making an original one-button browser arcade game, currently called PING, and I'm considering renaming it "Echo Pup".
Play it: https://echopup.pages.dev. Code: https://github.com/msellin/echo-pup (src/render.ts draws everything; docs/design.md and docs/visual-review.md describe the look).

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
Review the user experience and game feel of Echo Pup (formerly PING), a one-button browser arcade game.
Play it on desktop and on a phone: https://echopup.pages.dev. Code: https://github.com/msellin/echo-pup (src/render.ts, src/audio.ts, src/game.ts, src/leaderboard.ts; design intent in docs/design.md and docs/product.md).

CONTEXT
You fly a small bat through a dark cave. Each tap sends a sonar ping (a short chirp) that lifts you and briefly lights the cave walls; the walls then fade back to dark. Silence raises a multiplier. The title screen shows one of three taglines (a playtest), an optional name field, and on upright phones a hint to turn sideways; the bat hangs upside down until the first tap. The target audience is web-portal players (CrazyGames, Poki) who give a game about 10–30 seconds before leaving.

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
Review Echo Pup (formerly PING) for engagement, retention and readiness for web portals (CrazyGames first, then Poki, later mobile).
Play: https://echopup.pages.dev. Code and docs: https://github.com/msellin/echo-pup (docs/product.md has the playtest gates; docs/roadmap.md the plan; README.md the current features).

CONTEXT
A one-button skill game: you fly a small bat through a dark cave; each tap is a sonar ping that lifts you and lights the cave for a moment, then it fades back to dark, and silence raises a score multiplier. It has endless mode, a daily cave, weekly/daily/all-time leaderboards (server-verified scores), an optional name on the start screen, anonymous run stats, and a CrazyGames build with their SDK (gameplay start/stop, mute, midgame ads from the 3rd death). The CrazyGames benchmarks I've heard are about 10+ minutes average play time and 10–15% day-1 return; please correct these if they're wrong.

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

---

## 4. Challenge and community (CrossFit Facebook group)

```
You are a game designer and community manager who has run challenges for fitness communities (CrossFit boxes,
running clubs) and knows what makes small browser games spread in Facebook groups (Wordle-style shares, weekly
leaderboards, rivalries). Research and propose; be concrete and critical.

THE GAME
Echo Pup: https://echopup.pages.dev (play it first, on a phone and on a computer).
Code and docs: https://github.com/msellin/echo-pup (README, docs/, src/).
- One button. You fly a small bat through a pitch-black cave. Each tap is a sonar ping: it lifts the bat AND lights
  the cave for a moment, then the walls fade back to dark. Not tapping builds a score multiplier (x2..x5), so the
  skill is seeing enough while tapping as little as possible.
- Runs last 15–60 s for most people; the best players go several minutes. Instant restart.
- Already built: an endless mode and a Daily Cave (same cave for everyone each day, closes at midnight UTC);
  weekly and all-time leaderboards; scores are verified on the server by replaying the run (cheating is hard);
  optional nickname, no accounts; a share button for the daily result.
- Solo hobby developer; backend is a Cloudflare Worker + small SQL database. Anything you propose must be buildable
  by one person in days, not months, and must not need user accounts or logins.

THE AUDIENCE
A CrossFit box's Facebook group: adults 20–55, competitive, used to daily WODs, Rx vs Scaled, whiteboards,
PRs, benchmark workouts, team events and "the Open". Mostly on phones, often scrolling between classes.
The owner of the game is a member and will post it there.

WHAT I WANT FROM YOU
1. Challenge: how to make it harder and more "earned" without making it unfair. Ideas to evaluate (add your own):
   Rx vs Scaled versions of the daily cave; benchmark caves with names (like "Fran"); a weekly "Open"-style event
   (one cave, limited attempts, ends Sunday); streaks; personal records shown like PRs; a hard mode with less light.
   For each: what it changes, why a CrossFitter would care, the risk (frustration, cheating, scoring confusion).
2. Community: what makes a group of 50–300 people actually play together over weeks. Ideas to evaluate:
   a private group leaderboard via a code or link ("box board"); box-vs-box or team totals; a "whiteboard" view
   that looks like the gym's; weekly winner posts; challenge-a-friend links; coach/admin features.
   Which ONE or TWO would you build first, and why?
3. Sharing on Facebook: what a result post should look like to make others tap the link (text, emoji grid,
   image card, score + rank + "beat me" link). Give 2–3 exact example posts. What the link preview should show.
4. Launch plan for the group: the first post (write it), how often to post after, how to keep it alive for a month
   without spamming the group, what to do when only 5 people play.
5. What to measure to know it worked (with numbers that would count as success for a group this size).
6. What NOT to do: things that would feel spammy, unfair, childish, or would make the game worse.

7. Seasons, holiday themes and choosing your bat: do these make people play longer, and how would you do them here?
   Ideas to evaluate (add your own; use real examples such as Angry Birds' seasonal episodes, Fortnite/Clash
   seasons, Pokémon GO events, Wordle-style daily rituals, and say what is known to have worked):
   - Seasons: a 4–8 week season with its own leaderboard and a reset, a season "Open" event at the end.
   - Holiday caves: Christmas, Halloween, New Year, summer: a themed look and maybe a themed daily cave.
   - Choosing a bat: colours, ears, small hats or patterns; unlocked by playing (streaks, PRs, season rank) or
     simply picked. Would CrossFitters care? Would box colours/team bats help the group feel?
   Hard rules any proposal must keep (these are what make the game fair and readable):
   - Looks only: a skin or theme never changes the hit size, physics or score.
   - Cyan means wall, magenta means rock, red means crash, green means multiplier: skins and themes must not use
     those colours, and must not hide or blur them.
   - The cave stays dark until you ping and fades back: no theme may light the cave permanently.
   - No paid items or ads tied to skins for now; no accounts (unlocks would live on the device).
   For each idea: expected effect on returning players, build cost for a solo developer (small/medium/large),
   risks, and whether to do it now, after the first month, or never.

FORMAT
- Start with a 5-line recommendation: the first 3 things to build, in order, and the first post.
- Then sections 1–7. Be specific (numbers, wording, screens). Mark guesses as guesses.
- If you checked the live game or code, say what you saw; don't invent features that aren't there.
```

## Prompt 5: levels, collectibles, seasons and staying power (owner's ideas, 2026-12-22)
Status: both replies received 2026-12-22 (`docs/replies/`, `docs/new-modes-review.md`). Use web search.

You are a senior game designer specialising in retention for small one-button web and mobile games. Be critical and
specific; I want an honest assessment, not encouragement. Play Echo Pup first: https://echopup.pages.dev (Endless and Daily).

The game: a small bat in a dark cave. A tap flaps and is also a sonar ping that lights the walls for a moment; then you fly
from memory. Points = distance x multiplier (up to x5), which grows in silence and drops when you tap. So every tap helps
you see and survive but costs points. Touching a wall or rock ends the run; retry is instant.
Today: Endless (random cave every run), Daily (one cave a day for everyone), leaderboards, group boards with weekly points,
challenge links. No levels, collectibles, unlocks, seasons or accounts.
Constraints: solo hobby developer with AI tools; one button; no accounts or pay-to-win; seeded caves with an automatic
fairness check; the server replays every run; a separate mode is fine but existing caves and physics must not change; about
150 KB, all drawn in code; original only. Players: friends, family (one about 70), a CrossFit gym group, then web portals.
Real data so far is small: 33 of 36 phone runs in one day ended in under 5 seconds, mostly on the ceiling.
My worry: people get bored because it always feels like the same cave.
My ideas: (1) a Levels mode, fixed caves with an end and 0-3 stars; (2) the bat eats insects in the air for extra points;
(3) themes and seasons, for example a Christmas cave.

1. Assess each idea: does it fit "tapping costs points"? Strongest version, biggest risk, does it fix boredom or delay it?
   Challenge my worry: is it the same cave, or difficulty, early deaths, no progress, no reason to return tomorrow?
2. Research what keeps people playing small arcade games and what makes them stop (one more run, tomorrow, weeks). Links for
   each claim, labelled evidence, expert opinion or guess. Warn about manipulative or annoying techniques.
3. Propose 5-8 developments or modes, at least two new: how it plays, which boredom it solves and for whom, how it uses ping,
   dark and silence, effort (small = a day, medium = days, large = weeks), main risk, cheapest test.
4. Design Levels: how many, how long, difficulty curve; compare at least three star systems and choose one; insects (where,
   visible in the dark or only when pinged, effect on the multiplier); five example levels; handmade or generated and picked.
5. Rank by impact against effort: first, later, skip, what waits for real data, 3-5 numbers to measure, and the one thing to
   do in the next two weeks. Plain language, for a developer who is not a game designer.


## Prompt 6: a mode with power-ups and curses (owner's idea, 2026-12-22)
Status: not sent yet. Paste the text below into ChatGPT and Claude separately, in new chats. Use web search.

You are a senior game designer who has shipped small arcade games with power-ups. Be critical and specific; I want an honest
assessment, not encouragement. "Don't build this" is a valid answer. Play Echo Pup first if you can: https://echopup.pages.dev
(if you can't, say so).

The game: a small bat in a dark cave. A tap flaps and is also a sonar ping that lights the walls for a moment; then you fly
from memory. Points = distance x multiplier (up to x5), which grows in silence and drops when you tap. So every tap helps
you see and survive but costs points. Touching a wall or rock ends the run; retry is instant.
Today: Endless (random cave every run), Daily (one cave a day for everyone), leaderboards, group boards, challenge links.
Numbers your ideas must respect: level flight needs about 1 tap per second in any style; without a tap the bat hits the floor
after about 2 to 2.5 seconds; a ping reaches 400 units and its light fades in about 1.5 seconds; the bat flies at 190 units per
second at the start and up to 270 later; average multiplier in real runs is about x1.3 to x1.7.
Constraints: solo hobby developer with AI tools; one button, so no "use item" button; no accounts, purchases or pay-to-win;
seeded caves; every deadly rock must be visible to a ping at least 0.7 seconds before contact, checked automatically; the server
replays every run, so effects must be deterministic; about 150 KB, all drawn in code; original only. It would be a separate mode
with its own leaderboard: Endless and Daily must not change.
Real data so far is small: half of the first 14 players never got past the first few seconds. We plan to fix that first.
My idea: a mode where you collect extras in the air. Good ones, for example seeing much more of the cave for a while. Also bad
ones, for example seeing less, or flying faster or slower. I don't know what such a mode should be called.
My worry: seeing more might remove the choice between tapping to see and staying silent to score.

1. Judge the idea. Does it strengthen or weaken "a tap costs points"? Would it reduce boredom or only delay it? For which players:
   beginners, casual players or experts? Compare it with a small Levels mode (5 short caves with stars): which should come first?
2. Research how small arcade and one-button games use power-ups, negative pickups and risk-for-reward effects. What works, what
   annoys players? Links for each claim, labelled evidence, expert opinion or guess.
3. Propose 8-10 effects, good, bad and mixed, at least three that only make sense in a game about sonar, darkness and silence.
   For each: exact effect with numbers, how long it lasts, how it changes the player's decisions, fairness risk, effort
   (small = a day, medium = days, large = weeks). Then choose the best three for a first test and say which to reject.
4. Bad pickups: should they exist at all? Should players avoid them, choose them for a reward, or get them by surprise?
5. Design the rules: how pickups are seen in the dark, where they are placed, how good and bad are told apart (also by
   colour-blind players and on a small phone), how often they appear, whether effects stack, how the player knows an effect is
   about to end, and how scoring stays fair when two players get different pickups.
6. Describe one 60-second run second by second, so I can imagine playing it.
7. Suggest five names for the mode, with the one you would choose, and the usual genre words for modes and pickups like these.
8. Finish with: build, test small or skip; the cheapest test with 5-10 friends; 3 numbers to measure, with the result that would
   make you stop. Plain language, for a developer who is not a game designer.
