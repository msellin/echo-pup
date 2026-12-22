// Estonian for our own site (owner 2026-12-22). Texts are keyed by their English original, so English needs no table and
// a missing translation falls back to English. Portal builds are English only: __PORTAL__ is fixed at build time and the
// whole table is dropped from them. Language: the player's own choice, else ?lang= in the link, else the browser's.
declare const __PORTAL__: string;

export const HAS_LANGS = __PORTAL__ === '';
const KEY = 'ping.lang';

const ET: Record<string, string> = __PORTAL__ === '' ? {
  'Tuned with ?debug, not ranked': 'Muudetud seadetega (?debug), tabelisse ei lähe',
  // Title and run
  'Ping to see. The dark comes back.': 'Kaja näitab teed. Siis on jälle pime.',
  'Tap to fly. Ping to see.': 'Puuduta ja lenda. Kaja näitab teed.',
  'The less you tap, the more you score.': 'Mida vähem puudutad, seda rohkem punkte.',
  'TAP TO PLAY': 'PUUDUTA JA MÄNGI',
  'Tap anywhere on the screen': 'Puuduta ekraani ükskõik kus',
  // How to play
  'How to play': 'Kuidas mängida?',
  'Tap anywhere on the screen.': 'Puuduta ekraani ükskõik kus.',
  "The bat flies up. When you don't tap, it sinks.": 'Nahkhiir lendab üles. Kui sa ei puuduta, vajub ta alla.',
  'Each tap lights up the cave.': 'Iga puudutus valgustab koobast.',
  'The lines are the cave walls. Then it goes dark again.': 'Jooned on koopa seinad. Siis läheb jälle pimedaks.',
  "Don't hit the walls or the rocks.": 'Ära lenda vastu seinu ega kive.',
  'The less you tap, the more points you get.': 'Mida vähem puudutad, seda rohkem punkte saad.',
  'Got it': 'Selge',
  'TAP TO GO': 'PUUDUTA JA LENDA',
  'TAP TO FLY UP': 'PUUDUTA, ET TÕUSTA',
  'EASY — LET IT FALL': 'RAHU — LASE VAJUDA',
  'GETTING RANKED CAVE…': 'KOOBAS AVANEB…',
  'PAUSED · TAP TO RESUME': 'PAUS · PUUDUTA, ET JÄTKATA',
  '↻ Turn your screen sideways to see further ahead': '↻ Keera ekraan külili, siis näed kaugemale',
  'New cave in {t}': 'Uue koopani {t}',
  '{h}h {m}m': '{h} t {m} min',
  '{m}m': '{m} min',
  'DAILY {d}': 'PÄEVAKOOBAS {d}',
  'BEST {n}': 'REKORD {n}',
  'NEW BEST': 'UUS REKORD',
  'BEST {n} · {d} TO GO': 'REKORD {n} · PUUDU {d}',
  Endless: 'Lõputu',
  Daily: 'Päevakoobas',
  'Game mode': 'Mänguviis',
  'Anonymous play stats are sent to help improve the game': 'Mängu parandamiseks saadetakse anonüümset mängustatistikat',
  'Sound off (tap to turn on)': 'Heli väljas (puuduta, et sisse lülitada)',
  'Sound on (tap to mute)': 'Heli sees (puuduta, et vaigistada)',
  'Copy my results': 'Kopeeri tulemused',
  'Copied ✓': 'Kopeeritud ✓',
  'Copy failed': 'Ei õnnestunud',
  // Death panel
  'Run over': 'Mäng läbi',
  'HIT A ROCK': 'VASTU KIVI',
  'TOO HIGH': 'LIIGA KÕRGEL',
  'TOO LOW': 'LIIGA MADALAL',
  'NEW BEST +{n}': 'UUS REKORD +{n}',
  'LONGEST SILENCE': 'PIKIM VAIKUS',
  'NEW CAVE IN': 'UUE KOOPANI',
  "You beat {name}'s {n}": 'Tegid ära! {name}: {n}',
  "Tied with {name}'s {n}": 'Viik! {name}: {n}',
  "{d} short of {name}'s {n}": 'Puudu {d} ({name}: {n})',
  'Old best {n}': 'Vana rekord {n}',
  '{n} short of your best': 'Rekordist jäi puudu {n}',
  'Best {n}': 'Rekord {n}',
  'Play again': 'Mängi uuesti',
  Share: 'Jaga',
  Leaderboard: 'Edetabel',
  'Your name': 'Sinu nimi',
  'Your name for the leaderboard': 'Sinu nimi edetabelis',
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
  "Today's cave · new cave in {t}": 'Tänane koobas · uue koopani {t}',
  'Endless · best run this week': 'Lõputu · nädala parimad',
  'Endless · best run ever': 'Lõputu · läbi aegade parimad',
  Rename: 'Muuda nime',
  'Add name': 'Lisa nimi',
  Save: 'Salvesta',
  'Saved with your score: this name and a random player ID.': 'Koos tulemusega salvestatakse see nimi ja juhuslik mängija ID.',
  'Saved.': 'Salvestatud.',
  'Your best today: {n} — add a name to rank': 'Sinu tänane parim: {n}. Lisa nimi, et tabelisse pääseda',
  'Your best: {n} — add a name to rank': 'Sinu parim: {n}. Lisa nimi, et tabelisse pääseda',
  'Add a name to put your runs on the board': 'Lisa nimi, et sinu tulemused tabelisse jõuaksid',
  'loading…': 'laen…',
  'Leaderboard unreachable. Your runs are kept and sent later.': 'Edetabeliga ei saa ühendust. Sinu tulemused jäävad alles ja saadetakse hiljem.',
  "No one has flown today's cave yet.": 'Tänases koopas pole veel keegi lennanud.',
  'No Endless runs this week yet.': 'Sel nädalal pole veel ühtegi lõputu mängu tulemust.',
  'No Endless runs yet.': 'Lõputus mängus pole veel ühtegi tulemust.',
  'Add a name and your {n} takes #1.': 'Lisa nimi ja {n} punktiga oled esimene.',
  'Your first run takes #1.': 'Esimene tulemus toob kohe esikoha.',
  "Play today's cave": 'Mängi tänast koobast',
  'Play Endless': 'Mängi lõputut',
  'You · {rank} of {total}': 'Sina · {rank} / {total}',
  'You · no run on this board yet': 'Sina · siin veel tulemust pole',
  'That name is not allowed. Try another.': 'See nimi ei ole lubatud. Proovi teist.',
  'Add a name in 🏆 today to get ranked': 'Lisa täna 🏆 alt nimi, et tabelisse pääseda',
  'Not ranked: no leaderboard connection at start': 'Tabelisse ei läinud: alguses polnud ühendust',
  'Offline: score will be sent later': 'Ühendust pole: tulemus saadetakse hiljem',
  'Busy: score will be sent later': 'Hetkel on kiire: tulemus saadetakse hiljem',
  'Ticket expired: run not ranked': 'Mäng aegus: tulemus tabelisse ei läinud',
  'Already ranked from another tab': 'See mäng on juba teisest aknast tabelis',
  'New version out: refresh to rank': 'Uus versioon on väljas: värskenda lehte',
  'Name not allowed: pick another in 🏆': 'Nimi pole lubatud: vali 🏆 alt teine',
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
  'THIS WEEK · POINTS': 'SEE NÄDAL · PUNKTID',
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
  "Beat {name}'s {n}": 'Löö üle: {name} {n}',
  "Today's cave: {n}": 'Tänane koobas: {n}',
  'Endless: {n}': 'Lõputu: {n}',
  ' (#{i} of {n} in {name})': ' ({i}. koht {n} hulgas, {name})',
  'Beat me: {link}': 'Proovi mind üle lüüa: {link}',
  'Can you beat it?': 'Kas lööd üle?',
  'Copy this and send it to a friend:': 'Kopeeri see ja saada sõbrale:',
  '{name}: group board': '{name}: grupi tabel',
  'Join {name}': 'Liitu: {name}',
  'Make a group board (gym, office, friends)': 'Tee grupi tabel (trenn, töö, sõbrad)',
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
  return (navigator.languages?.[0] ?? navigator.language ?? '').toLowerCase().startsWith('et') ? 'et' : 'en';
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
export function translatePage() {
  document.documentElement.lang = LANG;
  const btn = document.getElementById('lang') as HTMLButtonElement | null;
  if (!HAS_LANGS || !btn) return btn?.remove();
  btn.textContent = LANG === 'et' ? 'EN' : 'ET';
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
  for (const root of Array.from(document.querySelectorAll('#bottom, #dp, #lb, #hp'))) {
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
