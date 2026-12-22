// npm test: nickname rules, ISO week labels, group week points.
import { cleanGroupName, cleanName } from '../src/names';
import { weekDays, weekPoints } from '../server/groups';
import { isoWeek } from '../src/boards';
import { findBots, tenths } from '../server/bots';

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
// Group names: same rules, up to 24 characters.
check(cleanGroupName('Box 21 Tallinn Mornings') === 'Box 21 Tallinn Mornings', 'group name of 23 chars refused');
for (const bad of ['x'.repeat(25), 'Fuck Club', 'Official Staff', '<b>Gym</b>', 'a']) check(cleanGroupName(bad) === null, `bad group name allowed: ${bad}`);
// Week days: Monday .. today.
check(JSON.stringify(weekDays(Date.parse('2026-12-23T10:00:00Z'))) === '["2026-12-21","2026-12-22","2026-12-23"]', 'week days Mon..Wed');
check(weekDays(Date.parse('2026-12-21T00:00:01Z')).length === 1, 'Monday is day one');
// Week points: 1 per day played + 3/2/1 for the day's top three (ties: earlier score wins).
const row = (day: string, player: string, score: number, at = 0) => ({ board: `daily:${day}`, player, name: player, score, at });
const pts = weekPoints(
  [row('2026-12-21', 'a', 900), row('2026-12-21', 'b', 800), row('2026-12-21', 'c', 700), row('2026-12-21', 'd', 600), row('2026-12-22', 'd', 500, 2), row('2026-12-22', 'a', 500, 1), row('2026-12-20', 'z', 9999)],
  ['2026-12-21', '2026-12-22'],
);
const p = (k: string) => pts.get(k)?.points ?? 0;
check(p('a') === 4 + 4 && p('b') === 3 && p('c') === 2 && p('d') === 1 + 3 && !pts.has('z'), `week points: ${JSON.stringify([...pts])}`);
check(pts.get('a')?.days === 2, 'days played');
// Scores made by a script (server/bots.ts): each case differs from its neighbour in one thing.
const gaps = (g: (i: number) => number, n = 150) => JSON.stringify({ t: Array.from({ length: n }, (_, i) => i).reduce<number[]>((a, i) => [...a, (a[a.length - 1] ?? 0) + g(i)], []) });
const machine = gaps((i) => (i % 3 ? 84 : 91));
const hand = gaps((i) => 70 + ((i * 37) % 53));
check(tenths(JSON.parse(machine).t) > 0.6 && tenths(JSON.parse(hand).t) < 0.3, 'rhythm of the test data');
const bot1 = [{ ip: 'A', score: 8024, durS: 145.1 }];
const cand = (o: object) => ({ board: 'all', player: 'p', score: 9000, ticks: 20000, taps: machine, ip: 'A', ...o });
const caught = (o: object) => findBots(bot1, [cand(o)]).length === 1;
check(caught({ score: 8024, ticks: 17415, taps: hand, ip: 'B' }), 'same run under another name and connection');
check(caught({}), 'no stats, bot connection, machine rhythm');
check(!caught({ taps: hand }), 'person on the bot connection');
check(!caught({ ip: 'B' }) && !caught({ ip: null }), 'machine-like rhythm on another connection');
check(!caught({ score: 8024, ticks: 9000, taps: hand }), 'same score, other length');
check(!caught({ score: 400 }), 'small score');
console.log(`unit: names + weeks + group points + robots, ${fails} failures`);
process.exit(fails ? 1 : 0);
