// Estonian for our own site (owner 2026-12-22). Texts are keyed by their English original, so English needs no table and
// a missing translation falls back to English. Portal builds are English only: __PORTAL__ is fixed at build time and the
// whole table is dropped from them. Language: the player's own choice, else ?lang= in the link, else the browser's.
declare const __PORTAL__: string;

export const HAS_LANGS = __PORTAL__ === '';
/** Offer Estonian: the ET button and following the browser's language. Off for now (owner 2026-12-23, sharing in an English group);
 *  true brings both back. Links with ?lang=et and players who chose Estonian earlier keep it, with the button back to English. */
const OFFER_ET = false;
const KEY = 'ping.lang';

const ET: Record<string, string> = __PORTAL__ === '' ? {
  'Tuned with ?debug, not ranked': 'Muudetud seadetega (?debug), tabelisse ei lähe',
  // Way home
  'Way home': 'Kojutee',
  'Cave {n} of {all} · {s} of {t} stars': 'Koobas {n}/{all} · tähti {s}/{t}',
  'Short caves, easy at first': 'Lühikesed, algul kerged',
  'All caves': 'Kõik koopad',
  'Cave {n} of {all}': 'Koobas {n}/{all}',
  'CAVE {n}': 'KOOBAS {n}',
  '{s} of {t} stars': 'Tähti {s}/{t}',
  'Cave {n}: {s} of 3 stars': 'Koobas {n}: tähti {s}/3',
  'Cave {n}: locked': 'Koobas {n}: lukus',
  'Cave {n}: skipped': 'Koobas {n}: vahele jäetud',
  'You skipped cave {n}. Finish it to get home.': 'Jätsid koopa {n} vahele. Koju jõudmiseks läbi see.',
  skipped: 'vahele',
  'Cave {n} is open!': 'Koobas {n} on avatud!',
  points: 'punkti',
  'Caves': 'Koopad',
  'Next cave': 'Järgmine koobas',
  'Skip this cave': 'Jäta see koobas vahele',
  'The next cave opens. You can come back to this one.': 'Järgmine koobas avaneb. Siia saad hiljem tagasi tulla.',
  'You are home!': 'Oled kodus!',
  // Way home: the others
  'a bat with no name': 'nimetu nahkhiir',
  '{name} beat your {s} in cave {n}': '{name} lõi su {s} üle koopas {n}',
  '{name} got to cave {n}': '{name} jõudis koopasse {n}',
  'You are the first bat out of this cave!': 'Oled esimene, kes siit välja sai!',
  'Best here: you!': 'Siin oled parim sina!',
  "You beat {name}'s {n}.": 'Tegid ära! {name}: {n}.',
  'You passed {name}!': 'Möödusid: {name}!',
  '{name} has {n} here.': 'Siin on {name}: {n}.',
  'You beat {name}!': '{name} on üle löödud!',
  "Beat {name}'s {n}": 'Löö üle {name}: {n}',
  '{name}: cave {n}': '{name}: koobas {n}',
  Friends: 'Sõbrad',
  'Near you': 'Sinu lähedal',
  '{name} got out of here: {n} points': '{name} sai siit välja: {n} punkti',
  'Beat {name}: {n}': 'Löö üle {name}: {n}',
  'You are the furthest of all!': 'Oled kõigist kõige kaugemal!',
  'Furthest so far: {name}, home!': 'Kõige kaugemal: {name}, kodus!',
  'Furthest so far: {name}, cave {n}': 'Kõige kaugemal: {name}, koobas {n}',
  'Pick a name': 'Vali nimi',
  'Without one, others see you as "{name}".': 'Ilma nimeta näevad teised sind kui „{name}“.',
  'Save and fly on': 'Salvesta ja lenda edasi',
  'Challenge a friend': 'Kutsu sõber',
  'Send it back': 'Saada tagasi',
  'Send it back to {name}': 'Saada tagasi: {name}',
  'Cave {n}': 'Koobas {n}',
  'Cave {n}: {s} points': 'Koobas {n}: {s} punkti',
  'Fly cave {n}': 'Lenda koobast {n}',
  'Start from cave {n}': 'Alusta koopast {n}',
  'Easier ones first. The challenge waits for you.': 'Enne kergemad. Väljakutse ootab sind.',
  'The link opens this cave with your score to beat. You then see each other in Way home.': 'Link avab selle koopa ja sinu tulemuse. Edaspidi näete teineteist Kojutees.',
  'I got out of cave {n} with {s} points. Can you?': 'Sain koopast {n} välja ja {s} punkti. Kas sina saad?',
  '{name} got out with {n} points. Can you?': '{name} sai välja ja {n} punkti. Kas sina saad?',
  'No link for this flight. Get out of this cave once more.': 'Selle lennu kohta linki ei saa. Lenda koopast veel kord välja.',
  'That challenge link is broken.': 'See väljakutse link ei tööta.',
  'Could not load the challenge. Try the link again.': 'Väljakutset ei saanud laadida. Proovi linki uuesti.',
  'Your best: {n}': 'Sinu parim: {n}',
  // The Daily cave with a way out
  'Daylight ahead!': 'Päevavalgus paistab!',
  'You made it out!': 'Said koopast välja!',
  'Out! New cave in {t}': 'Väljas! Uue koopani {t}',
  'Checkpoint! {n} m': 'Vahepunkt! {n} m',
  'Checkpoints: {n} of 2': 'Vahepunkte: {n}/2',
  'Checkpoint {n} of {all}': 'Vahepunkt {n}/{all}',
  '{n} m to the next checkpoint': 'Järgmise vahepunktini veel {n} m',
  'Crowns': 'Kroonid',
  'Crown! New cave in {t}': 'Kroon! Uus koobas: {t}',
  '{stars} Next star: {n}': '{stars} Järgmine täht: {n}',
  '{stars} Crown: {n}': '{stars} Kroon: {n}',
  'Crown! That was nearly perfect.': 'Kroon! Peaaegu täiuslik lend.',
  '{n} points to your first star.': 'Esimese täheni {n} punkti.',
  'Get your first star': 'Võta esimene täht',
  Out: 'Väljas',
  '{n} points to your second star.': 'Teise täheni {n} punkti.',
  '{n} points to your third star.': 'Kolmanda täheni {n} punkti.',
  '{n} points to the crown.': 'Kroonini {n} punkti.',
  'Longer waits score x2 and x3.': 'Pikem paus annab x2 ja x3.',
  'Beat it by {n} for your first star.': '{n} punkti rohkem annab esimese tähe.',
  'Beat it by {n} for your second star.': '{n} punkti rohkem annab teise tähe.',
  'Beat it by {n} for your third star.': '{n} punkti rohkem annab kolmanda tähe.',
  'Beat it by {n} for the crown.': '{n} punkti rohkem annab krooni.',
  'Get your second star': 'Võta teine täht',
  'Get your third star': 'Võta kolmas täht',
  'New cave and more lamps tomorrow': 'Homme uus koobas ja uued tulukesed',
  'Go for the crown': 'Püüa krooni',
  'Fly farther, more lamps': 'Lenda kaugemale, saad tulukesi',
  'Get out of today\'s cave': 'Leia täna koopast väljapääs',
  'Caves finished': 'Läbitud koopad',
  'I got out! {stars} {n} points': 'Sain välja! {stars} {n} punkti',
  'Get out at 500 m.': 'Väljapääs on 500 m kaugusel.',
  'Out today': 'Täna juba väljas',
  '+10 week points': '+10 nädalapunkti',
  'Next cave in {n} h': 'Uus koobas {n} h pärast',
  BEST: 'PARIM',
  '{n} m to the way out': 'Väljapääsuni veel {n} m',
  'Try again': 'Proovi uuesti',
  'M T W T F S S': 'E T K N R L P',
  'Caves finished this week: {n}': 'Sel nädalal läbitud koopaid: {n}',
  '{n} of 3 stars': 'Tähti: {n}/3',
  // Title and run
  'Ping to see. The dark comes back.': 'Kaja näitab teed. Siis on jälle pime.',
  'Tap to fly. Ping to see.': 'Puuduta ja lenda. Kaja näitab teed.',
  'The less you tap, the more you score.': 'Mida vähem puudutad, seda rohkem punkte.',
  'Tap anywhere on the screen': 'Puuduta ekraani ükskõik kus',
  // How to play
  'How to play': 'Kuidas mängida?',
  'Tap anywhere: the bat flies up.': 'Puuduta ekraani: nahkhiir tõuseb.',
  "The bat flies up. When you don't tap, it sinks.": 'Nahkhiir lendab üles. Kui sa ei puuduta, vajub ta alla.',
  'Each tap lights up the cave.': 'Iga puudutus valgustab koobast.',
  "Don't hit the walls or the rocks.": 'Ära lenda vastu seinu ega kive.',
  'Fewer taps, more points.': 'Vähem puudutusi, rohkem punkte.',
  'Got it': 'Selge',
  'TAP TO GO': 'PUUDUTA JA LENDA',
  'TAP TO FLY UP': 'PUUDUTA, ET TÕUSTA',
  'EASY — LET IT FALL': 'RAHU — LASE VAJUDA',
  'GETTING RANKED CAVE…': 'KOOBAS AVANEB…',
  'PAUSED · TAP TO RESUME': 'PAUS · PUUDUTA, ET JÄTKATA',
  '↻ Turn your screen sideways to see further ahead': '↻ Keera ekraan külili, siis näed kaugemale',
  'Soft wall! Let it fall': 'Pehme sein! Lase langeda',
  'Soft wall! Tap to fly': 'Pehme sein! Puuduta',
  'Walls are hard now': 'Nüüd on seinad kõvad',
  'The Narrows': 'Kitsused',
  'Deep Dark': 'Sügav pimedus',
  'The Abyss': 'Kuristik',
  "World's End": 'Maailma lõpp',
  'Next goal: get past the first rock': 'Järgmine siht: esimesest kivist mööda',
  'Next: {place}, {n}\u00a0m further': 'Järgmine: {place}, veel {n}\u00a0m',
  'Robots (not ranked)': 'Robotid (kohta ei saa)',
  'Nice bot!': 'Lahe robot!',
  'Robots are listed, but not ranked.': 'Robotid on tabelis, aga kohta ei saa.',
  'Add to home screen': 'Lisa avakuvale',
  'No thanks': 'Ei, aitäh',
  'Tap Share in your browser.': 'Puuduta brauseris jagamise nuppu.',
  'Choose "Add to Home Screen".': 'Vali „Lisa avakuvale" (Add to Home Screen).',
  'Each click lifts you and lights the cave.': 'Iga klõps tõstab ja valgustab.',
  'Each tap lifts you and lights the cave.': 'Iga puudutus tõstab ja valgustab.',
  "Don't hit the walls.": 'Ära lenda vastu seina.',
  '{h}h {m}m': '{h} t {m} min',
  '{m}m': '{m} min',
  'DAILY {d}': 'PÄEVAKOOBAS {d}',
  'BEST {n}': 'REKORD {n}',
  'NEW BEST': 'UUS REKORD',
  'BEST {n} · {d} TO GO': 'REKORD {n} · PUUDU {d}',
  Endless: 'Lõputu',
  Daily: 'Päevakoobas',
  'Game mode': 'Mänguviis',
  'Play stats are sent to help improve the game': 'Kogume mängustatistikat, et mängu parandada',
  'Sound off (tap to turn on)': 'Heli väljas (puuduta, et sisse lülitada)',
  'Sound on (tap to mute)': 'Heli sees (puuduta, et vaigistada)',
  'Copy my results': 'Kopeeri tulemused',
  'Copied ✓': 'Kopeeritud ✓',
  'Copy failed': 'Ei õnnestunud',
  'Choose your cave': 'Vali koobas',
  // Leaderboard and My stats
  'New cave in {t}': 'Uue koopani {t}',
  '10 a day + top-place bonus': '10 päevas + kohaboonus',
  'How points work': 'Kuidas punkte saab',
  '10 points for each day you play.': 'Iga mängupäev annab 10 punkti.',
  'Top ten each day: up to 20 more, less when few play.': 'Päeva kümme parimat saavad kuni 20 lisapunkti. Kui mängijaid on vähe, siis vähem.',
  'Best run this week': 'Nädala parim tulemus',
  'Best run ever': 'Läbi aegade parim tulemus',
  'Last week: {name}, {n} points': 'Eelmine nädal: {name}, {n} punkti',
  'You: play today for 10 points': 'Sina: mängi täna ja saad 10 punkti',
  'You: play today for your first 10 points': 'Sina: mängi täna ja saad esimesed 10 punkti',
  'My stats': 'Minu mäng',
  'Back to the leaderboard': 'Tagasi edetabelisse',
  'Best Daily': 'Päevakoopa rekord',
  'Best Endless': 'Lõputu koopa rekord',
  Farthest: 'Pikim lend',
  'Days this week': 'Mängupäevi sel nädalal',
  '{n} m': '{n} m',
  'Play stats are sent to help improve the game: when and how long you played, score, taps, what you hit, touch or mouse, how smoothly the game ran, errors, the type of device, your leaderboard name and random IDs. In Way home others can see your name, how far you are and your best scores.': 'Kogume mängu parandamiseks mängustatistikat: millal ja kui kaua mängisid, tulemus, puudutused, mille vastu lendasid, puude või hiir, kui sujuvalt mäng töötas, vead, seadme tüüp, sinu nimi edetabelis ja juhuslikud ID-d. Kojutees näevad teised sinu nime, kui kaugel sa oled ja sinu parimaid tulemusi.',
  Privacy: 'Privaatsus',
  // Submit and after
  'Add your name for 10 points': 'Lisa nimi ja saad 10 punkti',
  'Save your score and try to beat it': 'Salvesta tulemus ja proovi seda ületada',
  '{n} more for {place}': 'puudu {n}',
  'Your best today is {n}': 'Sinu tänane parim on {n}',
  'Your best this week is {n}': 'Sinu nädala parim on {n}',
  'This would be {place} today': 'See oleks täna {place} koht',
  'This would be {place} this week': 'See oleks sel nädalal {place} koht',
  '{place} today': '{place} koht täna',
  '{place} this week': 'Nädala {place} koht',
  '+10 points in the week race': '+10 nädalapunkti',
  'Your best today: {n}': 'Sinu tänane parim: {n}',
  'Your best this week: {n}': 'Sinu nädala parim: {n}',
  'You lead today': 'Oled täna esimene',
  'You lead this week': 'Oled sel nädalal esimene',
  'Next: {name}, {n}': 'Järgmine: {name}, {n}',
  'New cave tomorrow': 'Homme uus koobas',
  // Start button
  "You're {place} today": 'Oled täna {place} kohal',
  'Play today: +10 points': 'Mängi täna: +10 punkti',
  // Start screen
  'Choose a cave': 'Vali koobas',
  'Play Daily cave': 'Mängi päevakoobast',
  'Same for everyone, new every day.': 'Kõigil sama, iga päev uus.',
  'A new cave every time.': 'Iga kord uus koobas.',
  Loading: 'Laen…',
  'Keep Echo Pup on your phone': 'Hoia Echo Pup telefonis',
  Add: 'Lisa',
  "In the app, type your name again: {name}. This week's points stay in the browser.": 'Äpis kirjuta oma nimi uuesti: {name}. Selle nädala punktid jäävad brauserisse.',
  "The app starts fresh. This week's points stay in the browser.": 'Äpp alustab puhtalt lehelt. Selle nädala punktid jäävad brauserisse.',
  'You hit a rock': 'Lendasid vastu kivi',
  'You flew too high': 'Lendasid liiga kõrgele',
  'You flew too low': 'Lendasid liiga madalale',
  '{n} to beat your best': 'Rekordi löömiseks puudu {n}',
  'Not sent yet': 'Pole veel saadetud',
  "Sends when you're online": 'Saadame, kui oled võrgus',
  // Death panel (submit + result) and the start-screen cards
  'Submit score': 'Saada tulemus',
  'as {name}': 'nimega {name}',
  "Don't submit": 'Ära saada',
  'Type your name': 'Kirjuta nimi',
  'Type your name first': 'Kirjuta enne oma nimi',
  'Clear the name': 'Kustuta nimi',
  'Sending score…': 'Saadan tulemust…',
  'Submitted as {name}': 'Saadetud: {name}',
  Submit: 'Saada',
  Help: 'Abi',
  'Not submitted': 'Saatmata',
  'no connection when the run started': 'mängu alguses polnud ühendust',
  '?debug was on': '?debug oli sees',
  'it waited too long': 'tulemus ootas liiga kaua',
  'already sent from another tab': 'juba saadetud teiselt vahelehelt',
  'a new version is out, refresh the page': 'uus versioon on väljas, värskenda lehte',
  'the server refused it': 'server ei võtnud seda vastu',
  'Try the daily cave': 'Proovi päevakoobast',
  'Daily cave': 'Päevakoobas',
  'Run over': 'Mäng läbi',
  'NEW BEST +{n}': 'UUS REKORD +{n}',
  "You beat {name}'s {n}": 'Tegid ära! {name}: {n}',
  "Tied with {name}'s {n}": 'Viik! {name}: {n}',
  "{d} short of {name}'s {n}": 'Puudu {d} ({name}: {n})',
  'Play again': 'Mängi uuesti',
  Share: 'Jaga',
  Leaderboard: 'Edetabel',
  'Your name': 'Sinu nimi',
  "Name for today's board": 'Nimi tänasesse tabelisse',
  "Name for this week's board": 'Nimi nädala tabelisse',
  'Add a name to join the leaderboard': 'Lisa nimi, et edetabelisse pääseda',
  "Put {n} on today's board?": 'Kas paneme {n} tänasesse tabelisse?',
  'Put {n} on the board?': 'Kas paneme {n} edetabelisse?',
  // Leaderboard
  LEADERBOARD: 'EDETABEL',
  Board: 'Tabel',
  Close: 'Sulge',
  Today: 'Täna',
  'This week': 'See nädal',
  'All time': 'Läbi aegade',
  today: 'täna',
  'this week': 'sel nädalal',
  'all time': 'läbi aegade',
  Rename: 'Muuda nime',
  Save: 'Salvesta',
  'Your name is public, saved with a random player ID.': 'Nimi on avalik. Salvestame ka juhusliku ID.',
  'Saved.': 'Salvestatud.',
  'loading…': 'laen…',
  'Leaderboard unreachable. Your runs are kept and sent later.': 'Edetabeliga ei saa ühendust. Sinu tulemused jäävad alles ja saadetakse hiljem.',
  "No one has flown today's cave yet.": 'Tänases koopas pole veel keegi lennanud.',
  'No Endless runs this week yet.': 'Sel nädalal pole veel tulemusi.',
  'No Endless runs yet.': 'Siin pole veel tulemusi.',
  'Your first run takes #1.': 'Esimene tulemus toob kohe esikoha.',
  "Play today's cave": 'Mängi tänast koobast',
  'Play Endless': 'Mängi lõputut koobast',
  'Switch to Endless': 'Mängi lõputut koobast',
  'You · {rank} of {total}': 'Sina · {rank} koht',
  'That name is not allowed. Try another.': 'See nimi ei ole lubatud. Proovi teist.',
  'Not ranked: no leaderboard connection at start': 'Tabelisse ei läinud: alguses polnud ühendust',
  'Offline: score will be sent later': 'Ühendust pole: tulemus saadetakse hiljem',
  'Busy: score will be sent later': 'Hetkel on kiire: tulemus saadetakse hiljem',
  'Ticket expired: run not ranked': 'Mäng aegus: tulemus tabelisse ei läinud',
  'Already ranked from another tab': 'See mäng on juba teisest aknast tabelis',
  'New version out: refresh to rank': 'Uus versioon on väljas: värskenda lehte',
  '2–14 letters or numbers (space _ . - allowed). No insults or staff names.': '2–14 tähte või numbrit (lubatud ka tühik _ . -). Solvavad nimed ei sobi.',
  '2–24 letters or numbers (space _ . - allowed). No insults or staff names.': '2–24 tähte või numbrit (lubatud ka tühik _ . -). Solvavad nimed ei sobi.',
  // Groups, challenges, share
  'No connection. Try again in a moment.': 'Ühendust pole. Proovi hetke pärast uuesti.',
  'Too many tries. Wait a bit and try again.': 'Liiga palju katseid. Oota veidi ja proovi uuesti.',
  'This group is full.': 'See grupp on täis.',
  'Something went wrong. Try again.': 'Midagi läks valesti. Proovi uuesti.',
  Copy: 'Kopeeri',
  'Select + copy': 'Vali ja kopeeri',
  'Select all + copy': 'Vali kõik ja kopeeri',
  'Your name on the board': 'Sinu nimi tabelis',
  'This group no longer exists.': 'Seda gruppi enam pole.',
  'Join {name}?': 'Liitud grupiga {name}?',
  "A private board for today's cave. Players: {n} · played today: {p}.": 'Oma edetabel tänasele koopale. Mängijaid: {n} · täna mänginud: {p}.',
  "You'll leave {name}.": 'Lahkud grupist {name}.',
  Join: 'Liitu',
  'Not now': 'Mitte praegu',
  Show: 'Näita',
  Hide: 'Peida',
  'try {n}': '{n}. katse',
  '1 day': '1 päev',
  '{n} days': '{n} päeva',
  "Nobody has flown today's cave yet. Be first.": 'Tänases koopas pole veel keegi lennanud. Ole esimene.',
  'No points yet this week.': 'Sel nädalal veel punkte pole.',
  HIDDEN: 'PEIDETUD',
  ADMIN: 'HALDUR',
  'Group name': 'Grupi nimi',
  'Only people with the admin link can do this. Hide removes someone from this board.': 'Seda saab teha ainult halduri lingiga. „Peida“ eemaldab mängija sellest tabelist.',
  "today's cave": 'tänane koobas',
  '{a} of {b} played today': 'Täna mänginud: {a} / {b}',
  'You are not on this board.': 'Sind selles tabelis ei ole.',
  Invite: 'Kutsu',
  'Leave group': 'Lahku grupist',
  TODAY: 'TÄNA',
  'THIS WEEK · GROUP POINTS': 'SEE NÄDAL · GRUPI PUNKTID',
  "1 point for each day you play, +3 / +2 / +1 for the day's top three.": 'Iga mängitud päev annab 1 punkti, päeva kolm parimat saavad lisaks +3 / +2 / +1.',
  'Group not found': 'Gruppi ei leitud',
  "This group link doesn't work any more.": 'See grupi link enam ei tööta.',
  'Group board': 'Grupi tabel',
  'Leave {name}?': 'Kas lahkud grupist {name}?',
  'You left {name}.': 'Lahkusid grupist {name}.',
  'Admin link not valid.': 'Halduri link ei kehti.',
  'Your group board is ready. Share the invite link with your group.': 'Grupi tabel on valmis. Jaga kutselinki oma grupiga.',
  'Invite link (anyone with it can join)': 'Kutselink (sellega saab liituda igaüks)',
  'Admin link: keep it to yourself': 'Halduri link: hoia see endale',
  'Lets you rename the group and hide entries. Save it somewhere: it is shown only now.': 'Sellega saad muuta grupi nime ja peita tulemusi. Salvesta see kuhugi: seda näidatakse ainult praegu.',
  'Open board': 'Ava tabel',
  'Share invite': 'Jaga kutset',
  'Join {name} on Echo Pup: same cave for everyone today, one button, no sign-up.': 'Tule Echo Pupis gruppi {name}: täna on kõigil sama koobas, üks nupp, kontot pole vaja.',
  'Make a group board': 'Tee oma grupi tabel',
  "A private board for your gym, office, class or friends: today's cave ranked within the group, plus points for the week. Anyone with the invite link can join. No sign-up.": 'Oma edetabel trennile, kontorile, klassile või sõpradele: tänase koopa paremusjärjestus ja nädala punktid. Liituda saab kutselingiga, kontot pole vaja.',
  'e.g. Night Owls': 'nt Öökullid',
  Create: 'Loo grupp',
  "That challenge link is broken. Here is today's cave.": 'See väljakutse link ei tööta. Siin on tänane koobas.',
  "Could not load the challenge. Here is today's cave.": 'Väljakutset ei saanud laadida. Siin on tänane koobas.',
  "{name}'s {day} cave has closed. Try today's.": 'Koobas ({name}, {day}) on suletud. Proovi tänast.',
  "You beat {name}'s {n} ✓": '{name}: {n}. Tegid ära ✓',
  "Today's cave: {n}": 'Tänane koobas: {n}',
  'Endless: {n}': 'Lõputu: {n}',
  ' (#{i} of {n} in {name})': ' ({i}. koht {n} hulgas, {name})',
  'Beat me: {link}': 'Proovi mind üle lüüa: {link}',
  "I got out of today's cave!": 'Sain tänasest koopast välja!',
  'Your best today': 'Sinu tänane parim',
  'Fly a bat through the dark. One button.': 'Lenda nahkhiirega läbi pimeduse. Üks nupp.',
  'Send': 'Saada',
  'Home': 'Avalehele',
  'Copy link': 'Kopeeri link',
  'Save picture': 'Salvesta pilt',
  'Your score as a picture': 'Sinu tulemus pildina',
  'Your tree: 1 lamp': 'Sinu kuusk: 1 tuluke',
  'Your tree: {n} lamps': 'Sinu kuusk: {n} tulukest',
  'Your tree is finished!': 'Sinu kuusk on valmis!',
  '+1 lamp for flying': '+1 tuluke lennu eest',
  '+{n} lamps today': '+{n} tulukest täna',
  'Next cave and more lamps in {n} h': 'Uus koobas ja uued tulukesed {n} h pärast',
  'Last day of the tree': 'Kuuse viimane päev',
  'More lamps tomorrow': 'Homme saad uusi tulukesi',
  'My tree is finished. Light yours!': 'Minu kuusk on valmis. Süüta enda oma!',
  'My tree: 1 lamp. Light yours!': 'Minu kuusel on 1 tuluke. Süüta enda oma!',
  'My tree: {n} lamps. Light yours!': 'Minu kuusel on {n} tulukest. Süüta enda oma!',
  '{name} had {n}': '{name}: {n}',
  'Can you beat it?': 'Kas lööd üle?',
  'Copy this and send it to a friend:': 'Kopeeri see ja saada sõbrale:',
  '{name}: group board': '{name}: grupi tabel',
  'Join {name}': 'Liitu: {name}',
  'That group link does not work.': 'See grupi link ei tööta.',
} : {};

