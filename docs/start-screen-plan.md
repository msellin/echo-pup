# Start screen: find the Daily cave, keep the game on your phone (2026-12-22, a proposal: nothing here is built)
Reviewed: 7.6 on average (6.7-8.4; all five would build it with their fixes). The fixes are in; not re-scored.
Same game and players as docs/leaderboard-plan.md, to be released with it.

## Problem, in numbers (first days, robots left out)
44 players, 34 on touch screens. Only 2 started with the Daily cave and 9 ever tried it: 29 Daily runs against 141 Endless. Today Endless is preselected,
two cards only *choose* a cave, and a tap anywhere on the background, or the play button, starts the chosen one. So most people never make a choice.
The Daily cave is what the week race and coming back depend on.

## Change 1: two buttons that start the game
- Both seeds are fetched when the page opens; if one is missing, its button shows "Loading" and starts when it arrives (a Daily run without its ticket can't be submitted).
- Portrait: full width, one above the other, about 64 px each, with a play sign and "Play Daily cave" / "Play Endless". Sideways: side by side. Same test sizes as the leaderboard.
- The two cards become two big buttons; one tap starts that cave. The separate play button goes, so it is still one tap to play.
- **Daily cave** first and in the bright style: "Today's cave: same for everyone, new tomorrow" (later "Play today: +10 points" / "You're 5th today").
  **Endless** second, quieter but the same size: "A new cave every run".
- A tap on the background starts nothing; the two buttons pulse once and "Choose a cave" shows above them for 2 seconds. During a run a tap anywhere works as now. After a run "Play again" repeats
  the same cave, and the other cave is one quiet link below it (as now).
- Keyboard: Space or Enter starts the focused button; Daily has the focus until it is played today; Mute and Language keep their own keys. Challenge and group links still lead straight to their cave.
- The first run keeps its help (slow start). Check before building: help that only first runs get must not be repeatable in a private window for a ranked Daily score.
- Risk: someone taps the background, nothing happens, and they leave. Measured by the number of page visits without a run, before and after.

## Change 2: "Add to home screen" on the start screen
**As built 2026-12-23:** shown on the start screen only after five runs (all five reviewers found it clutter earlier), no longer on the result screen.
- Today it is offered only on the result screen after 4 runs. The owner wants it before playing.
- Proposal: a small line at the bottom of the start screen, "Keep Echo Pup on your phone", with "Add" and a close button, once the device has finished at least one run. So a brand-new
  visitor sees only the game, and everybody else sees it before their next one. Closed = never shown again there; it stays available on the My stats page.
- Never shown when already installed, inside other apps' browsers, or on game portals. Android uses the browser's own window; iPhone gets the picture guide.
- Because "Play again" skips the start screen, the same offer also stays on the result screen, after a submitted run: "New cave tomorrow. Keep it on your phone". One shared "closed", never both in one visit.
- "Add" shows only where it works: a waiting browser window on Android, or iPhone.
- Known limit: on iPhone the home-screen app starts without the name and bests saved in Safari; the guide shows the name to type again and says that this week's points stay in the browser.

## Did it work? (two weeks later)
Players who play the Daily cave on two different days (the real test), and who try it: 20% now, goal 50%. Visits without a run are not counted today: a small visit counter goes live some days earlier;
if they rise by more than a fifth, the background tap comes back. Share who play from the icon: 0% now.
