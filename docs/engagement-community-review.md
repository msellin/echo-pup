# Engagement and community reviews (2026-12-22)

Replies to `review-prompts.md` #3 and #4. Both came from ChatGPT; the Opus replies are still to come.
Every code claim below was checked against the source. "Verified" means it is true in the code.

## Prompt 3: engagement, retention, portal readiness (ChatGPT)

Bugs, both verified and FIXED in this commit:
- **SDK init race** (`src/portal.ts`): a tap before `SDK.init()` finished lost the CrazyGames gameplayStart, and its
  stop. Now the game's own state is kept and the missed start is sent once init finishes. Checked with
  `?useLocalSdk=true`: a tap on load gives one start, and the death gives one stop.
- **Pending-ad input gap**: input was blocked only after `adStarted`, so a run could start between the request and
  the ad. Input is now blocked from the request until finished or error, with a 15 s failsafe if the SDK never answers.

Verified findings that need an owner decision (not built):
- **Two taps to retry.** After a death, tap 1 goes to the ready screen and tap 2 starts the run (deliberate, per
  design.md §3). The death screen says "TAP TO RETRY". Proposal: one tap restarts and pings, or relabel the screen.
- **Name field on the start screen.** The reviewer would rather ask after the first or second death than before the
  first run. Owner asked for it on 2026-12-22. It is optional and does not block tapping.
- **Turn-sideways hint vs Poki.** Poki says portrait-playable games get more players into gameplay. Our hint only
  nudges; portrait stays playable.

Portal gaps:
- CrazyGames: privacy notice for the leaderboard (owner task already). Preview videos 15–20 s, landscape and
  portrait, silent: not made yet. Test the leaderboard from their Preview tool (cross-origin).
- Poki (later, bigger): their SDK is missing; they block external requests by default, so our Cloudflare
  leaderboard needs their approval or a Poki-side replacement. ESC to pause; animated thumbnail.

Retention ideas, ranked by the reviewer:
1. Personal-best chase with a "next target" on the death screen.
2. Daily-cave personal goals.
3. Personal ghost of your best run.
Avoid XP, coins and upgrades.

## Prompt 4: challenge and community, CrossFit group (ChatGPT)

The recommended order:
1. Private **box leaderboard**, joined by link or code with no accounts, shown as a gym **whiteboard**.
2. **PRs on the results screen.**
3. **Better share card and challenge link.**
4. Then a weekly "**Echo Pup Open**": one cave, 3 attempts counted by the server, closes Sunday.
5. Later: one named benchmark cave, 4-week seasons ranked by points per week, bat colours, holiday decoration
   (never in the cave's colours, never lighting the cave).
Not yet: Rx/Scaled, streak rewards, teams, box-vs-box, unlockables, coach dashboard.

The cheapest first step needs no code: **"Beat the Coach"**, run by hand on the daily cave and leaderboard.

It also gives:
- A first Facebook post (in the reply).
- A month plan: week 1 intro, week 2 whiteboard, week 3 first Open, week 4 hand over to members.
- Targets, its own guesses: 20–40 players, 10–20 returning weekly, 30–50% of week-1 players back in week 2.