function pick(): 'en' | 'et' {
  if (!HAS_LANGS) return 'en';
  try {
    const saved = localStorage.getItem(KEY);
    if (saved === 'et' || saved === 'en') return saved;
  } catch {
    /* storage unavailable */
  }
  const link = new URLSearchParams(location.search).get('lang');
  if (link === 'et' || link === 'en') return link;
  return OFFER_ET && (navigator.languages?.[0] ?? navigator.language ?? '').toLowerCase().startsWith('et') ? 'et' : 'en';
}
export const LANG = pick();

/** The text in the player's language; {placeholders} are filled from vars. */
export function t(en: string, vars?: Record<string, string | number>): string {
  const s = LANG === 'et' ? ET[en] ?? en : en;
  return vars ? s.replace(/\{(\w+)\}/g, (all, k: string) => (k in vars ? String(vars[k]) : all)) : s;
}
/** Hours and minutes, e.g. "9h 17m". */
export const hm = (min: number, short = false) => (short && min < 60 ? t('{m}m', { m: min }) : t('{h}h {m}m', { h: Math.floor(min / 60), m: min % 60 }));
export const LOCALE = LANG === 'et' ? 'et-EE' : 'en-GB';
/** Links shared from an Estonian game open in Estonian (and get an Estonian preview, server/pages.ts). */
export const withLang = (url: string) => (LANG === 'et' ? `${url}${url.includes('?') ? '&' : '?'}lang=et` : url);

