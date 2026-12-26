# Portals: which ones take Echo Pup (checked 2026-12-26/27)
Nothing is submitted. Accounts, terms and the final Submit are the owner's. Rules read through a page-summarising tool: read the form itself too.

| Order | Portal | Verdict | File |
|---|---|---|---|
| 1 | CrazyGames | Yes, new developers from 10 January | `dist-crazygames/echo-pup-crazygames.zip` |
| 2 | Addicting Games | Yes, now: a form with the itch.io link; they choose, no pay | none (upload the new itch.io file first) |
| 3 | Y8 | Yes, after their SDK is added (needs the owner's Y8 account and the game's app id) | base: `dist-portal/` |
| 4 | Kongregate | Probably: help pages could only be read as search results | `dist-portal/echo-pup-portal.zip` |
| - | Newgrounds | No: "please do not share any games that were generated via an AI prompt" | |
| - | Poki | No: usually web-exclusive for about 5 years | |
| - | Game Jolt | Unknown: rules page could not be read | |

## Files
- `npm run build:crazygames`: with their SDK. `npm run build:portal`: no SDK. Both: no share, challenge or group links, no address of our site except the leaderboard calls,
  no play stats, English only. So plays on portals are NOT in `npm run results`; only submitted scores reach us.
- Checked 2026-12-27 at 821x462, 907x510, 800x450, 1366x768, 390x844 and 844x390: start, crash, again, leaderboard, cave list, a win; no errors, nothing off screen.
  CrazyGames start and stop signals are sent once per flight, no ad requests. Not checked: a real phone, inside the portals' own frame.

## Y8 (developer.y8.com)
- Developer account (18+) and a "studio"; no company needed. SDK required, ads optional. No external links. AI allowed: "Complete the AI declaration honestly". Non-exclusive.
- **Games created in their portal before 1 January 2027 can be removed on request within 10 business days; from that day a 12-month commitment.** Create the game entry before then.
- Not stated: whether our own leaderboard server is allowed. Ask, or build with `PING_API=off`.
- Pictures `art/y8/` (760x570); video `art/video/echo-pup-preview-landscape-1920x1080.mp4` (17.8 s, their minimum is 15 s).

## Kongregate
- Wants AI use stated in the game's description; flags links that leave the site; games with ads, accounts or payments must use their API (we have none).

## Addicting Games
- https://www.addictinggames.com/about/upload , test link https://msellin.itch.io/echo-pup . Non-exclusive licence, the owner keeps all rights, no payment.

## Texts
Title, descriptions, controls and tags: `docs/crazygames.md`. AI line (the owner checks that it is true before using it):
> Made by one person with AI tools: AI helped write the code and design and test the caves. The graphics are drawn by the game's own code.
