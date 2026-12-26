# PAUSED on 2026-12-26 (read this first; older notes below are history)

The owner paused development and is switching Claude accounts. Nothing is half-built: everything is committed, pushed and live at
https://echopup.pages.dev (Worker version 5836529d). Say "continue" and read this section; do not build anything without the owner's yes.

**Live since 25-26 December**
- The flock in Way home (others by name, challenge links): `dev/active/flock-plan.md`.
- Fine-tuning and gold / silver / bronze: `docs/tuning-2026-12-25.md`.
- Way home stars 10 / 40 / 65 % (first star was 13 % until the evening of 26 December), crown 90 % (caves 1 and 2: 380 and 400): `dev/active/stars-wayhome-plan.md`. Earned stars stay. The Daily is unchanged.
- "Pick a name", asked once after a win, before the next cave (`askNameOnce` in `src/groups.ts`).

- Rounded boxes (hat, win sign, share poster) also draw in browsers from before 2022-2023 (`src/roundrect.ts`).

**Play data read on 2026-12-26** (57 real players, 248 flights since 22 December; without the owner, tests and scripts)
- The game itself is fine: 7 of 14 got out of the Daily, 4 of 30 Daily crashes were into a wall never lit. Players per day 39, 16, 2, 2, 4; 5 of 57 seen on a later day.
- To watch: three iPhones at 30 frames a second or less on 26 December (one at 23): battery saver, or the Way home update of the 25th? `dev/tools/health.sh`.
- Known, old: the Estonian button "Võta esimene täht" is cut a little at 820x1180 (Estonian is hidden).

**Open, needs the owner's yes**
- **itch.io is behind, the file is ready:** `dist/ping-itch.zip` was built and checked on 26 December (evening) and is the same as the live game. The owner uploads it on the
  edit page (same file name replaces the old one; tick "This file will be played in the browser" again, Save). Until then itch.io has the version of 25 December.
- **Portals:** `docs/portals.md` (CrazyGames from 10 January, Addicting Games now, Y8 entry best made before 1 January, Kongregate). Files are built; nothing is submitted.
- The same star and crown spacing for the Daily (3,200 / 3,600 / 4,000, crown about 4,400), from a new cave day. Proposed, not decided.
- Endless asks for a name after every flight of 100 points or more; only on a new best was suggested.
- Fake live-check rows of 22-24 December are still in `runlog` (one or two flights, distance 0): leave them out when counting, delete only after asking.

**To look at later**
- On a real phone: the on-screen keyboard over "Pick a name", and the two changed sounds (waiting shimmer, lost multiplier).
- About 1 January: do more Way home players have a name (2 of 5 had none on 26 December), and do real scores fit the stars and crowns?
- After about 20 Way home players: the order of the caves. Winter theme switches itself off after 6 January. CrazyGames takes submissions again from 10 January.
- Ideas, none approved: `docs/idea-workshop.md`.

**On the new Claude account:** the code, `npx wrangler` sign-in and git are on this computer and do not depend on the Claude account. The old conversation is not needed.

# State on 2026-12-23 (read this first)

**2026-12-24: read `dev/active/stars-wayhome-plan.md` first.** Stars now come from the score (from the cave of 25 December); Way home is being built.
- **Released 2026-12-23:** start screen, week race, My stats, visit counter, checked Daily caves (first one on 2026-12-24), and the Daily win (500 m way out, stars, quiet flight), on from the cave of 2026-12-23.
- **Approved plan:** `docs/three-modes-plan.md`. The Daily win is on from 2026-12-23 (switched on during the day, owner's go; that day's cave was swapped for a checked one) (`ESCAPE.from`, `proto-11`; owner's go 2026-12-23, before Christmas
  instead of a Monday: race points are per day, so a midweek start is fair). To switch it off: `ESCAPE.from` = '2099-01-05', bump `BUILD_ID`, `UPDATE_GOLDEN=1 npm test`, deploy.
  Next: two weeks of numbers. `test:api` on a fresh database needs `schema.sql` and `migrations/0001_groups.sql`.
- **proto-9 (2026-12-23), physics fix:** soft walls judge the bounce against the wall's slope; before, the bat could sink through a steep floor
  before the first rock (27% of one-tap runs). A build id change: pages already open must be reloaded before their runs count.
- **Estonian is hidden for now** (owner 2026-12-23, sharing in an English group): `OFFER_ET` in src/i18n.ts; `true` brings back the ET button and
  the browser's language. `?lang=et` links and players who chose Estonian keep it.
- **Flood limits (server/quota.ts, 2026-12-23):** per connection and day 3,000 game starts, 1,000 page visits, 200 different players on the lists. Table `quota`
  (migration 0005; `npm run deploy` also creates it).
