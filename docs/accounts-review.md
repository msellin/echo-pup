# Accounts, friends, follow: five reviewers (2026-12-23)
Question from the owner: a login, so players can add friends, follow others and send group invites? Scores out of 10 for the game as it is now.

| Option | Casual | Competitive | Growth | Engineer | Organiser | Average |
|---|---|---|---|---|---|---|
| A. Login required | 1.0 | 1.5 | 0.8 | 0.5 | 1.0 | 1.0 |
| B. Optional login, keeps your player on every device | 4.5 | 6.8 | 4.6 | 4.0 | 4.6 | 4.9 |
| C. B plus friends and follow | 3.5 | 5.2 | 2.7 | 2.0 | 3.8 | 3.4 |
| D. No login: better groups, one-tap invite, move to another phone | 7.5 | 8.3 | 8.0 | 8.0 | 7.4 | 7.8 |
| E. No change | 5.5 | 4.0 | 5.2 | 6.0 | 4.2 | 5.0 |

**Order for D, the same from all five:** (1) the group board right after a run, with the gap to the next friend ("40 behind Marko"); (2) one-tap invite into the
same cave with the score to beat; (3) "Play on another phone". For 9+: a daily result to paste into the chat, a weekly group winner.
**Move link, smallest safe design:** the player id is in effect the password, so never put it in a link. The server makes a random single-use code (10 minutes, only its
hash stored) in `/#move=<code>`; the new phone asks "Continue as Margus?" and only that tap uses it up. Looks different from a group invite.
**Revisit B** when about 15-20% come back after 7 days, or people keep reporting lost names. **C** only after B, with thousands of players a day.

**Seen live (2026-12-23):** two players are on the weekly list twice, because each played in two browsers (phone and computer; Facebook's own browser on an iPhone). The move link
(D3) fixes it if it also joins the scores already sent: keep the better score per board, one row per player. Never join by name alone: anyone can type any name.
