// Nickname rules, shared by the game (checked before saving) and the server (checked again on every score).
// Goals: block slurs, obvious insults and staff impersonation, including look-alike spellings, without blocking
// real names like Dickens, Hancock, Spicer, Nazia, Fukuda or Dev ("Scunthorpe problem").
//
// How a name is read: split into words on space _ . - and camelCase ("BigDick" -> big, dick); each word folded to
// plain a-z (accents stripped, look-alike letters mapped, leetspeak digits inside a word mapped, trailing numbers
// dropped). Long slurs are blocked anywhere; short ones only as a whole word (or its plural).

// Look-alike letters, mapped to plain Latin for matching only. Small capitals, other alphabets, leetspeak.
const LOOKALIKE: Record<string, string> = {
  а: 'a', в: 'b', с: 'c', е: 'e', ё: 'e', н: 'h', і: 'i', ј: 'j', к: 'k', м: 'm', о: 'o', р: 'p', т: 't', у: 'y', х: 'x', ѕ: 's',
  α: 'a', β: 'b', ε: 'e', η: 'n', ι: 'i', κ: 'k', ν: 'v', ο: 'o', ρ: 'p', τ: 't', υ: 'u', χ: 'x',
  ս: 'u', օ: 'o', ո: 'n', հ: 'h', ց: 'g', զ: 'q',
  ᴀ: 'a', ʙ: 'b', ᴄ: 'c', ᴅ: 'd', ᴇ: 'e', ꜰ: 'f', ɢ: 'g', ʜ: 'h', ɪ: 'i', ᴊ: 'j', ᴋ: 'k', ʟ: 'l', ᴍ: 'm', ɴ: 'n', ᴏ: 'o',
  ᴘ: 'p', ǫ: 'q', ʀ: 'r', ꜱ: 's', ᴛ: 't', ᴜ: 'u', ᴠ: 'v', ᴡ: 'w', ʏ: 'y', ᴢ: 'z',
  ß: 'ss', æ: 'ae', œ: 'oe', ø: 'o', đ: 'd', ð: 'd', ł: 'l', þ: 'th', ı: 'i', ŋ: 'n', ħ: 'h', ŧ: 't', ƒ: 'f', ɩ: 'i',
};
const LEET: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b', '9': 'g' };

// Blocked anywhere inside the name (long or unambiguous enough that real names don't contain them).
const ANYWHERE = [
  'fuck', 'phuck', 'fvck', 'cunt', 'nigg', 'nlgg', 'faggot', 'fagot', 'whore', 'slut', 'bitch', 'biatch', 'asshole',
  'arsehole', 'bastard', 'hitler', 'retard', 'pussy', 'penis', 'vagina', 'motherf', 'shithead', 'dickhead', 'cocksuck',
  'jizz', 'rapist', 'paedo', 'tranny', 'bigdick', 'eatshit', 'nazis',
  // other languages (Estonian, Finnish, Polish, Russian, German, French, Spanish, Italian)
  'persevest', 'vittu', 'kurwa', 'blyat', 'pizd', 'scheiss', 'putain', 'mierda', 'cazzo', 'hijodeput',
];
// The same idea for names written in Cyrillic.
const ANYWHERE_RAW = ['хуй', 'пизд', 'бляд', 'блят', 'сука', 'ебат', 'ебан'];
// Blocked only as a whole word or its plural (these hide inside real names: Dickens, Spicer, Nazia, Fukuda, Iwanka).
const WHOLE = [
  'dick', 'cock', 'rape', 'fag', 'ass', 'arse', 'cum', 'sex', 'porn', 'anal', 'tit', 'tits', 'shit', 'nazi', 'kkk',
  'isis', 'hoe', 'spic', 'fuk', 'fuq', 'wank', 'wanker', 'kike', 'pedo', 'twat', 'chink', 'nig',
  'tura', 'perse', 'lits', 'sitt', 'pede', 'puta', 'hure', 'merde', 'huj',
];
// Real words that contain an anywhere-blocked string; removed before matching.
const ALLOW = ['scunthorpe', 'penistone', 'cockburn', 'hancock', 'peacock', 'woodcock', 'shitake', 'shiitake', 'assassin', 'cassidy', 'bassist', 'therapist', 'grapist'];
// Words that would let someone pose as staff or a portal, blocked as any word of the name ("Admin 1", "PING Admin").
const RESERVED = ['admin', 'administrator', 'moderator', 'mod', 'mods', 'staff', 'official', 'system', 'support', 'crazygames', 'poki', 'gamedev'];
// The game's own names: blocked as the whole name ("Ping", "Echo Pup"), fine inside a longer name.
const GAME = ['ping', 'echopup', 'darkchirp'];

