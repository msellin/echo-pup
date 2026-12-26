# Launch, platforms and earning (2026-12-23)
A plan, nothing here is approved, posted or uploaded. Research by AI agents; "O" = page opened, "S" = search summary only. Hours and player numbers are estimates.

**Newer, 2026-12-27: `docs/portals.md`** says which portals take the game (Newgrounds does not: AI rule).

## Order
1. **Now: make a visit lead to another visit.** Group board after a run + one-tap invite + "Send it back"; lights-on crash; lit first visit. Count next-day return.
2. **First web traction (from early January):** r/WebGames and r/playmygame (read their rules first), itch.io, then one Show HN when the first minute is clear.
3. **CrazyGames trial launch, no ads:** new developers' submissions are paused until 10 January.
4. **Newgrounds, Game Jolt, Kongregate** if the itch.io page works.
5. **Earning last:** a sponsored cave (gym, local company) is the only option that does not need thousands of players a day.

**Decide before CrazyGames:** Poki asks for web exclusivity (read as five years, covering our own address). Choosing CrazyGames and the open web means not choosing Poki.

## Echo Pup: platforms, launch, earning (researched 2026-12-23)

Tags: [O] = page opened and read (through a summarising fetch tool, not raw). [S] = search summary only. [R] = from this repo's notes. "est." = my estimate, not a read fact.
Not opened: Kongregate help page and Newgrounds terms (both HTTP 403), Y8 developer page (redirect, budget used up). Search/read budget of 40 is used up.

## Facts about the game that affect porting [R]
- One self-contained HTML file (dist ~210 KB; CrazyGames zip 66 KB). Builds exist: `npm run build:itch`, `npm run build:crazygames` (docs/crazygames.md, submission kit with covers and videos).
- It calls its own server (tickets, scores, boards, groups, stats) and has its own leaderboard with typed nicknames. `PING_API=off` hides the leaderboard.
- CrazyGames: new submissions from new developers paused 21 Dec to 10 Jan (repo note from portal check 2026-12-22, not re-read by me). One game in review at a time.

