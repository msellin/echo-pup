# Media package: use for any platform, post or ad
- `echo-pup-trailer-wide-1920x1080.mp4` (YouTube, store pages) and `echo-pup-trailer-tall-1080x1920.mp4` (Shorts, TikTok, Reels, stories): 29 s, real game sound.
  A bot flies, with a test cave. On YouTube (unlisted): https://youtu.be/vplNEA0sUCI
- `screenshot-wide-*` 1920x1080, `screenshot-tall-*` 1080x1920.
- `itch-banner-960x300.png` (itch.io page header, cut from `art/cover-1920x1080.png`), `itch-cover-630x500.png`, `youtube-thumb-1280x720.png`. Other covers: `art/cover-*.png` (1920x1080, 800x1200, 800x800), square share picture `art/share-square.png`,
  group post `art/post-en.png`, icons `art/icon-*.png`. The videos in `art/video/` are older (before the way out) and silent, made to CrazyGames' rules.
- Make them again: `dev/tools/record.cjs` (videos, screenshots), `scripts/art.sh` (covers).
- itch.io page (public since 2026-12-23): https://msellin.itch.io/echo-pup, package `npm run build:itch` -> `dist/ping-itch.zip`.
