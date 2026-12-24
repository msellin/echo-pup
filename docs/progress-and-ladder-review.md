# Panel questions: progress while flying, and the cave ladder (2026-12-24)
Echo Pup: one button, a bat in a dark cave. A tap lifts it and lights the cave for a moment; silence raises the multiplier (x1-x5). A flight in a cave with
an end lasts 10-100 s at a fixed speed. On screen while flying: score, multiplier with silence pips under it (top centre), a small chip with the cave and
today's stars (top right), short words at checkpoints, a dashed line in the cave at your best distance, and daylight for the last 80 m.
Phones held upright are most common; the eyes are on the bat, left of the middle. About 20 players a day. Endless has no end.

## A. Showing how much is left (Daily and Way home only)
1. A percentage in numbers, "64%", near the score.
2. A thin line at the very top edge that fills, with small marks for checkpoints and your best try; no numbers.
3. Only on the crash card: "You flew 72% of the cave", with the line from 2 drawn there.
4. 2 and 3 together: the line while flying, the percentage after a crash.
5. The percentage only for a second at 25, 50 and 75%, in place of the checkpoint words.
6. Nothing new.

## B. A ladder of 30 Way home caves (being made)
Easy at first, each a little harder, so that every player finds their own place to struggle. 1-10 for weak players (120-300 m), 11-20 for the middle (300-500 m),
21-30 for strong ones (500-1,200 m). Three stars and a crown by score. Skip after 10 crashes. No new rules or objects.

## C. After the ladder
1. Ten new caves every month. 2. Ten new ones only when somebody passes cave 20. 3. A few new caves at every level, not only at the end. 4. No new caves.

## D. A practice cave (parked by the owner)
Shows where and when to tap and why, with the aim of reaching a certain score.

## E. A mode with boosts (parked by the owner)
Speed, slow motion, more light and so on, picked up in the cave.

## Scores (three AI reviewers, not players)
| Option | Casual | Skilled | Screen designer | Average |
|---|---|---|---|---|
| A1 Number near the score | 3 | 4 | 3 | 3.3 |
| A2 Thin line | 6 | 7 | 7 | 6.7 |
| A3 Percentage after a crash | 8 | 7 | 7 | 7.3 |
| **A4 Line and percentage after a crash** | 7 | 8 | 8 | **7.7** |
| A5 Number at 25/50/75% | 4 | 5 | 4 | 4.3 |
| A6 Nothing new | 4 | 4 | 4 | 4.0 |
| **B Ladder of 30** | 8 | 8 | 8 | **8.0** |
| C1 Ten every month | 3 | 6 | 4 | 4.3 |
| C2 Ten when somebody passes 20 | 4 | 5 | 6 | 5.0 |
| **C3 A few at every level** | 8 | 6 | 6 | **6.7** |
| C4 No new caves | 5 | 3 | 3 | 3.7 |
| D Practice cave | 5 | 3 | 4 | 4.0 |
| E Boosts | 6 | 4 | 3 | 4.3 |

- **The line:** 3 px at `safeTop + 3`, from `safeLeft + 16` to `W - safeRight - 16`, only while flying in a cave with an end. Dark track with a 1 px outline, fill `#B8C2CA`
  at 80%, checkpoints as gaps, best try as a white tick 2 x 7 px. No flash or pulse. Remove the checkpoint words and the "BEST n · d TO GO" countdown there.
- **The crash card:** "You flew 72% of the cave", rounded down. Under about 50%, or without a gain, only the line with the mark, no big number: a third "18%" in a row feels
  like being told off. Lead with a gain when there is one ("2 m farther than your best").
- **Ladder:** order by measured difficulty; hard by shape, most top caves 500-800 m; show it in groups of ten; three stars early could open a later cave, so a strong
  player reaches their struggle in minutes. The casual player wants the skip after about 5 crashes, not 10.
- **New caves (C3):** they must not renumber caves or move earned stars.