const SCRIPTS: [string, RegExp][] = [
  ['latin', /\p{Script=Latin}/u], ['cyrillic', /\p{Script=Cyrillic}/u], ['greek', /\p{Script=Greek}/u],
  ['armenian', /\p{Script=Armenian}/u], ['georgian', /\p{Script=Georgian}/u], ['hebrew', /\p{Script=Hebrew}/u],
  ['arabic', /\p{Script=Arabic}/u], ['devanagari', /\p{Script=Devanagari}/u], ['bengali', /\p{Script=Bengali}/u],
  ['tamil', /\p{Script=Tamil}/u], ['telugu', /\p{Script=Telugu}/u], ['thai', /\p{Script=Thai}/u],
  ['hangul', /\p{Script=Hangul}/u], ['cjk', /[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u],
];
const scriptOf = (c: string) => SCRIPTS.find(([, r]) => r.test(c))?.[0] ?? 'other';

/** Fold one character to plain lowercase Latin for matching. */
function foldChar(c: string): string {
  const lc = c.toLowerCase();
  if (LOOKALIKE[lc] ?? LOOKALIKE[c]) return LOOKALIKE[lc] ?? LOOKALIKE[c];
  const base = c.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
  return [...base].map((x) => LOOKALIKE[x] ?? x).join('');
}
/** Fold one word: trailing digits dropped, digits between/before letters read as leetspeak. */
function foldWord(w: string): string {
  const core = w.replace(/\d+$/, '');
  return [...core].map((c) => (c in LEET ? LEET[c] : foldChar(c))).join('').replace(/[^a-z]/g, '');
}
/** Split a name into words: separators and camelCase ("BigDick" -> Big, Dick). */
export function words(n: string): string[] {
  return n
    .split(/[ _.\-]+/)
    .flatMap((w) => w.split(/(?<=\p{Ll})(?=\p{Lu})/u))
    .filter((w) => /\p{L}/u.test(w));
}
const squash = (s: string) => s.replace(/(.)\1{2,}/g, '$1$1'); // fuuuuck -> fuuck
const single = (s: string) => s.replace(/(.)\1+/g, '$1'); // fuuck -> fuck

/** Fold a whole name for matching (for tests and tools). */
export const fold = (n: string) => words(n).map(foldWord).join(' ');

/** A clean nickname, or null if not allowed. 2–14 (or `max`) visible characters: letters, digits, space, _ . - */
export function cleanName(raw: unknown, max = 14): string | null {
  if (typeof raw !== 'string') return null;
  const n = raw.normalize('NFKC').replace(/\s+/g, ' ').trim();
  if ([...n].length < 2 || [...n].length > max) return null;
  // Letters (with combining marks for scripts that need them: प्रिया), digits, space _ . -
  if (!/^[\p{L}\p{M}\p{N} _.\-]+$/u.test(n)) return null;
  if (/\p{M}{3,}/u.test(n)) return null; // stacked marks ("zalgo")
  if (/[\u115F\u1160\u3164\uFFA0\u200B-\u200D\u2060\uFEFF]/.test(n)) return null; // invisible letters
  if (!/\p{L}/u.test(n) || n.replace(/[ _.\-]/g, '').length < 2) return null;

  // One writing system only (Japanese may mix kanji and kana), so look-alike letters can't be slipped in.
  const scripts = new Set([...n].filter((c) => /\p{L}/u.test(c)).map(scriptOf));
  if (scripts.size > 1) return null;
  // Latin letters must have a plain a-z reading (refuses odd look-alikes we don't know, like ɖ).
  for (const c of n) if (/\p{Script=Latin}/u.test(c) && !/^[a-z]+$/.test(foldChar(c))) return null;

  const lower = n.toLowerCase();
  if (ANYWHERE_RAW.some((w) => lower.includes(w))) return null;

  const ws = words(n).map(foldWord).filter(Boolean);
  let joined = ws.join('');
  for (const a of ALLOW) joined = joined.split(a).join('');
  const sq = squash(joined);
  const one = single(joined);
  // Words with a double letter (nigg, jizz) are matched as written; others also after collapsing repeats (fuuuck).
  if (ANYWHERE.some((w) => sq.includes(w) || (single(w) === w && one.includes(w)))) return null;
  const isWhole = (t: string, w: string) => t === w || t === w + 's' || t === w + 'es';
  for (const t of ws) for (const v of new Set([t, squash(t), single(t)])) if (WHOLE.some((w) => isWhole(v, w))) return null;
  // Spelled out with separators ("d.i.c.k"): treat the joined letters as one word too.
  if (ws.length > 1 && ws.every((t) => t.length === 1) && WHOLE.some((w) => isWhole(joined, w))) return null;
  if (ws.some((t) => RESERVED.includes(t)) || RESERVED.includes(joined)) return null;
  if (GAME.includes(joined)) return null;
  return n;
}

/** Why a name was refused, for the player. */
export const nameHelp = '2–14 letters or numbers (space _ . - allowed). No insults or staff names.';

/** Group names ("Night Owls", "Box 21 Tallinn"): the same rules as nicknames, up to 24 characters. */
export const GROUP_NAME_MAX = 24;
export const cleanGroupName = (raw: unknown) => cleanName(raw, GROUP_NAME_MAX);
export const groupNameHelp = '2–24 letters or numbers (space _ . - allowed). No insults or staff names.';
