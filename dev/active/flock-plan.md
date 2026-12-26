# The flock: seeing and passing others in Way home (owner's go 2026-12-25: "Build it"; show the owner BEFORE deploying)
Why and scores: docs/idea-workshop.md, last section. Every player sees at most 5 others, so it looks the same with 4 or 5,000 players.

## Rules
- A bat sits on the cave after the highest one it got out of (30 when all done). Only flights that got out are sent, replayed and checked; crashes are not.
- Flock: friends (challenge link, shared group; seen in the last 14 days) first, then strangers near you: two ahead, one beside, one behind. A stranger stays
  until 7 days without play or more than 5 caves apart. With few players, quiet bats stay where they last were.
- List: small bats on the caves, names under it, "Furthest so far: Mari, cave 23." No name: "a bat with no name".
- The name is asked once per device, between two caves: "Next cave" after a win, no name yet -> "Pick a name" (Save and fly on / Not now: both fly on; closing it goes back to the win card). Nothing is added to the win card. Until 26 Dec 2026 only the Daily asked, and 2 of 5 players had no name. The button in the list stays until there is a name.
- After getting out, one line: "You passed Jaan. Next: Mari, 450." On return (start button and list): "Jaan beat your 640 in cave 8".
- Challenge from the win card: a signed /c/ link with cave, score, name and the sender's public tag (never the player id). Opening it makes both friends.
  A cave the friend had not opened yet is a guest flight: it opens nothing. After 3 crashes: "Start from cave 1".
- Scripted flights are not stored when recognised (the check skips scores under 500, so not in caves 1 and 2). Copied taps are refused. No tickets: the seeds are public, so practice cannot be prevented; no prizes hang on it.

## Files
server/way.ts (all of it), server/migrations/0007_way.sql + schema.sql, src/replay.ts (cave by seed), src/game.ts (`homeRecord`), src/way.ts (client),
src/wayhome.ts (guest), src/wayhomeview.ts, src/deathpanel.ts, src/groups.ts (link, send, name), src/render.ts (chip at the start), index.html, src/i18n.ts, tests.

## State
- [x] server  - [x] game  - [x] tests (test:way, flock-shots)  - [x] review (2 code reviews; screens scored 7 to 8, their changes made, not scored again)  - [x] owner's yes  - [x] live 2026-12-25 (version 5cf6b3c1)  - [x] itch.io
Not tested on a real phone.
To hide a name: `UPDATE way_players SET name = NULL, no_name = 1 WHERE tag = '…'`. If caves change places: `top` in way_players holds the cave NUMBER, recount it.

Player numbers before 25 Dec 12:00 were too high: every live-check left two one-flight "players" (mac + android-fb, 88-98 m). Real: 22 Dec 44, 23 Dec 23, 24 Dec 3 people.
