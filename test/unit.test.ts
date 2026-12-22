// npm test: nickname rules and ISO week labels.
import { cleanName } from '../src/names';
import { isoWeek } from '../src/boards';

let fails = 0;
const check = (c: boolean, m: string) => {
  if (!c) {
    fails++;
    console.log('FAIL', m);
  }
};
for (const ok of ['Dickens', 'Hancock', 'Peacock', 'Grape', 'Scunthorpe', 'Cassidy', 'Bass Player', 'Max', 'Ana_Belén', 'Jürgen', 'Мария', 'Σοφία', 'O.Brien', 'x-wing 99', 'Spicer', 'Nazia', 'Nazir', 'Nigar', 'Fukuda', 'Iwanka', 'Dev', 'Rider 455', 'Tom 1515', 'प्रिया', 'राहुल', 'Ping Pong Pro', 'Søren', 'Łukasz', 'Straße', '山田太郎', 'さくら', 'Ελένη', 'Margus', 'Dickson', 'Analyn', 'Hoang'])
  check(cleanName(ok) === ok, `real name refused: ${ok}`);
for (const bad of ['fück', 'fvck', 'phuck', 'fuсk' /* Cyrillic с */, 'F U C K', 'fuuuuck', 'b1tch', 'a$$hole', 'Admin', 'ping', 'Moderator', '\u3164\u3164', 'a\u200Bb', 'dick', 'Big Dick', 'x', 'way too long name here', "O'Brien!", '<script>', 'ꜰᴜᴄᴋ', 'ɴɪɢɢᴇʀ', 'fսck', 'ƒuck', 'nlgger', 'BigDick', 'Big_Dick', 'EatShit', 'dicks', 'KKK', 'Admin1', 'PING Admin', 'Ping Official', 'Mod Team', 'Support Team', 'Echo Pup', 'n1gger', 'D.I.C.K', 'türa', 'vittu', 'kurwa', 'сука', 'Shit 99', 'a\u0301\u0302\u0303\u0304\u0305b'])
  check(cleanName(bad) === null, `bad name allowed: ${JSON.stringify(bad)}`);
const weeks: Record<string, string> = { '2026-12-22': '2026-W52', '2026-01-01': '2026-W01', '2025-12-29': '2026-W01', '2026-12-28': '2026-W53', '2027-01-04': '2027-W01', '2020-12-31': '2020-W53', '2024-12-30': '2025-W01' };
for (const [d, w] of Object.entries(weeks)) check(isoWeek(Date.parse(d + 'T12:00:00Z')) === w, `week of ${d}: ${isoWeek(Date.parse(d + 'T12:00:00Z'))} != ${w}`);
console.log(`unit: names + weeks, ${fails} failures`);
process.exit(fails ? 1 : 0);
