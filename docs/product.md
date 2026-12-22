# PING (working title): product brief for the 48-hour grey-box

**Question:** do players come to enjoy flying blind, or do they just spam ping?

## 1. Prototype scope

**Must-have**
- One input (tap / click / space): sonar ring at emit point (~900 px/s, radius ≤ ~50% screen width) plus upward recoil; gravity.
- Walls: full bright 0.4 s, fade over 1.5 s to 12% memory, kept until off-screen. ~40 px always-lit area.
- Generator: every hazard revealable ≥700 ms before contact.
- Score = distance × silence multiplier (+1 step per 0.7 s silent (CFG.silenceStepS, tuned from 1 s in proto-2), max x5; a ping drops one step). Show longest silence.
- Collision = death, instant restart (<250 ms).
- Local run log with a "Copy my results" button on the death screen (not a menu).

**Explicitly out:** coins, skins, ads, daily mode, menus, upgrades, themes, perfect-ping bonus, accounts, server or analytics, sound polish.

## 2. Success gates (kill test)

Judged on 8–10 first-time players, no instructions.

| # | Gate | Pass (of 10; scale for 8–9, round up) |
|---|------|------|
| G1 | Understands tap = lift + light within 10 s | ≥8 |
| G2 | Restarts unprompted after first death | ≥6 |
| G3 | Deaths self-blamed ("I misjudged"), not "couldn't see it" | ≥70% of explained deaths |
| G4 | Learns silence: median average multiplier (or longest silence) in last 3 runs ≥15% above first 3 (players with ≥8 runs, same build) | ≥half of them |
| G5 | Chooses to keep playing: ≥8 runs or ≥3 minutes before stopping | ≥5 |

G4 caveat (changed in proto-5 after review): gravity fixes level flight at about 1 ping/s, so ping rate barely moves even for skilled players. The skill is burst-then-glide (a few quick pings up, then a long glide), which shows up as a higher average multiplier and longer silences, not fewer pings. Ping rate in the opening 10 s is still logged as a secondary signal.

## 3. Friend playtest protocol

Run data arrives automatically (`npm run results`); ask players to set a leaderboard name so you can tell them apart.

**In person or screen share (preferred)**
1. One friend at a time, not having seen the game or heard others talk about it. Same build for everyone.
2. Say only: "Here's a game. Play as long as you like, stop whenever you want." Don't say who made what, or that you want feedback yet.
3. Stay silent. If asked how it works: "Whatever you think." Don't react to deaths.
4. Note: first 10 s (first input, spam or wait, when they link tap to light); first death (words, face); restart unprompted (Y/N); when and why they stop; any "I couldn't see that".
5. After they stop, copy the run log, then ask the questions. Write answers verbatim; don't defend or explain.

**Questions (ask in this order)**
1. "In your own words, what does tapping do?"
2. "Why did you die last time?"
3. "Was there a moment you chose not to tap? What happened?"
4. "What was the most annoying thing?"
5. "If this were on your phone tonight, when, if ever, would you open it again?"

Discount praise ("cool", "nice"). Count behaviour: restarts, runs, time played, unprompted return.

**Remote variant**
- Send the link with only: "Play as long as you like, then press Copy my results, paste it to me, and answer these." Send questions 1–5 only after they paste, if possible.
- Weaker evidence for G1 and G2: ask for a screen recording; otherwise infer from the log and mark as inferred.
- Log (localStorage, copied as JSON text): build ID; input type; per run: run number, start time, duration, distance, score, ping count, pings/sec, pings in first 10 s, longest silence, restart delay after death, death cause (ceiling / floor / obstacle), and whether the fatal wall had been revealed (never / memory / bright) plus ms between first reveal and impact.
- No names or personal data in the log.

**Reading G3:** cross-check the friend's answer against the log. A "never revealed" death is usually spam-or-blind choice; a reveal-to-impact under 700 ms is a generator bug, fix it before counting that run.

## 4. Decision rules

Tally after all sessions. Don't change the build mid-round. Bugs that broke a session (crash, fairness violation) void that session.

**Continue** (build the next two weeks): G1, G2, G3 pass, and at least one of G4 or G5.

**Tune** (one focused change, then retest with 5+ *new* friends; maximum two rounds):
| Failure | Try |
|---|---|
| G1 | Visual feedback on tap: ring and recoil more obvious; safer opening 5 s |
| G2 | Faster restart, gentler first 15 s, show how close they got |
| G3 | Larger ping radius, higher memory %, wider gaps, reaction window 0.8–1.0 s |
| G4 (spam wins) | Raise silence reward, weaken or reshape recoil, shorten fade or lower memory |
| G5 only | Pacing and difficulty ramp |

**Kill** if any of:
- After two tune rounds, G2 or G3 still fails.
- Players who survive longest are still the ones who ping constantly, and silence is neither chosen nor mentioned (question 3).
- G1 and G2 both fail badly (under half) in round one and no obvious cause shows in observation.

Friends are biased and few: a pass means "worth a bigger test with strangers (e.g. a web portal soft launch)", not proof of demand.