- **Cave pool:** 60 caves = 60 days; warn under 30 (`cavesLeft`, nothing calls it yet). Seeds: only in the live database and in
  `~/.claude-helper/backups/echo-pup-caves-2026-12-23.sql`. Never in the repo, never printed. More caves: `npm run pool`.
- **Numbers to compare with (2026-12-23, before the release):** 28 players on proto-8, 17 restarted, 8 kept playing, 0 played on a later day, 54 score rows.
- **Robots:** labelled at submit and by a job every 5 minutes (`server/bots.ts`).
- Run `flow-hand`, `flow-bot` and `test:api` one at a time: together they hit the server's request limits and fail falsely.

# Echo Pup: handover (updated 2026-12-22 evening, before the Claude account switch)


## Winter layer (2026-12-23)

Hat, snow, winter scene, lamp tree, friend's tree in the challenge link, winter poster: `docs/winter.md`. On since
23 December, switches itself off after 6 January. The Endless leaderboard no longer says "no run on this board yet". Next: the
group board with a one-tap invite before 10 January.

## 2026-12-23 (afternoon): way home, share poster, media package
- **Home button** on every end screen (next to the sound button; Escape too) and in the leaderboard when opened from there (`goHome` in `src/main.ts`). Before, a won Daily cave had no way to the other mode.
- **Share poster**: `src/sharecard.ts` draws it (made-up cave, never today's route); the panel is `sharePoster` in `src/groups.ts`: Send (picture + text + challenge link), Copy link, Save picture. Portals keep the old text share.
- **Media package** in `art/press/` (README there). Trailer on YouTube, unlisted: https://youtu.be/vplNEA0sUCI
- **itch.io**: PUBLIC since 2026-12-23, https://msellin.itch.io/echo-pup (dark theme, banner, game details, first devlog post; AI disclosure still unanswered: owner decides; post a devlog only for changes players notice). itch.io keeps its own copy: after each release `npm run build:itch` and upload `dist/ping-itch.zip` again. Could be automatic with butler (owner signs in once).

## START HERE
**New start, submit and result screens are live (2026-12-22), see `docs/death-flow.md`.** **LIVE since 2026-12-22:** proto-8 = soft walls,
next goal, places, records, home-screen app (README last section, docs/sim-soft-walls.md). The owner is posting it to their CrossFit community
(posters: `node scripts/post.cjs`); check `npm run results` a day later. Next: Levels.
The owner's scores were removed at their request on 2026-12-22 (backup: ~/.claude-helper/backups/); do not restore them.

Nothing is half-built: all work is committed, pushed and live at https://echopup.pages.dev. No session needs to continue.

**The owner shared the link with some people on 2026-12-22 in the evening.** So first look at how they got on: `npm run results`
(or query `runlog` in the D1 database `ping`). Compare with the 24 h before sharing: 7 touch players, 36 runs, 33 of them under
5 s; deaths 22 ceiling, 11 floor, 3 rock; first runs 1.8, 1.9, 2.3, 3.7, 41, 94 and 119 s. One player: 27 runs, never past 3 s.

**Checked 18:05, first minutes after sharing:** naming works on real phones ("Leiff" 1002 at 18:02, "Martin" 2284 earlier). A friend
said he played all day without appearing: no player in the stats has that much play. Unnamed good runs exist (hh4z 1738 at
12:20, elku 290 at 18:03), so people do skip the name. Owner asked to find out the friend's score, device and link.
Owner has two "Margus" rows again on today, week and all time (his phone is a separate player; tquqd6 posted 4103 on the daily).

**NEW MODES: both replies are in (2026-12-22).** Full texts in `docs/replies/`, comparison in `docs/new-modes-review.md`, tasks in
`docs/roadmap.md` (first section). Owner: "store it all in the roadmap, then we see what to develop further". Nothing approved yet.
Our recommendation is the first task: soft walls in the opening. It replaces the older "gentler start" (slower clock) idea.
**Power-up mode (owner's idea): both Prompt 6 replies are in (2026-12-22).** Compared in `docs/power-ups-review.md`, tasks in
`docs/roadmap.md` section 6. **Owner's direction: keep the game simple, no pickups now, engage people with levels and different caves.**
Order: soft walls, then five Levels that differ only by cave shape. Building either still needs the owner's OK.
**Real people so far, without the owner and test runs:** 8 phone players. 4 never lasted 4 seconds (one of them tried 27 times), 4 did
well (290, 1002, 1738, 2284).
**CrazyGames kit is final for this version** (privacy line in, six statements listed in `docs/crazygames.md`, two not true or not checked
yet). Rebuild the zip after any game change. Tiny known flaw: at 667x331 in English the death panel can end 11 px below the screen.
**There is no gym launch.** The owner just shares the link with people he trains with; it is already shared.

**Waiting for the owner's decision (asked, not answered; do not build without an OK):**
- Gentler start: slower clock until a new player survives ~10 s once, plus slow-down and a hint near the ceiling. Clock only,
  so caves, physics, scores and replays stay valid. Superseded by soft walls, see NEW MODES above.
- Poki or CrazyGames exclusivity.
- Levels, insects to eat, seasons: ideas only. Prompt 5 in `docs/review-prompts.md` is for ChatGPT; wait for the reply.

**Done 2026-12-22 (approved):** privacy text in `docs/crazygames.md` (contact: GitHub issues) and one line under the name
field on the death panel. Known older flaw: in Estonian at 844x390 and 907x510 the death panel buttons stick out 19 px on
the right.

**Dates:** CrazyGames takes new submissions again from 10 Jan (drafts are possible now);
nothing is submitted. The kit is ready: `docs/crazygames.md`. If the game changes, rebuild the zip.
**Not checked yet:** sound by ear, a real phone with today's build, the link preview in a real Messenger chat.
**Owner's to-do:** those three checks, CrazyGames profile and payout details, friends' feedback.
**Some day, last:** rename the folder `~/www/ping` to `echo-pup` (from a session opened elsewhere).
Test helpers: `dev/tools/README.md`. Older notes follow; where they disagree with this section, this section is right.

## CrazyGames package READY (2026-12-22)
`docs/crazygames.md` has everything. Waiting on the owner: Poki/exclusivity, sound
check on a phone, the upload. Re-record videos if the game's look changes.

## Earlier: next-session note (2026-12-22 evening)
Everything is live at https://echopup.pages.dev and pushed. Address, "?" help, arcade names, Estonian/English, smooth
lines, poster: all done (README has a section for each). The "OPEN" items below about "Demo" and the address are DONE.

**CrazyGames status (portal checked 2026-12-22):** the kit is ready (`docs/crazygames.md`). NEW SUBMISSIONS ARE PAUSED for new
developers from 21 Dec to 10 Jan; drafts are allowed. One game in review at a time; 3 rejections in a row = 14 days' wait.
Nothing has been submitted and no checkbox ticked. /submit first asks the owner to confirm six statements; "the first minute
makes it clear what to do" is not true yet: 33 of 36 phone runs in the last 24 h ended in under 5 s, mostly on the ceiling.
**Proposed, waiting for the owner's OK:** a gentler start (slower clock until a new player survives ~10 s once, slow-down and
hint near the ceiling too; clock only, no physics change), then a new zip and the draft.

**Original task (done): the CrazyGames package. The owner wants to submit as soon as possible (developer account exists).**
1. Look up what CrazyGames asks for now (docs.crazygames.com): preview video sizes/length/rules, text fields, limits.
2. Load and SDK check of `dist-crazygames` (`?useLocalSdk=true` on localhost): time to playable, one gameplayStart per
   run, stop on death and pause, no ad requests, no console errors, mute follows the portal.
3. Record silent preview videos of real play (landscape + portrait as required) from the final build. An honest
   autopilot that taps is in the git-ignored scratch only; idea: steer to the gap centre 45 units ahead, tap when below.
4. Store texts (English): title, short + long description, controls, tags, category. Write to `docs/crazygames.md`.
5. Rebuild the zip (`npm run build:crazygames`), check it opens, list for the owner what to upload where.
Covers are done: `art/cover-*.png`. English only, no groups/links/stats in that build. Privacy: it stores a nickname, a
random player id and scores on our server; a short notice may be needed (owner decides the wording).
Owner's part: profile + payout, submit form fields, Poki/exclusivity decision, sound check on a phone, the upload.

Physics: no change planned; read `npm run results` after the friends' round (ceiling deaths of beginners/older players).
Later ideas: Estonian words in the share poster for `?lang=et`, depth layers, bat detail.

## Read first: state at 2026-12-22 ~14:40 UTC
- Live: https://echopup.pages.dev (public address = tiny Worker `echopup` in `edge/echopup/`, forwarding
  to the game Worker `ping`). Old `ping.sellinmargus.workers.dev` 301-redirects pages; its /api still answers.
  Repo renamed to github.com/msellin/echo-pup. Folder `~/www/ping` NOT yet renamed (do it last, from a new session
  opened elsewhere: `mv ~/www/ping ~/www/echo-pup`).
