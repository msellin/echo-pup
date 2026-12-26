# Stars by score, then Way home (owner's go 2026-12-24: "do both, fix the stars logic, then build the home caves that get harder")
Order: 1. stars, released alone. 2. Way home with the same stars. Background: docs/three-modes-plan.md section 2.

## Facts
- Daily: 500 m, 42 s, no choice of speed. Score = metres flown x multiplier (x1-x5) + 2,500 for getting out. The multiplier rises after every
  0.7 s without a tap; a tap lowers it by one. Today stars are 200 m, 350 m and getting out, so everyone who gets out has all three.
- Owner's complaint: "in other games stars are given by the score, not by just passing the level"; "it doesn't make people want to improve".
- Highest possible Daily score (computer search, margin to the walls, accepted by the replay check): 4,536-4,566 in 14 of 14 caves. So the same
  targets are equally far from the maximum in every cave.
- Best scores of the 9 browsers that got out on 23 Dec (21 played): 3144, 3146, 3278, 3282, 3415, 3459, 3670, 4503, 4510 (three are the owner's).
  A first win is typically 3,150-3,500. The two at 4,500 needed 5 or more wins to pass 4,200.
- "Quiet flight" today: a hidden score target per cave (3,680 on 24 Dec, 3,920 on 23 Dec), shown only after a win.

## Part 1: stars by score (Daily)
- Option 3: 1 star = get out; 2 = 3,400; 3 = 4,200. On 23 Dec: 4, 3 and 2 browsers.
- Option 5: 1 = get out; 2 = 3,300; 3 = 3,600; 4 = 4,000; 5 = 4,400. On 23 Dec: 4, 2, 1, 0 and 2 browsers.
- "Quiet flight" goes away. The win card says "187 points to your third star. Longer pauses, more points".
- 200 m and 350 m stay as checkpoints with their chime and light (no stars). The crash card counts metres to the next one.
- The holiday tree (until 6 Jan) keeps its lamps: one for flying, one per checkpoint, one for getting out.
- Stars already earned stay. The new rule starts with the next day's cave.

## Part 2: Way home
- Ten fixed caves, 250 m (23 s) growing to 500 m, harder one by one; 1-3 easy, 7-10 harder than the Daily. Getting out opens the next one.
- Same stars, from the share of each cave's own highest possible flying score (44% and 83%, the same as in the Daily). 30 stars in all.
- Skip after three crashes in caves 1-6, five in 7-9; the ending needs all ten. No leaderboard, works offline, progress on the device.
- Third, smaller button on the start screen: "Way home: cave 4 of 10"; a list of the ten caves with their stars, any opened cave can be replayed.

## Decided 2026-12-24 after three reviewers (skilled 7, casual 5, designer 7 for the plain 3-star version; 5 stars: 5.5, 3, 5)
- **Three stars, all from the score** (owner 2026-12-24: getting out alone gives none; "realistic, not too hard"): 3,200, 3,400 and 3,800,
  and a **crown at 4,450** (src/escape.ts). A crash gives none, a win can have none. From the cave of 25 December; earlier days keep their stars.
- The crash card shows the checkpoints until the first way out. "Tap less, score more!", not "longer pauses".
- **Way home stars:** target = length + share x (best - length), rounded to 10: 10%, 40% and 65% = the stars, 90% = crown (src/wayhome.ts); crown 380 in cave 1 and 400 in cave 2.
  Until 25 Dec 2026 it was 26%, 52% and 93.5%: the third star came too easily and the crown hardly ever. The owner's rule: a good player gets the crown in about 50 flights.
  Tested with a score-minded simulated player whose timing errors (0.10-0.12 s) match the owner's flights in cave 1 and the best Daily scores, 8 players x 50 flights,
  14 of the caves 1-20: at 90% 74% get the crown within 50 (typical try 21, 23% within 5); at 85% 87% (try 8), at 93.5% 37%. Caves 25 and 30 are hard just to finish.
  **First star 13% -> 10% (owner 2026-12-26):** real beginners fly out at about 10-11% (one: eight caves in a row, 3-20 points short each time). Of 18 first wins 3 had the
  star at 13%, 15 at 10%. A saved best that reaches the new target gets its star at once (`caveLog`). A steady flight out now usually has one star.
  Only 3 other people had flown Way home by then: check again with real scores later. Earned stars are never taken back. The Daily keeps its numbers.
  Getting out opens the next cave whatever the stars.
- The mark at the way out is a diamond (cave) and the word "Out" (crash card), never a star that looks earned.
- Difficulty: caves 1-3 for people who never beat the Daily, 6 like the Daily, 7-8 a little harder, 9-10 about 10-15 tries. Each cave has one idea.
- Say on the Way home button and after a few Daily crashes that its first caves are easier. Say what a skip does: the next cave opens, the ending waits.

## State
- [x] Stars built and checked (2026-12-24): unit, replay, finish-shots with DAY=2026-12-25 on five sizes.
- [ ] Caves: sim/wayhome.ts, src/wayhome-caves.ts, docs/sim-wayhome.md (being picked).
- [x] New star rule (all three from the score) and the Way home mode built: src/wayhome.ts, src/wayhomeview.ts; checks:
  unit, replay, dev/tools/finish-shots.cjs and wayhome-shots.cjs. Not built: the "easier caves" line after Daily crashes, homes and scenes.
- New ideas with scores: docs/variety-ideas.md. Best: glowing crystals 6.7, to test in one late cave.
- [x] Stars live 2026-12-24 (commit 2f037cc). The itch.io copy still has the old stars.
- [x] Ten caves picked (docs/sim-wayhome.md). Way home shows only in a browser that has opened the site with `?wayhome=1` (src/start.ts); not deployed yet.
- [ ] The owner flies all ten, a weaker player caves 1-3. Look at: cave 7 harder than 8, cave 3 for beginners, 9-10. Play stats carry the cave number.
- [ ] After that: open it for everyone (remove the switch), the "easier caves" line after Daily crashes, crystals in one late cave.
- Owner asked what comes after cave 10: proposal is five new caves a month (11 onward), each set with one new thing. Not decided.

## Part 3: a ladder of 30 caves (owner 2026-12-24)
"Every person finds their own place to struggle": easy at first, harder every time, nobody stuck right away and nobody through all of it quickly. The ten
caves fail this: weak players stop at cave 4 (>30 tries), strong ones need 1-2 tries for any cave.
- 30 caves in small steps. 1-10: a weak player's climb (usual best 170-260 m). 11-20: the middle (about 450 m). 21-30: strong players (600 m and
  more), longer than the Daily, up to about 1,200 m, because distance is what makes a cave hard for them. Each cave a little harder than the last.
