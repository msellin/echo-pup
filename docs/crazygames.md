# CrazyGames Basic Launch: submission kit (2026-12-22)

## What CrazyGames asks for (docs.crazygames.com, read 2026-12-22)
The submit form is behind a login, so its exact fields and limits were not checked.

| Item | Their rule |
|---|---|
| Preview videos (both required) | 1080p 16:9 and 1080p 2:3 (portrait), 15-20 s (longer is cut), max 50 MB, no sound. Opening frame = the static cover. No black bars, fades, mouse cursor, "Play Now" or promo text, store icons, or fast-forwarding. File format not documented (their examples are .mp4). |
| Covers | 1920x1080, 800x1200, 800x800. Title text only; no borders, icons or logos. |
| Title / description / tags / category limits | Not documented. |
| Size and load | Initial download <= 50 MB (<= 20 MB for the mobile homepage), total <= 250 MB, <= 1500 files. Ours: one 142 KB file plus their SDK. |
| Screens | Chrome and Edge, mouse/keyboard (touch if mobile), sizes from 821x462 to 1920x1080, mobile 800x450; English. |
| Basic Launch | No ads and no revenue, SDK optional, no external logins, no cross-promotion. |
| Privacy | A game that collects personal data beyond their SDK events "should add" a privacy notice for new players. |
| Own leaderboard server | Not documented as allowed or forbidden. Own back-ends for saving progress are allowed. |
| Upload format | Zip vs. single files, and "index.html at the root": not documented. Our zip has only `index.html` at the root. |
| Trial length | At least 7 days and 500 plays, otherwise ends after 21 days. |

## Checks done on `dist-crazygames` (localhost, `?useLocalSdk=true`)
Sizes 907x510, 1366x768, phone 390x844 and 844x390, in headless Chromium (no real phone, sound not listened to):
- Playable in under 0.25 s locally; the only requests are the page, the CrazyGames SDK and our leaderboard server.
- One `gameplayStart` per run, `gameplayStop` on death and on pause, start again on resume.
- No ad requests, no console errors or warnings.
- Portal `muteAudio=true` sets the game's volume to 0; `false` leaves it on.
- Leaderboard server accepts calls from another origin (preflight and board read checked).

## Store texts (paste these)
**Title:** Echo Pup

**Short description:**
Fly a little bat through a pitch-black cave. Every tap is a sonar ping that lights the walls, then the dark returns.

**Description:**
Echo Pup is a one-button cave flyer in the dark. You are a small bat, and you can only see by sound.

Tap to flap. Every tap also sends out a sonar ping that lights the cave for a moment, then it goes black again. Remember what you saw, and don't hit the walls or the rocks.

The twist: the less you ping, the more you score. Stay quiet and your multiplier climbs up to x5. Tap for safety or fly blind for points.

- Way home: 30 caves that start easy and get harder, with stars and crowns
- A new Daily cave every day, the same for everyone, and an Endless mode
- Leaderboard with arcade-style names, no account needed
- Restart in one tap

**Controls / instructions:**
- Mouse: click anywhere to flap and ping
- Keyboard: Space, Up arrow, W or Enter to flap and ping; M to mute
- Touch: tap anywhere
- If you don't tap, the bat sinks. Avoid the walls and rocks. The less you tap, the higher your multiplier.

**Category:** Arcade (or the closest one in their list).
**Tags** (pick the closest ones they offer): flying, one button, endless, skill, reflex, 2D, neon, bat, high score.
**Orientation:** landscape and portrait both work (landscape shows more cave ahead). **Mobile:** yes.

## Privacy text (approved 2026-12-22)
> **Echo Pup privacy.** There is no account and no ads or tracking from us. To run the leaderboard, our server stores the
> nickname you choose (optional), a random player ID kept in your browser, your scores and a record of your taps in
> those runs (to check that scores are real), and the time. To limit abuse it also keeps a scrambled (hashed) form of
> your IP address for a few days, never the address itself. Nicknames and scores on the leaderboard are public. To have
> your data removed, open an issue at https://github.com/msellin/echo-pup/issues. CrazyGames has its own privacy policy for its site and SDK.

Note: scores are kept until removed. In the game, one line under the name field on the death screen says "Saved with your
score: this name and a random player ID." (only while the name is asked). Issues on GitHub are public.

## What you upload and where (developer.crazygames.com)

**Dates (portal checked 2026-12-22):** new submissions from new developers are paused from 21 Dec to 10 Jan. You can
prepare a draft now and submit from 10 Jan. One game in review at a time; 3 rejections in a row mean a 14-day wait.

**Before you start:** their /submit page asks you to confirm these six statements in your own name (from the owner's
screenshot, 2026-12-22):
- [x] Loads and plays in desktop Chrome within 20 seconds, no errors (confirm once in their preview tool)
- [ ] Tested and works on mobile, or it's marked desktop only (open the preview on a real phone first)
- [x] Default language is English
- [ ] The first minute makes it clear what to do, minimal reading or instructions needed (**not true yet:** half of the real
      phone players never lasted 4 seconds; see task 1 in `docs/roadmap.md`)
- [x] Someone other than you has tested and played the game start to finish
- [x] Not an asset-based template or a 1:1 clone. I own or have the rights to all code, art, and sound

1. Sign in, complete the profile and payout details, then choose "Submit a game". (The form's exact step names were not
   checked: match by what each field asks for.)
2. **Game files:** upload `dist-crazygames/echo-pup-crazygames.zip` (if the form wants loose files, upload
   `dist-crazygames/index.html`). Engine: HTML5. SDK: yes, v3.
3. **Covers:** `art/cover-1920x1080.png` (landscape), `art/cover-800x1200.png` (portrait), `art/cover-800x800.png` (square).
4. **Videos:** `art/video/echo-pup-preview-landscape-1920x1080.mp4` and
   `art/video/echo-pup-preview-portrait-1080x1620.mp4`.
5. **Texts:** title, descriptions, controls, category and tags from above.
6. **Launch type:** Basic Launch.
7. In their preview tool: start a run, die, retry, check mute, and check that the leaderboard loads. Save as a draft;
   submit from 10 Jan.

To rebuild the zip: `npm run build:crazygames` (last built and checked 2026-12-27, see `docs/portals.md`).
