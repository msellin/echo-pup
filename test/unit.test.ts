// npm test: nickname rules, ISO week labels, group week points.
import { cleanError, deviceKind } from '../src/health';
import { cleanGroupName, cleanName } from '../src/names';
import { weekDays, weekPoints } from '../server/groups';
import { isoWeek } from '../src/boards';
import { findBots, tenths } from '../server/bots';
import { starsOut } from '../src/escape';
import { CAVES } from '../src/wayhome-caves';
import { addCaveRun, allHome, canSkip, caveLog, currentCave, homeMarks, homeTargets, nextCave, opened, skipCave, starTotal, started } from '../src/wayhome';
import { daylightM } from '../src/escape';
import { DayRow, dailyClosed, daysOfWeek, weekStandings } from '../server/points';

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
// Every run that gets out of a cave lasts equally long, so there a scripted match needs the very same taps too.
const out1 = [{ ip: 'A', score: 3100, durS: 41.7, cause: 'escaped', tapSum: (JSON.parse(hand) as { t: number[] }).t.reduce((a, t) => a + t, 0) }];
const outCand = cand({ score: 3100, ticks: 5004, taps: hand, ip: 'B' });
check(findBots(out1, [outCand]).length === 1, 'same escaped run under another name');
check(findBots([{ ...out1[0], tapSum: out1[0].tapSum + 1 }], [outCand]).length === 0, 'a person who got out with the same score as a script');
// Reports from players' devices (src/health.ts).
const UA = 'Mozilla/5.0 (Linux; Android 14; SM-S911B; wv) Chrome/140 Mobile Safari/537.36';
check(deviceKind(UA, 5) === 'android' && deviceKind(UA + ' [FB_IAB/FB4A;FBAV/500]', 5) === 'android-fb', 'device kind: android');
check(deviceKind('Mozilla/5.0 (Macintosh; Intel Mac OS X)', 5) === 'ios' && deviceKind('Mozilla/5.0 (Macintosh; Intel Mac OS X)', 0) === 'mac', 'device kind: iPad and Mac');
check(cleanError('at f (https://echopup.pages.dev/g/SECRET?x=1:12:34)\n next', 160) === 'at f (page:12:34) next', `link left in an error: ${cleanError('at f (https://echopup.pages.dev/g/SECRET?x=1:12:34)\n next', 160)}`);
check(!cleanError('failed: https://a.b/c/SECRET', 160).includes('SECRET'), 'link left in an error message');
// The week race (server/points.ts).
check(daysOfWeek('2026-W52').join() === '2026-12-21,2026-12-22,2026-12-23,2026-12-24,2026-12-25,2026-12-26,2026-12-27', `days of W52: ${daysOfWeek('2026-W52')}`);
check(daysOfWeek('2026-W01')[0] === '2025-12-29' && daysOfWeek('2026-W53')[6] === '2027-01-03', 'week days across years');
for (let t = Date.UTC(2025, 0, 1); t < Date.UTC(2029, 0, 1); t += 864e5) {
  const day = new Date(t).toISOString().slice(0, 10);
  if (!daysOfWeek(isoWeek(t)).includes(day)) check(false, `day ${day} not in its own week`);
}
// Midnight: a daily run is accepted until 00:15 UTC the next day.
const end = Date.parse('2026-12-23T00:00:00Z');
check(!dailyClosed('2026-12-22', end + 14 * 60_000) && !dailyClosed('2026-12-22', end - 1), 'closed too early');
check(dailyClosed('2026-12-22', end + 16 * 60_000), 'open too long');
const dayRow = (day: string, player: string, score: number, o: Partial<DayRow> = {}): DayRow => ({ board: `daily:${day}`, player, name: player, score, at: score, dev: `dev-${player}`, ...o });
const points = (rows: DayRow[]) => weekStandings(rows).map((r) => r.points);
const field = (n: number, day = '2026-12-21') => Array.from({ length: n }, (_, i) => dayRow(day, `p${String(i).padStart(2, '0')}`, 1000 - i));
check(points(field(1)).join() === '10', `alone: ${points(field(1))}`);
check(points(field(2)).join() === '14,10', `two: ${points(field(2))}`);
check(points(field(3)).join() === '18,14,10', `three: ${points(field(3))}`);
check(points(field(6)).join() === '30,25,22,18,14,10', `six: ${points(field(6))}`);
check(points(field(11)).join() === '30,25,22,20,18,16,14,13,12,11,10', `eleven: ${points(field(11))}`);
check(points(field(20)).slice(0, 12).join() === '30,25,22,20,18,16,14,13,12,11,10,10', `twenty: ${points(field(20))}`);
// Two names on one device: both get their 10, only the better one races or counts as beaten.
const shared = [dayRow('2026-12-21', 'a', 900), dayRow('2026-12-21', 'b', 800, { dev: 'dev-a' }), dayRow('2026-12-21', 'c', 700)];
check(weekStandings(shared).map((r) => `${r.name}:${r.points}`).join() === 'a:14,c:10,b:10', `shared device: ${JSON.stringify(weekStandings(shared))}`);
// No device id: 10 points, no bonus, but beaten by those above.
check(points([dayRow('2026-12-21', 'a', 900), dayRow('2026-12-21', 'b', 800, { dev: '' })]).join() === '14,10', 'row without a device under a racer');
check(points([dayRow('2026-12-21', 'a', 900, { dev: '' }), dayRow('2026-12-21', 'b', 800, { dev: '' })]).join() === '10,10', 'rows without a device');
// Six wins and a missed day beat seven second places (6 players a day).
const week: DayRow[] = [];
daysOfWeek('2026-W52').forEach((d, i) => {
  const others = ['c', 'd', 'e', 'f'].map((p, j) => dayRow(d, p, 100 - j));
  if (i < 6) week.push(dayRow(d, 'winner', 900), dayRow(d, 'second', 800), ...others);
  else week.push(dayRow(d, 'second', 800), ...others, dayRow(d, 'g', 900));
});
const st = weekStandings(week);
check(st[0].name === 'winner' && st[0].points === 180 && st[1].name === 'second' && st[1].points === 175, `six wins: ${JSON.stringify(st.slice(0, 2))}`);
check(st[0].days === 6 && st[1].days === 7, 'days played');
// Ties: equal points go to more wins, then more second places, then a shared place. A rename shows everywhere.
const tie = weekStandings([dayRow('2026-12-21', 'a', 500, { dev: '' }), dayRow('2026-12-22', 'b', 500, { dev: '' })]);
check(tie.map((r) => r.rank).join() === '1,1', `shared place: ${JSON.stringify(tie)}`);
const renamed = weekStandings([dayRow('2026-12-21', 'a', 500, { name: 'Old', at: 1 }), dayRow('2026-12-22', 'a', 400, { name: 'New', at: 2 })]);
check(renamed.length === 1 && renamed[0].name === 'New' && renamed[0].points === 20, `rename: ${JSON.stringify(renamed)}`);
// A robot labelled late is filtered out by the query (bot = 0): without its row the others move up.
check(points(field(3).slice(1)).join() === '14,10', 'after a robot is labelled');
// Way home: star targets and progress (src/wayhome.ts), first the two real caves with their own crown, then 30 made-up caves.
check(homeTargets(CAVES[0]).join() === '150,240,320,380' && homeTargets(CAVES[1]).join() === '160,260,350,400', `caves 1 and 2: ${homeTargets(CAVES[0])} ${homeTargets(CAVES[1])}`);
CAVES.splice(0, CAVES.length, ...Array.from({ length: 30 }, (_, i) => ({ seed: i, m: i < 5 ? 250 : 500, best: i < 5 ? 1250 : 2050 })));
check(homeTargets(CAVES[0]).join() === '350,650,900,1150', `short cave targets: ${homeTargets(CAVES[0])}`);
check(homeTargets({ seed: 99, m: 500, best: 2050 }).join() === '660,1120,1510,1900', `500 m targets: ${homeTargets({ seed: 99, m: 500, best: 2050 })}`);
const three = homeTargets(CAVES[0]).slice(0, 3);
check([[false, 2000], [true, 349], [true, 350], [true, 649], [true, 650], [true, 899], [true, 900]].map(([o, s]) => starsOut(o as boolean, s as number, three)).join() === '0,0,1,1,2,2,3', 'way home stars');
const marks = [120, 349, 350, 600, 700, 1000, 1200].map((m) => homeMarks(m).join('+')).join();
check(marks === ',,175,300,233+467,250+500+750,240+480+720+960', `checkpoints of a cave: ${marks}`);
check([120, 199, 200, 1200].map(daylightM).join() === '40,40,80,80', 'daylight of a cave');
const crashes = (n: number, k: number) => { for (let i = 0; i < k; i++) addCaveRun(n, { m: 100, score: 900, escaped: false }); };
const win = (n: number, score = 300) => addCaveRun(n, { m: CAVES[n - 1].m, score, escaped: true });
check(!started() && currentCave() === 1 && opened(1) && !opened(2), 'a new player');
crashes(1, 9);
check(started() && !canSkip(1) && caveLog(1).stars === 0 && caveLog(1).score === 0, 'nine crashes: no skip, no stars, no score');
crashes(1, 1);
check(canSkip(1), 'skip after ten');
win(1, 1100);
check(!canSkip(1) && opened(2) && currentCave() === 2 && nextCave(1) === 2 && caveLog(1).stars === 3, 'out opens the next');
win(1, 300);
check(caveLog(1).score === 1100 && caveLog(1).stars === 3, 'the best stays');
{
  // A best saved without a star, before the first target was lowered: it has the star now, and earned stars stay.
  const c = CAVES[1];
  const best = c.best;
  win(2, 300); // first target 350
  const before = caveLog(2).stars;
  c.best = 650; // first target 290
  const after = caveLog(2).stars;
  c.best = best;
  check(before === 0 && after === 1, `a lowered target gives its star: ${before} -> ${after}`);
}
for (const n of [2, 3, 4, 5]) win(n);
crashes(6, 10);
skipCave(6);
check(opened(7) && currentCave() === 7 && !caveLog(6).out, 'a skip opens the next, the cave stays dark');
for (let n = 7; n <= 29; n++) win(n);
crashes(30, 20);
check(!canSkip(30), 'never in the last cave');
win(30);
check(!allHome() && currentCave() === 6 && nextCave(30) === 6, 'the ending waits for the dark cave');
win(6);
check(allHome() && nextCave(6) === 0 && currentCave() === 2 && starTotal() === 3, `all home: ${currentCave()} ${starTotal()}`);
// Stars belong to the cave: cave 3 moves to 12, a new one takes number 3.
const [moved] = CAVES.splice(2, 1);
CAVES.splice(11, 0, moved);
CAVES.splice(2, 0, { seed: 99, m: 300, best: 1200 });
check(caveLog(13).out && !caveLog(3).out && caveLog(3).stars === 0 && opened(3) && opened(4) && opened(30), 'a swapped cave');
console.log(`unit: names + weeks + group points + week race + robots + way home, ${fails} failures`);
process.exit(fails ? 1 : 0);
