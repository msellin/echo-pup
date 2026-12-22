// Nickname rules, shared by the game (checked before saving) and the server (checked again on every score).
// Goals: block slurs and obvious insults including look-alike spellings, without blocking real names
// like Dickens, Hancock, Peacock or Grape ("Scunthorpe problem").

// Look-alike letters from other alphabets and leetspeak, mapped to plain Latin for matching only.
const LOOKALIKE: Record<string, string> = {
  а: 'a', в: 'b', с: 'c', е: 'e', ё: 'e', н: 'h', і: 'i', ј: 'j', к: 'k', м: 'm', о: 'o', р: 'p', т: 't', у: 'y', х: 'x', ѕ: 's',
  α: 'a', β: 'b', ε: 'e', η: 'n', ι: 'i', κ: 'k', ν: 'v', ο: 'o', ρ: 'p', τ: 't', υ: 'u', χ: 'x',
  '0': 'o', '1': 'i', '!': 'i', '|': 'i', '3': 'e', '4': 'a', '@': 'a', '5': 's', '$': 's', '7': 't', '8': 'b', '9': 'g',
};
// Blocked anywhere inside the name (long or unambiguous enough that real names don't contain them).
const ANYWHERE = [
  'fuck', 'fuk', 'fuq', 'phuck', 'phuk', 'fvck', 'cunt', 'nigg', 'nigga', 'faggot', 'fagot', 'whore', 'slut', 'bitch',
  'biatch', 'asshole', 'arsehole', 'bastard', 'hitler', 'nazi', 'retard', 'kike', 'pussy', 'penis', 'vagina', 'motherf',
  'shithead', 'dickhead', 'cocksuck', 'jizz', 'rapist', 'pedo', 'paedo', 'wank', 'twat', 'spic', 'chink', 'tranny',
];
// Blocked only as a whole word (these hide inside real words: Dickens, Hancock, Grape, Scunthorpe, Cassidy).
const WHOLE = ['dick', 'cock', 'rape', 'fag', 'ass', 'arse', 'cum', 'sex', 'porn', 'anal', 'tits', 'shit', 'nazi', 'kkk', 'isis', 'hoe'];
// Real words that contain a blocked string (the "Scunthorpe problem"); removed before matching.
const ALLOW = ['scunthorpe', 'penistone', 'cockburn', 'hancock', 'peacock', 'woodcock', 'shitake', 'shiitake', 'assassin', 'cassidy', 'bassist', 'therapist', 'grapist'];
// Names that would let someone pose as staff or the game itself.
const RESERVED = ['admin', 'administrator', 'moderator', 'mod', 'staff', 'official', 'system', 'ping', 'crazygames', 'support', 'dev', 'developer'];

/** Fold a name to plain lowercase Latin letters for matching: strips accents, maps look-alikes. Keeps spaces as word breaks. */
export function fold(n: string): string {
  return n
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '') // accents: fück -> fuck
    .toLowerCase()
    .split('')
    .map((c) => LOOKALIKE[c] ?? c)
    .join('')
    .replace(/[^a-z ]+/g, '')
    .replace(/(.)\1{2,}/g, '$1$1'); // fuuuuck -> fuuck
}

/** A clean nickname, or null if not allowed. 2–14 visible characters: letters, digits, space, _ . - */
export function cleanName(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const n = raw.normalize('NFKC').replace(/\s+/g, ' ').trim();
  if (n.length < 2 || n.length > 14) return null;
  if (!/^[\p{L}\p{N} _.\-]+$/u.test(n)) return null;
  // Invisible or blank-looking letters (Hangul filler, zero-width, etc.).
  if (/[\u115F\u1160\u3164\uFFA0\u200B-\u200D\u2060\uFEFF]/.test(n)) return null;
  if (n.replace(/[ _.\-]/g, '').length < 2) return null;
  // One writing system only, so look-alike letters can't be mixed in (Latin + Cyrillic + Greek).
  const scripts = [/\p{Script=Latin}/u, /\p{Script=Cyrillic}/u, /\p{Script=Greek}/u].filter((r) => r.test(n)).length;
  if (scripts > 1) return null;

  const folded = fold(n);
  let squashed = folded.replace(/ /g, '');
  for (const a of ALLOW) squashed = squashed.split(a).join('');
  const single = squashed.replace(/(.)\1+/g, '$1'); // fuuuuck -> fuck
  const collapse = (w: string) => w.replace(/(.)\1+/g, '$1');
  const words = folded.split(' ').filter(Boolean);
  if (ANYWHERE.some((w) => squashed.includes(w) || (collapse(w).length >= 4 && single.includes(collapse(w))))) return null;
  if (words.some((w) => WHOLE.includes(w)) || WHOLE.includes(squashed)) return null;
  if (RESERVED.includes(squashed)) return null;
  return n;
}

/** Why a name was refused, for the player. */
export const nameHelp = '2–14 letters or numbers (space _ . - allowed). No insults or staff names.';