/** Translate the page's own markup (index.html) and set up the ET | EN button. */
/** A place on the board: 1st, 2nd, 3rd, 11th; Estonian "3.". */
export function nth(n: number) {
  if (LANG === 'et') return `${n}.`;
  const d = n % 100;
  return n + (d > 10 && d < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'));
}

export function translatePage() {
  document.documentElement.lang = LANG;
  const btn = document.getElementById('lang') as HTMLButtonElement | null;
  if (!HAS_LANGS || !btn || (!OFFER_ET && LANG === 'en')) return btn?.remove();
  btn.innerHTML = LANG === 'et' ? '<span class="short">EN</span><span class="long">English</span>' : '<span class="short">ET</span><span class="long">Eesti</span>';
  btn.setAttribute('aria-label', LANG === 'et' ? 'In English' : 'Eesti keeles');
  btn.addEventListener('pointerdown', (e) => e.stopPropagation());
  btn.addEventListener('click', () => {
    try {
      localStorage.setItem(KEY, LANG === 'et' ? 'en' : 'et');
    } catch {
      /* storage unavailable: the link below still switches it */
    }
    const url = new URL(location.href);
    url.searchParams.set('lang', LANG === 'et' ? 'en' : 'et');
    location.replace(url.href);
  });
  if (LANG === 'en') return;
  for (const root of Array.from(document.querySelectorAll('#home, #bottom, #dp, #lb, #hp, #ih'))) {
    const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    while (walk.nextNode()) {
      const n = walk.currentNode as Text;
      const k = n.data.trim();
      if (k) n.data = n.data.replace(k, t(k));
    }
    for (const el of Array.from(root.querySelectorAll('[placeholder], [aria-label], [title]')))
      for (const a of ['placeholder', 'aria-label', 'title']) if (el.hasAttribute(a)) el.setAttribute(a, t(el.getAttribute(a)!));
  }
}
