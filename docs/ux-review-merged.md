# UX review of the merged build (2026-12-22)

The live site (https://echopup.sellinmargus.workers.dev, commit 9c99357) was played as a first-time player and checked as a
picky UI reviewer. It ran in the built-in browser, with `POST /api/score|run|group*|challenge` and `sendBeacon` blocked
in the page. No name was typed on the live site and no live group was made. Group boards, join links and challenge
links were tested on a local copy (`wrangler dev --local`, same commit, fresh local D1, a throwaway `.dev.vars`).

Death states were forced through the `window.__ping` debug handle (floor, ceiling, rock, new best, daily). DOM overlaps
were measured with a script at each size, and canvas text was checked by eye in screenshots. Findings already listed
in `engagement-community-review.md` are not repeated unless they still show, or show worse.

Screenshots are in `docs/ux-review-merged/`. The names below refer to them.

## Status after the fix pass (2026-12-22, same branch, on top of main 1f4d39d)

Fixed, and screenshot-checked on a local build (`after-*.jpg`):
- **#1** "Play today's cave" now clicks the Daily button. Checked: Endless → Daily.
- **#2** Landscape placement tries: centred, then slid sideways, then above/below the rock, then all of that again
  with a compact panel. The fatal rock is clear at 667×331, 800×450 and 844×390 (`after-death-rock-667x331.jpg`).
- **#3** Short landscape: the pill moves to the top row. Portrait: the title moves down below the pill. The
  closed-day message names the challenger: "Kristi's Mon 21 Dec cave has closed. Try today's."
  (`after-challenge-open-667x331.jpg`, `after-challenge-closed-320x568.jpg`)
- **#4** Share box: neon panel, a Copy button (with a select-and-copy fallback), and a textarea sized to its text.
- **#5** A line under the leaderboard tabs says the mode ("Endless mode · best run ever").
- **#6** "Not now" keeps the invite for 7 days, and 🏆 shows "👥 Join Night Owls". The tab title resets after a
  `/g/` or `/c/` link (`after-leaderboard-join-390x844.jpg`).
- **#7** At ≥ 900×640, everything on the death panel is ×1.3, and the plate has a 1 px cyan edge at every size.
- **#8** On a new best, "NEW BEST +N" comes first and the reason is grey (`after-newbest-1024x768.jpg`).
- **#9** DAILY CAVE label is grey. All group and share panels use the leaderboard's neon skin: no red heads, no
  white. "Make a group board" is an outlined cyan button under the list.
- **#10** Paused: 40% dim, mute shown (the multiplier is hidden so they don't stack), "PAUSED · TAP TO RESUME", and a
  tap runs a 3-2-1. Display only: the game stays paused until the count ends, and the unpause tick is logged as
  before. Checked: `tick` is unchanged during the count (`after-pause-countdown-844x390.jpg`).
- Small findings:
  - The death panel shows the challenge ("17 short of Mia's 32", `after-challenge-death-375x812.jpg`).
  - Rank line: "Add a name in 🏆 today to get ranked" (fits on one line at 320).
  - A group name is saved only after the create or join succeeds.
  - Board actions come first, and "Leave group" is a text link (`after-group-board-390x844.jpg`).
  - The start-screen name field is hidden behind group panels.
  - Small text is now 13 px and the leaderboard tag is 12 px `#8a96a0`.
  - Without a name, the leaderboard shows your own local best as an unranked row.

Checks: `npm run typecheck` and `npm test` pass (60 golden replays). No server code changed.

Left as is:
- Title-screen pings still light no walls, and the demo ring can overlap the tagline at 667×331. This belongs with
  polish item 7.
- All visual polish upgrades below (owner decision).
- `dist-crazygames/` is not rebuilt.

## Top 10, ranked

| # | Screen · size | What's wrong | Fix | Effort |
|---|---|---|---|---|
| 1 | Group board · all | **"Play today's cave" does not switch to Daily.** `playToday()` clicks `#mode`, which since start-ui is the toggle *container* (`div`), not a button. Nothing happens, so the member plays Endless and the run never reaches the group board. Reproduced locally: mode stayed `endless`. | `groups.ts:222`: click `#mode button[data-mode="daily"]` (or export a `setMode` helper from main). Add a test. | S |
| 2 | Death (rock) · 667×331, 844×390, 800×450 | The panel covers the fatal rock in short landscape. At 667×331 the rock's peak sits **wholly under** the plate ("TAP TO RETRY" row), worse than the known 13 px at 844×390 (`death-rock-667x331.jpg`, `death-rock-844x390.jpg`). Portrait is fine (`death-rock-320x568.jpg`). | Run the landscape fix the coordinator is making, but check it at 667×331 too. If no side has room, shrink the panel (head 48, line 17) and place it on the side away from the hit. | S–M |
| 3 | Title with challenge · 667×331, 320×568 | The challenge pill "Beat Kai's 43" lies over the ECHO PUP logo in short landscape (`challenge-open-667x331.jpg`). The closed-day toast (2 lines, 50 px) covers the logo at 320 (`challenge-closed-320x568.jpg`). That toast also drops the challenger's name, so a friend's link just says "The Mon 21 Dec cave has closed". | On the title screen, put the pill between the tagline and "TAP TO PING", or move it under the mute row and push the logo down by the pill's height. Wording: "Kristi's 21 Dec cave has closed. Try today's." | S |
| 4 | Share fallback · all | The text box opens as a **white whiteboard panel** (navy heading, grey frame) over the neon game. It has **no Copy button** ("Copy this text:" means select it by hand), and the textarea cuts the challenge URL mid-token (`share-fallback-375x812.jpg`). Desktop browsers reach this path whenever clipboard access fails. | Neon panel style (as `#lb .panel`), a primary "Copy" button that selects and copies, and a textarea that fits its text (`rows` = line count, `word-break: break-all` only on the URL line). | S |
| 5 | Leaderboard · all | The tabs mix modes with no label: "Today's cave" is Daily, "This week" and "All time" are **Endless only**. So the all-time #1 (3,879) is lower than today's #1 (4,804), which looks like a bug to players. | Label the tabs "Today's cave · Endless week · Endless all time", or add a line under the tabs: "Week and all time: Endless mode". | S |
| 6 | Group join (`/g/` link) · all | **"Not now" is a dead end.** The URL is replaced by `/`, and the 🏆 panel then offers "Make a group board". The invite is gone unless the person finds the link again. The tab title also stays "Night Owls…: today's Echo Pup board". | Keep a declined invite in localStorage for 7 days and show "👥 Join Night Owls" in `#glb`. Reset `document.title` on close. | S–M |
| 7 | Death panel · 1024×768, 1440×900 | Fixed 14 px rows and a 260–340 px plate make a small cluster in a big black screen. The plate (60% black on black) can't be seen, so the text floats (`death-newbest-1024x768.jpg`). | Scale with `min(W,H)`: at ≥ 700 px tall, rows 18 px, score 72 px, plate 420 px. Add a 1 px `rgba(0,245,255,.35)` border and 12 px radius, to match the leaderboard. | S |
| 8 | Death, new best · all | The red reason ("TOO LOW") sits above the green "NEW BEST +338", so the best moment reads as a failure first. The only extra effect for a new best is a 0.2 s scale pop. | When `isBest`: put "NEW BEST +N" first, and show the reason in `hud2` grey. Spec for more celebration in Polish #3. | S |
| 9 | HUD and panels · all | Colour rules are broken in 3 places: "DAILY CAVE 12-22" is magenta `#FF3DCB` (the rock colour), the group board's section heads are red (the crash colour), and the group/share panels use a separate white and navy palette. The bright white "👥 Make a group board" pill is the loudest thing in the leaderboard, above the tabs. | Daily label in `hud2` grey or cyan. Group section heads in `#17222b` or cyan. `#glb` as an outlined cyan button under the list. | S |
| 10 | Pause · all | "PAUSED · TAP" gives no dimming, mute is hidden (it only shows outside `phase==='run'`), and one tap resumes at once mid-air, so a player coming back to the tab can die straight away. No way back to the menu. | 40% black dim and mute shown while paused. On tap, run a 3-2-1 count (0.4 s each, physics stopped as now) before the run resumes. | M |

## Other findings (smaller)

- **Death panel ignores the challenge.** After a challenge link, the death screen says nothing about Kai. "11 short of Kai's 43" should take the "short of your best" row while a target is set.
- **Rank line** "Add your name in 🏆 within 24 h to rank" is cryptic, and at 320 px "rank" wraps alone (`death-rock-320x568.jpg`). Try: "Name yourself in 🏆 to get ranked".
- **A failed group create still saves your name.** The server was down, "Something went wrong", yet `ping.name.v1` was set. Save the name only on success.
- **Group board in short landscape** (667×331): 505 px of content in a 295 px panel. "Play today's cave" and "Invite" are below the fold. "Leave" has the same weight as "Invite" and wraps onto its own line (`group-board-390x844.jpg`). Put the actions first, and make Leave a text link.
- **Two name fields.** "Your name on the board" in the group form and the start-screen name are separate inputs that write the same name. Prefill the group field.
- **Title screen**: the demo pings light no walls, so a new player sees a ring in a void (`title-667x331-tag2.jpg`). At 667×331 the ring overlaps the tagline "The less you tap, the more you score."
- **Small text**: the name hint is 12 px, the leaderboard player tag is 11 px `#5d6870` on near-black (about 3:1 contrast), and the group board's points note is 12 px.
- **Leaderboard** shows no row for the player's own unranked run. A dimmed "you · 912 (add a name)" row would invite the name better than the hint does.
- Checked and fine: no DOM overlaps at any of the 8 sizes on the title, death, leaderboard or group screens (the old Share-on-mute overlap is gone). The countdown "New cave in 11h 4m" shows on the daily title and death screens. The leaderboard fits at 667×331. The challenge page titles ("Kai flew 43. Beat that.") work.

Not covered: a real phone share sheet, reduced-motion mode, the mute toggle's sound, and the CrazyGames build. 1440×900 was checked on the title screen only; the death layout there matches 1024×768.

## Visual polish verdict

**Not yet visually finished for a portal launch.** In-run, the game hangs together well: neon cyan walls, a clear
amber bat, readable HUD. Four things still read as prototype: rocks are bare outlines while walls get a fill; the lit
area ends in a hard-edged rectangle, seen in every run screenshot (`run-hud-375x812.jpg`, `pause-hud-844x390.jpg`);
death and new best are small moments; and the social panels use a second, white "whiteboard" visual language.
Upgrades 1–4 below are about a day's work in total, change no physics, and would make it portal-ready.

Ranked by impact (all keep the colour rules: cyan walls, magenta rocks, red crash, green multiplier, amber bat, dark until a ping):

1. **Soft light edge** (seen every frame). The rock fill `#00303A` and the wall stroke fade to 0 alpha over the last
   100 world units at both ends of the revealed span (linear), and over 40 px at the top and bottom screen edges.
   Memory-blue walls fade the same way. Reveal timing is unchanged.
2. **Filled rocks.** Spike polygons get a fill of `#3A0A2E` at 0.85 alpha when lit, fading on the same memory curve
   as the stroke. The stroke stays `#FF3DCB` at 2.5 px. Add 45° hatching, 1 px `rgba(255,61,203,.25)` every 6 px,
   so colour-blind players can tell rocks from walls. On death the fatal rock's fill becomes `#4A0A18` under the red
   stroke.
3. **Bigger death and new best** (all after the hit, so physics is untouched).
   - Death: 80 ms hit-stop, 14 → 28 shards, a second ring (`#FFFFFF` at 40%, 120 ms behind the red one), and a
     full-screen vignette `rgba(255,45,85,.22)` fading out over 300 ms. The bat tumbles 540° over 600 ms; shake goes
     7 → 9 px.
   - New best: the green score pops 1 → 1.35 → 1 over 350 ms, with 20 green sparks `#39FF14` around the number.
   - Reduced motion: vignette and colour only.
4. **One panel skin.** Share, group create, join and board all use the leaderboard panel: dark gradient, 1 px cyan
   border, 16 px radius, cyan heading. The "whiteboard" look can stay only in the board's score list: a `#f4f6f3`
   card inside the neon panel, with dark text.
5. **Rock reveal flash.** Walls already get the V1 contact flash (`#E8FFFF`, 90 ms). Give rocks their own: `#FFC8F0`
   at 5 px for 90 ms, plus a 2-frame fill pulse to 100% alpha. A lit hazard then pops more than a lit wall.
6. **Ambience.** 30 dust motes (1–2 px, `#CFFFFF` at 6–12% alpha, drifting left at 0.3× parallax), visible only
   inside the light radius, so the cave stays dark until a ping. Pair with the cave drone from the earlier review.
7. **Title-screen cave.** Draw a short cave slice behind the title, lit by the demo pings, so the first screen
   shows what a ping does.

## Method notes

- Live: fetch and sendBeacon overridden in the page before any run. Only `/api/run` posts were made, and all were
  blocked. Opening the page itself requests a ranked-cave ticket.
- Local: a group "Night Owls Test Box" with players Revi and Kai. A closed-day challenge id was signed with the local
  secret.
- Forced deaths move the bat by script, so the scores and the bat positions in the screenshots are not natural play.

## Polish built (2026-12-22, coordinator)

- **1 Soft light edge:** the rock fill fades over the last 100 world units at each end of the lit span (one gradient per
  side). Wall and rock outlines stay sharp, so nothing is harder to see; only the fill softens.
- **2 Filled rocks:** (fill follows the wall under the rock, fixed after owner screenshot) lit rocks get `#3A0A2E` at 0.85 × brightness with 45° hatching (1 px `#FF3DCB` at 25%, every
  6 px). The fatal rock turns `#4A0A18` with red hatching.
- **3 Death and new best:** 80 ms hit-stop, 28 shards, a red ring with a white one 120 ms behind it, the bat tumbling
  540° as it falls away over 600 ms, shake 9 px, a red vignette fading over 300 ms. New best pops 1 → 1.35 → 1 over
  350 ms with 20 green sparks. Reduced motion: the red dot and a softer vignette only.
- **4 One panel skin:** done in the review fixes (6d45466).
- **7 Title-screen cave:** not needed. The demo pings do light the walls; the review screenshot caught the gap between
  two pings.
- Left: 5 rock reveal flash, 6 cave ambience (sound).
