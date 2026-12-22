# A mode with power-ups and curses: replies to Prompt 6 (docs/review-prompts.md)

Full replies: `docs/replies/2026-12-22-power-ups-chatgpt.md` and `docs/replies/2026-12-22-power-ups-claude.md`.
Tasks: `docs/roadmap.md`, section 6. ChatGPT could not play the game; Claude did a few slow and scripted runs.

## Where the two agree
1. **Test small, don't build the mode yet.** Order: fix the first seconds, then five Levels, then this.
2. **"See the whole cave" is the wrong power-up.** Sight is what a tap buys. Change the price of a tap or the value of silence.
3. **No purely bad pickups and no surprises.** Only mixed ones the player chooses: a handicap for a reward.
4. Pickups are seen only when pinged, told apart by shape first. One effect at a time, the end clearly shown.
5. Same pickups for everyone on a cave, own leaderboard, Endless and Daily untouched. First test: 5-10 friends, no leaderboard.

## Where they differ
| Question | ChatGPT | Claude | Our view |
|---|---|---|---|
| First three | Long Echo, Resonance, Ghost Echo | Moth, Soft Wings, Hush | Claude's list; start with moths alone |
| Main idea | Timed effects | Moths worth 10 x multiplier, effects second | Claude: simple, and rewards silence |
| Risk for reward | Dark Crystal: less sight for 3 s, then 250 points | Hush, True Dark | Right idea; 250 is far too much |
| Name | Echo Rush | Moth Hunt | Moth Hunt says what you do (names not checked) |

## Checked against the game (our side)
Taps in level flight are exactly 1.0 s apart (impulse 250, gravity 500), whatever the player can see. Multiplier: +1 per 0.7 s of
silence, -1 per tap. The figures below are calculated for perfectly steady taps; real players also make correction taps.

- **A steady rhythm holds the multiplier, it does not lose it.** Average x1.3 from x1, but x3.3 if you start from x3. So anything that
  lifts the multiplier once keeps paying afterwards. Neither reply noticed.
- **Soft Wings with 3 free taps is too strong:** a steady player goes from x1.3 to about x4.3 and stays there. With 1 free tap:
  about x2.3. Start with one.
- **Hush:** helps low multipliers (x1.3 to x1.65 with steady taps) and costs high ones (from x4: x2.1, then x1.3). A real choice.
- **Resonance is weak:** x1.30 to x1.44 for a steady player, nothing left afterwards.
- **Long Echo as longer light (ChatGPT) does almost nothing.** Light is full for 0.4 s and fades over 1.5 s, already longer than the 1.0 s
  between taps. ChatGPT says more sight means fewer taps; it does not, taps hold the height.
- **Long Echo as longer reach (Claude, 600 units) is invisible on upright phones:** they show 328 units ahead, less than today's 400.
  It works on wide screens, so it would also be unfair between devices.
- **Ghost Echo nearly exists:** seen walls stay 16% bright and rocks 22% until they leave the screen. Its opposite, True Dark, is
  the real change.
- **Still Air (ChatGPT, gravity -30%) is stronger than it says:** taps 1.43 s apart, so the multiplier climbs with every tap (x1.3 to x2.7
  and rising). It changes physics and fairness. Same idea as warm air columns.
- **Dark Crystal's 250 points** equal about 19 s of early flight at x1.4. For 3 s of risk, 40-60 is nearer.
- **Moths:** 10 x multiplier every 800 units is exactly 25% of the flight points (40 x multiplier) if you catch all: at Claude's own limit.
- **Fairness:** Claude is right that Short Echo (250) breaks our rule at top speed (needs 270) and Tailwind +25% nearly does (379 of 400).
  ChatGPT's milder ones pass that rule (range 300; speed +15% needs 331).
- **ChatGPT's 1.2 s free after a pickup** (324 units at top speed) does not fit the hard part: rocks can start 320 units apart and are 160
  wide. Pickups need calm stretches there.
- **ChatGPT's stop rule** wants runs 15% longer with pickups, which rewards making the game easier. Claude's measures are better: free choice
  of mode, average multiplier, deaths near pickups.
- Both suggest a tap target for stars in some form. Still true: it does not separate players on level ground.
- Our own first suggestion in chat (Long Echo, Slow Time, Fog) does not hold up: Long Echo for the reasons above; Slow Time gives safety
  without a choice. Fog with a reward is a mixed pickup like Dark Crystal, for later.

Not checked by us: the links in both replies, names against other games, how any of this feels.
Claude's run in the live stats: Endless, 22 Dec, score 61. Leave it out.

## Outcome
**Owner (2026-12-22): add nothing to the game for now; keep people engaged with different levels and caves.** Both replies also put Levels
before pickups, so this mode is parked. If it comes back: moths only first (10 x multiplier, seen when pinged, hidden link, no
leaderboard), then Hush and one-tap Soft Wings only if friends choose the moth version on their own.