- Same stars and crown. "Skip this cave" after 10 crashes in any cave but the last. The ending needs all 30.
- After the ladder: ten new caves a month was the owner's thought, undecided. Decide when somebody passes about cave 20.
- **Parked by the owner, not now:** a practice cave that shows where and when to tap and why (players should discover it themselves, and different
  caves are the way to do it); a mode with boosts (speed, slow motion, more light).

### State of part 3 (2026-12-24, afternoon)
- [x] 30 caves chosen and measured (docs/sim-wayhome.md), list, skip after 10 crashes, checkpoints and daylight by length; all checks pass at four sizes in en and et.
- [x] Still hidden: only a browser that has opened `?wayhome=1` sees it. Not deployed, nobody has flown the caves.
- Uneven: cave 11 easier than 10 for weak players, cave 12 a jump; cave 23 far easier than 22 and 24. The table includes the players used for choosing.
- [ ] Waiting for the owner: deploy behind the private link; then docs/idea-workshop.md, "Proposal": new players start in cave 1, seconds on the crash card, jump ahead.
- [x] Before release (2026-12-24): stars saved per cave (seed), order smoothed (old 11, 12, 13, 23 moved), clearer texts, play reports leave Way home out. Reviews of the built mode,
  first and second round: casual player 7 -> 8, game designer 8 -> 8.5, screen designer 8.3 -> 9; bug review: no blocker, Daily and Endless unchanged. All three say it makes the game better or no worse.
  The owner wants 9+ from all. What is missing: a person flying the caves, real tries per cave, new players being sent to the harder Daily first (owner's call).
- [x] Released to everyone 2026-12-24 (owner's yes with scores 8, 8.5 and 9): the switch is gone from src/start.ts. Checked before: phones, tablets (820x1180, 1180x820), desktop;
  every way between modes, leaderboard, cave list and start screen (dev/tools/nav-check.cjs). Not checked: a real phone or tablet, Safari; nobody has flown all caves.
- [ ] After about 20 players per cave: tries, skips and last cave reached (play stats, mode 'home', `cave`); then fix the order once.
- itch.io updated 2026-12-24 with Way home and the new stars, description too.
- Home-screen app: a game left open for days now loads the new version when it comes back to the start screen (src/update.ts, 2026-12-24). Copies opened before that need one full close.