- Built and live today: death screen (one-tap retry, reason, target line), start screen (Endless|Daily toggle, name
  field), group boards `/g/<code>` + challenge links `/c/<id>` + Share, UX review fixes (docs/ux-review-merged.md),
  visual polish (filled hatched rocks that follow the wall, soft light edge, bigger death/new best), first-run rescue
  (30% clock until the 2nd tap; docs/sim-opening-rescue.md). `safeStartX` stays 1600 (owner decision).
- DONE and LIVE (995a307, Worker f9dbbfc7): polish review 2 (`docs/polish-review-2.md`) merged and all 10 must-haves
  built: death panel, Chakra Petch font, title, transitions, SVG icons, HUD, round light, sound, leaderboard, ceiling hint.
  No session is running. Not checked: sound by ear, a real phone, reduced motion by eye.
- LIVE later on 2026-12-22 (1bb6935): smooth cave lines, new share poster + covers (art/poster.html), Estonian/English
  (own site only, `?lang=et`), arcade-style names (README "Names, arcade style").
- OPEN: owner's rows are currently named "Demo" (he tested the old Rename). He types "Margus" after a run (new id), then
  move the Demo rows to that id.
- OPEN: move the public address to `echopup.pages.dev` (no DNS record on 2026-12-22, so probably free) if he says yes; do it before the
  link is shared and before the CrazyGames zip is final (PING_API is baked in). Browser data restarts on a new address.
