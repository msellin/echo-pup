# Leaderboard plan (2026-12-22, a proposal: nothing here is built)

## The game and its players
Echo Pup: one button, a bat in a dark cave; a tap lifts it and lights the cave, fewer taps = higher multiplier. Free web game, no accounts:
a player types a name after a run (names are per device; two people can use the same name, then a small tag tells them apart).
Launched to friends and a gym community on 2026-12-22: about 20 players a day, scores from 200 to 6,000. Most play on phones. 8 of 14 new
players played once and left without submitting. Runs last 10 s to 5 min.
Modes: **Daily cave** (the same cave for everyone, new at 00:00 UTC, unlimited tries, best run counts) and **Endless** (a new cave every run).

## Goals (owner)
1. Everyone can find their name somewhere. 2. People are rewarded for playing every day. 3. Today, this week and all time for both modes.
4. Keep it simple: players already asked which list belongs to which cave. No streaks that reset, no accounts, no nagging.

## Today's leaderboard
One panel, three tabs: Today (Daily cave), This week (Endless), All time (Endless). Top 50, your own row pinned at the bottom if out of view.

## Proposal
**Switch on top: Daily cave | Endless. Under it, for both: Today | This week | All time.**

| | Today | This week (Mon-Sun, UTC) | All time |
|---|---|---|---|
| Daily cave | best score in today's cave | points of the week | total points |
| Endless | best run today | best run this week | best run ever |

**Daily points:** 10 for a day with a submitted Daily score, plus 10, 8, 6, 5, 4, 3, 2, 1 for places 1-8 that day. A missed day costs only that
day. Ties: more days played first, then the higher sum of that week's daily scores. The current day's places count live and are final at midnight.
Example: 7 days without a top-eight place = 70; three wins and nothing else = 60; seven days with three wins = 100.
A points row shows name, days played as seven small dots, and points.

**You'd be 7th today:** after a run of 100+ points the submit screen shows the place it would get, before the name is typed.
After submitting in the Daily cave: "7th today · 14 points this week".

**Find yourself:** the list opens at your row, with the players just above and below; one line says "120 points behind Eveli".

**Opening:** from a Daily result it opens Daily / This week; from an Endless result, Endless / This week; from the start screen, the chosen cave.
**Robots** (runs played by a script) stay at the end of the score lists without a place and get no points.
**Start:** Daily points are computed from days already played; Endless "Today" fills from the day it goes live.