## Platforms, easiest to hardest (ranking and work hours are est.; hours = owner's hands-on time incl. forms and testing, not review waiting)
| # | Portal | Get in | What to change | Exclusivity | Pay | Work (est.) | Source |
|---|---|---|---|---|---|---|---|
|1|itch.io|upload zip|nothing (build:itch exists); HTTPS calls, relative paths; limits 500 MB, 1,000 files|none seen|donations only for HTML5 games|1 h|[O] https://itch.io/docs/creators/html5|
|2|Newgrounds|upload|zip with index.html; own-server and link rules not read|not read|not read|1-2 h|[S] https://www.newgrounds.com/wiki/help-information/content-submission/games-and-movies|
|3|Game Jolt|upload (HTML5 supported since 2013; current state not confirmed)|not read|not read|not read|1-2 h|[S] https://en.wikipedia.org/wiki/Game_Jolt|
|4|Kongregate|developer portal; reopened to new games April 2026, 7-step process|not read|not read|not read|2-4 h|[S] https://blog.kongregate.com/hc/en-us/articles/44205164389005 , https://tech.yahoo.com/gaming/articles/6-retro-sites-let-relive-134500282.html|
|5|CrazyGames (Basic Launch)|upload, QA review; trial >= 7 days and 500 plays|build exists. SDK optional; initial <=50 MB; no external logins/ads, no cross-promotion, no links to a playable web version. Own server: not documented as allowed or forbidden [R]; one-off check of Share/challenge links needed|not stated|none in Basic; ad share (% not published) after Full Launch, SDK required|2-3 h left; wait till 10 Jan|[O] https://docs.crazygames.com/requirements/intro/ , /gameplay/ , /technical/|
|6|Y8|upload|own AdSense for money; studio needed to monetise|not read|50% of in-game ad revenue|3-6 h|[S] https://www.y8.com/upload , https://it.y8.com/revshare|
|7|Addicting Games|form, test link (itch), review time not promised|not read|not read|none: payments discontinued|1 h|[S] https://www.addictinggames.com/about/upload|
|8|Lagged|submit (own page not found)|AdSense|not read|50% (third-party claim)|3-6 h|[S] https://printable-tools-lab.pages.dev/platform-submit-queue/|
|9|Playhop|developer page, "instantly publish" HTML5|SDK plugin; rules not read|not read|not read|0.5-1 day|[S] https://playhop.com/developers|
|10|Playgama (distributor to many sites)|upload, review, QA|Bridge SDK; link/server rules not read|non-exclusive|50% own portal; 70-90% on partner sites|0.5-1 day|[S] https://playgama.com/developers , https://playgama.com/blog/business-faqs/what-revenue-share-do-html5-game-portals/|
|11|GamePix|dashboard, QA|light SDK; rules not read|non-exclusive (secondary source)|45% (third-party claim)|0.5-1 day|[S] https://gdevelop.io/page/gamepix , https://playgama.com/blog/?p=14160|
|12|GameDistribution|upload, QA|SDK mandatory (video ads); no size or link rule on the page|not stated|ad share; % in Developer Terms, not read|0.5-1 day|[O] https://gamedistribution.com/developers/|
|13|Coolmath Games|form, curated|remove ads and all external links, add their SDK; wants "thinking" games [S], weak fit (est.); server calls not mentioned|none|licence; amount not published|0.5-1 day, low odds|[O] https://developers.coolmathgames.com/ ; [S] https://www.coolmathgames.com/submit-a-game|
|14|Armor Games|curated; developer docs / email pitch|HTML5 only; rules not read|timed site exclusivity tied to branding|sponsorship or licence; amounts not published|0.5-1 day, low odds|[S] https://developers.armorgames.com/docs/introduction/overview|
|15|Poki|application, curated|own SDK; all external requests blocked unless approved (our server needs approval); no third-party ads; external links only via SDK + privacy policy; small initial load (8 MB target [S])|web-exclusive, 5 years default (indicative); covers Discord and YouTube Playables; own site would have to stop (est. reading). Non-exclusive flat fee for games already live elsewhere|share on players Poki brings, direct finders are yours; split in contract (third party says 100%/50-50)|1-2 days, low odds|[O] https://developers.poki.com/guide/revenue-deal-types , /guide/requirements-quality|
|16|Gamezop|contact their business team|not read|not read|not read|unknown (contract)|[S] https://business.gamezop.com/contact-us|
|17|Telegram (Games or Mini Apps)|self-serve bot|bot + Telegram integration; Mini Apps can take Stars; no linking to non-TON crypto sites|none seen|Stars / own payments|1-2 days|[S] https://core.telegram.org/bots/games , https://core.telegram.org/bots/webapps|
|18|Yandex Games|upload, moderation|SDK mandatory; Yandex ID only logins (guest play required); no external links; auto language via SDK; <=100 MB; saved progress. Own leaderboard/server: no explicit rule read|not stated|not found|1-3 days|[O] https://yandex.com/dev/games/doc/en/concepts/requirements|
|19|GameSnacks (Google)|developer portal|SDK; NO external calls at all (our boards/groups must go); no links; initial <15 MiB; ad chance at least once a minute|not stated|share per licence agreement|2-3 days|[O] https://developers.google.com/gamesnacks/developer/requirements|
|20|Discord Activity|developer portal|Embedded App SDK, iframe, URL mappings for server calls; does not run as a plain page|none seen (but Poki excludes it)|not researched|2-4 days|[S] https://docs.discord.com/developers/activities/building-an-activity|
|21|Google Play (web wrapper)|developer account; new personal accounts need 12 testers for 14 days|TWA wrapper, store listing; $25 fee (third party)|none|own choice|2-3 days + 14 days|[S] https://support.google.com/googleplay/android-developer/answer/14151465|
|22|Facebook Instant Games|Approved Partner Program application|new games must use "Zero Permissions"; effect on our server calls not read|not read|not read|3-5 days, low odds|[S] https://developers.secure.facebook.com/documentation/games/launch/create-application , https://developers.facebook.com/blog/post/2025/07/31/web-and-instant-games-changes/|
|23|MSN / Microsoft Start|no self-serve; via a distributor (Arkadium, Playgama)|per distributor; Arkadium 75% to developer (old article, unconfirmed)|not read|via distributor|not direct|[S] https://playgama.com/blog/business-faqs/how-do-i-get-my-game-onto-microsoft-msn/ , https://developers.arkadium.com/faq|
|-|Silvergames|no developer page found|||||[S] none found|
|-|Facebook Web Games|CLOSED (sunset 30 Sep 2026)|||||[S] https://ppc.land/meta-announces-web-games-sunset-by-september-2026/|
Also seen, not checked: GameMonetize, Softgames, CoolGames, Foundplay (free listing; paid clicks $10 for 15, [O] https://foundplay.io/get-players).

## Launch channels, best first (order is my judgement)
1. Facebook groups and friends (already under way; group invite links suit it). Measure next-day return before pushing anywhere bigger. (est.)
2. r/WebGames (~140k): link post straight to a browser game, no download/sign-up, title starts with game name, no repost for 3 months. r/playmygame: once a month. r/IndieGaming: account a week old with history, once per two weeks, disclose generative AI use. [O, third-party roundup; check sidebars] https://oneup.today/blog/best-subreddits-to-promote-your-indie-game
3. itch.io page (same day, free).
4. Show HN, once, when the first minute is clear: the game must be easy to try, do not ask for upvotes [S] https://news.ycombinator.com/item?id=46793693
5. Newgrounds / Kongregate.
6. CrazyGames Basic Launch after 10 Jan.
7. 15-30 s clips (TikTok/Shorts), best moment first, captions [O] https://foundplay.io/get-players . No real result numbers found.
Product Hunt and newsletters: no results for small browser games found; not researched in depth.

## Real results found
- Reddit + itch.io: usually 500-5,000 plays per game, ~2,000 typical; one r/WebGames post ~500 plays in week one; ArmorGames ~50,000 plays per game (2 games); one CrazyGames game ~40,000 plays. [O] https://abhisundu.com/posts/marketing-free-games/ (post dated Dec 2023)
- HN front page: a browser video-poker game got ~52k hits in a day; "a small percentage" return daily. Another site saw only a temporary donation uptick. [O] https://news.ycombinator.com/item?id=44958020 (front page is not guaranteed; most Show HN posts get far less, est.)

## Earning
Ad figures: ~$0.50-1.60 per 1,000 plays from older small games [O] https://manalens.dev/tools/web-portal-revenue-calculator (collects third-party posts, unverified); ~EUR 1.20 per 1,000 CrazyGames plays (secondhand) [S]; ~$20 from ~40,000 CrazyGames plays without midrolls (= $0.50/1,000, my division) [O] abhisundu. Vendor claim: rewarded video $4-15 CPM, display $0.50-2 [S] https://www.applixir.com/blog/how-much-do-rewarded-video-ads-pay-web-cpm-revenue/

Daily players needed for about EUR 100 a month (all est.; $ taken as roughly EUR):
| Way | Assumption | Needed |
|---|---|---|
|Portal ads|$0.50-1.60 per 1,000 plays; a "play" = one visit|2,000-6,700 visits a day|
|Portal ads, if every restart counted as a play (unlikely)|8 restarts per player|250-850 a day|
|Tips (Ko-fi)|0.1-0.5% of new monthly players give EUR 3 once; no source|7,000-33,000 NEW players a month|
|One-time look (skin/trail, EUR 2)|0.5-1% of new monthly players buy; no source|5,000-10,000 new a month|
|Branded/sponsored cave (gym, Estonian company)|one EUR 100-500 deal; price is a guess|no fixed number; a group of 50-200 loyal players can be the pitch|
|Flat licence (Poki non-exclusive, Coolmath, Armor)|amounts not published|acceptance, not player count|
At today's 30-60 players a day, portal ads would be roughly EUR 0.50-3 a month (est.: 30-60 visits a day at the rates above). Owner rule "no ads now": ads apply only to portal builds, if at all.
No real tip, cosmetic-sale or sponsorship figures for small web games were found.