- NEXT, CrazyGames: load-time + SDK check, silent preview videos, store texts, final zip. Covers are done.
- Ideas for later: depth layers, more bat detail; "should"/"later" lists in docs/polish-review-2.md.
- Owner's duplicate "Margus" rows: fixed 2026-12-22. Weaker rows deleted, the 4 best rows moved to his current
  player id (tquqd6…), so there is one "Margus" and new runs update it.
- Owner's view: NOT production-ready yet, "feels raw". Next: owner picks polish items from that review -> build ->
  friends test round -> CrazyGames prep (videos, load recheck, store texts, covers, zip) -> owner submits Basic Launch.
- CrazyGames: owner created the developer account. Owner still to do: profile + payout/tax, exclusivity decision
  (vs Poki; email Poki first), decide whether stats stay off in the CG build (they are off), list the submit-form fields.
- Domain: optional, owner may buy (e.g. echopup.game) and attach it to the `echopup` Worker.
- One finished old session ("group boards") would not archive (leftover background task); archive it from the sidebar.

## Earlier handover (morning)

Read this first, then `ping-launch-context.md`, `ping-launch-tasks.md`, `ping-launch-plan.md` and the README.
A new session needs nothing from the old conversation: everything that matters is in these files and in git.

## Where things are
- Code: `~/www/ping`, GitHub https://github.com/msellin/echo-pup (push directly to `main`).
- Live: https://echopup.pages.dev (Cloudflare Worker + D1 database `ping`, Workers Paid plan).
  Deploy: `npm run deploy` (needs `npx wrangler login` on the owner's Cloudflare account).
  Secret `TICKET_SECRET` is set on Cloudflare only (never print or commit it); local dev uses `.dev.vars`
  (`cp .dev.vars.example .dev.vars`). Don't touch the other D1 database `wod2-sync` (a different project).
- claude.ai artifact copy (offline build, `PING_API=off`): https://claude.ai/artifact/PKJu4jPc6RBPS4TP6sfpDZ
  (owned by the old account; republish from the new one if still wanted).
- Playtest stats: `npm run results` (live D1) or `npm run results -- --local`.
- Live test rows: only ever delete rows you made yourself (player LIKE `livecheck%` or name `LiveCheck`).
  (Older rule "keep the owner's scores" no longer applies.)

## State at handover: proto-7
- proto-3: core game. proto-4/5/6: global leaderboard, signed tickets, server replay of every score, four red-team
  reviews applied. proto-7: fairness redesign (escape search, real-slope turn rule, independent fairness check).
- Tests: `npm test` (unit + 60 replays + golden runs), `npm run typecheck`, `npm run server` then `npm run test:api`,
  `npm run fairness`, `npm run sim`. All passed at handover (fairness numbers in README, proto-7 section).
- Any change to physics or cave generation: bump `BUILD_ID` in `src/config.ts`, run `UPDATE_GOLDEN=1 npm test`.
- Real players so far (live DB, 2026-12-22): the owner plus 3 anonymous touch players (36–57 s of play each).

## Roadmap (in order)
1. **DONE: name is Echo Pup** (owner 2026-12-22; README "Echo Pup rebrand"). Still to do by a person: a USPTO/EUIPO
   trademark search and a domain, before any store release. History of the name search: Candidates checked so far:
   - Taken: Pingfall, Hushwing (a bat-echolocation cave game on trysomegames: very close, avoid), Echofall,
     Sonarfall, Echo Cave, Echolume, Pingloom, Pingrift, Blinky Bat, Little Echo, Tiny Echo.
   - Clean by exact search (Bing, itch.io, CrazyGames, Poki): **Echo Pup** (owner leaning), **Darkchirp**, Chirpfall.
   - Risks raised by the reviews for Echo Pup: "pup" reads as a dog to many people; a Google Play game "Echo"
     (Echo Escape) has a "Bat Pup" character; "Echo Pup" is also a creature name in Slime RNG. Not a store/trademark
     clash, but check App Store, Google Play, Steam, trademarks and domain before committing.
   - Cheap test from both reviews: show 5+ strangers the name only, ask "what kind of game is this?"
2. **DONE (2026-12-22): bat character** (README "Bat character + chirp"; shape got two ears + a taller wing after a
   size test, because the one-ear version read as a bird). Original spec, for reference: replace the yellow arrow with a small
   side-on bat. Use review 1's "Dart Pup" spec: body `#FFF04D`, one amber wing `#FF9F1C` (amber only on the bat;
   do NOT use cyan for the wing — cyan means wall), ~31 units long, wing flap on tap (down 0–70 ms, up 70–180 ms),
   wing flat on glide, 50 ms freeze then shards on death. Collision stays the circle of radius 5; ring still
   emitted from the body centre; charge-ring base radius 16 -> 20. Draw it at real size (12–26 px) before judging.
   Body points (facing right): (13,1) (7,-4) (2,-13) (0,-4) (-8,1) (0,5) (7,5); wing (5,-2) (-8,-9) (-18,-5)
   curve to (-13,2) curve to (-5,4). Pure rendering change: no BUILD_ID bump needed.
