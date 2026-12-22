# The way out: a Daily cave you can finish (2026-12-22, a proposal: nothing here is built)
From nine ideas scored by five reviewers (docs/winning-ideas.md). As written the two best were stars in the Daily (7.8) and a path of days (6.6). This joins them with the reviewers' changes.

## The game and the problem
Echo Pup: one button, a bat in a dark cave; a tap lifts it and lights the cave for a moment, fewer taps = higher multiplier; fixed speed, about 9.5 m a second. Free web game, no accounts, progress kept on the
device, phones first, English and Estonian, about 20 players a day since the launch on 2026-12-22. **Daily cave:** the same for everyone, new each day, unlimited tries. **Endless:** new every run. Every run ends in a crash,
so nobody ever wins. The owner's main worry is that people stop playing. In progress separately: a start screen with two play buttons, and a week race in the leaderboard (10 points a day + top-10 bonus).

## Step 1: stars and a way out, in the Daily only
- **Three stars:** 250 m, 500 m, and the way out at 800 m (about 85 seconds). At their best on launch evening 72%, 36% and 18% of players got that far, most of them after only one to three tries in changing caves; in the Daily the same cave can be practised all day.
- **On the Daily button:** three empty stars that fill during the day. In the cave each star hangs as a small light across the passage, so the player sees it coming; passing it gives a sound and a short glow. No text to read first.
- **The way out:** the whole dark cave lights up, the bat flies into daylight, a few seconds of calm: "You made it out!", three stars, and "4 of 23 got out today". Then two buttons: "Done" and "Fly on for a higher score". A crash after the way out still ends on "You made it out!".
- **Every crash before it:** "Only 38 m to your second star" and a big "Try again". Under 250 m: "New best, +12 m" when it is one, otherwise the metres left to the first star.
- **For masters, shown only after three stars:** a crown for getting out quietly, meaning with at least a set score at the way out (the score there depends only on how few taps were used). The limit is set so about 1 in 20 who get out reach it, and adjusted after two weeks, never during a day.
- **Fair days:** caves differ a lot. In a simulation of 42 caves the same players reached 250 m 97% of the time in the easiest and 10% in the hardest. So Daily caves come from a checked list: a script tries candidates with simulated players, keeps those in a middle band, and stores a month ahead in the database, unseen by players. This also makes the week race fairer. No change to the cave rules or physics.

## Step 2: the path, one to two weeks later, if step 1 shows people using it
- **Seven steps on the Daily result screen,** Monday to Sunday; a step lights up with the first star of that day. Four of seven gives the week's badge. Missed days stay dark; nothing resets or is lost.
- **The month** is a plain calendar on the My stats page: each day shows its number of stars, and badges for 5, 10 and 20 days. It starts on the player's own first day, so nobody begins with empty failures. Step 1 already saves stars by date, so it opens partly filled.
- **Last line after a Daily run:** "Day 3 done. New cave in 9 h."

## Rules that keep it simple
- Stars are the only reward symbol, and only in the Daily. They are personal and give no leaderboard points or places; week points stay numbers inside the leaderboard. Endless only gets a short celebration at its named places, with "World's End" (2,500 m) as the rare one.
- The result screen shows, in this order: stars, one line, one main button; score, place and the rest below.
- Stars are kept on the device; the My stats page says so. A code to move them to another phone only when people ask.

## Building it
- Distance follows from ticks at fixed speed, so stars need no new physics and "4 of 23" comes from the submitted runs (robots left out). A run ended with "Done" is sent with its last tick; the server replays to that tick and accepts an ending without a crash only past 800 m.
- Pausing at the way out uses the game's existing pause and 3-2-1. Without a server connection the game uses another cave: no stars that day.
- Size: step 1 medium, the cave check small, step 2 small to medium.

## Not now
Weekly levels (6.3): perhaps one short weekend cave after step 2. Fixed campaign of 30 levels (5.6): too much work for something played once. Medals in Endless (5.8), badges (4.6), daily missions (4.3), an end to Endless (4.6), accounts (2.0).

## How we know it works (after two weeks)
Share of Daily players with 1, 2 and 3 stars (aim 75 / 40 / 20%); tries per Daily player; players who come back on another day, compared with the weeks before. If nobody returns more, step 2 is not built.