3. **DONE: chirp sound.** Spec was: add a short chirp before the existing ping (sine 2800->1100 Hz over 60 ms, peak 0.16), lower the
   current ping body to peak 0.22, drop the 2400 Hz overtone, ±3% pitch per tap. No cute squeak, no death squeal.
4. **Title roost:** bat hangs upside down on the title screen; first tap drops it into flight (<200 ms).
5. **DONE except portal covers: rename, meta/OG tags, share image, favicon/icons, title roost.** Still open:
   CrazyGames cover (1920x1080, 800x1200, 800x800, with title) and Poki tile (no text). Original list: rename title, meta + Open Graph/Twitter tags, 1200x630 share image (bat + ring left, title
   right), favicon/icon (bat inside a broken ring), CrazyGames cover with title, Poki tile without text.
6. **Friends playtest** (8–10 people, no instructions) on the live URL; read `npm run results`; A/B arrow vs bat if
   possible (compare restarts and early deaths, not just preference).
7. **BUILT (2026-12-22): CrazyGames build** `npm run build:crazygames`, covers in `art/` (README section). Owner: create
   the CrazyGames developer account, upload the zip + 3 covers as a Basic Launch, decide on a privacy notice. Was: (`PING_TELEMETRY=off`), requirements check, upload. Poki later. Mobile after web traction.
8. Deferred until playtest data: daily attempts limit, streaks, glide rewards, best-run marker, cave dust.
   Avoid: collectibles, other bats in play, story, permanent light (both reviews: they break the core mechanic).

## Real players so far (live stats, proto-7)
- "Martin": 1 run, 119 s, 2,284 points. #bh2dmq (a friend on a phone, in Messenger's in-app browser, screen video
  2026-12-22): 2 short runs, best 32. Died falling to the floor after holding x2 silence ~1.8 s; the cave and the
  death were visible on screen (a fair, self-inflicted death). Their earlier best was 257.
- Tagline idea for the title screen / share image / meta description (owner to pick): "Ping to see. The dark comes
  back." (sells the fading cave); alternatives "Stay silent. Fly blind.", "The less you tap, the more you score."

## Review prompts
`docs/review-prompts.md`: Echo Pup visuals, UX/game feel, engagement/portal readiness. Earlier red-team prompts and
the reviews' outcomes are summarised in README (proto-4..proto-7 sections) and `ping-launch-plan.md`.

## Owner's working rules (from ~/.claude/CLAUDE.md and this project)
- Commit docs with code; commit and push to `main` when a task is done; never `--no-verify`.
- Design changes come from expert/AI reviews and playtests, not from untested ideas (owner's correction).
- Use cheaper models for search/mechanical work; keep agent briefs small.
