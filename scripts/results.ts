// npm run results [-- --local] [-- --build proto-5]: playtest report from the anonymous run stats on the server.
// Per player and overall, against the playtest gates in docs/product.md (G2 restart, G3 fair deaths, G4 silence, G5 keeps playing).
import { execFileSync } from 'node:child_process';
import type { RunLog } from '../src/stats';
import { BUILD_ID } from '../src/config';

const local = process.argv.includes('--local');
const bi = process.argv.indexOf('--build');
const build = bi > 0 ? process.argv[bi + 1] : BUILD_ID;
if (!/^[\w.-]{1,20}$/.test(build)) throw new Error('bad --build');
const out = execFileSync(
  'npx',
  ['wrangler', 'd1', 'execute', 'ping', local ? '--local' : '--remote', '--json', '--command',
    `SELECT player, name, session, run, at, data FROM runlog WHERE build = '${build}' AND coalesce(json_extract(data,'$.mode'),'') <> 'home' ORDER BY player, at, run`],
  { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
);
const rows = (JSON.parse(out)[0].results as { player: string; name: string | null; at: number; data: string }[]).map((r) => ({ ...r, log: JSON.parse(r.data) as RunLog }));
const med = (a: number[]) => (a.length ? [...a].sort((x, y) => x - y)[Math.floor(a.length / 2)] : NaN);
const f1 = (n: number) => (Number.isFinite(n) ? n.toFixed(1) : '–');
const byPlayer = new Map<string, typeof rows>();
for (const r of rows) byPlayer.set(r.player, [...(byPlayer.get(r.player) ?? []), r]);

console.log(`PING playtest report, build ${build}: ${byPlayer.size} players, ${rows.length} runs\n`);
console.log('player          runs  play  best  surv 1st3→last3  avgMult 1st3→last3  restarted  fair deaths');
let g2 = 0, g4n = 0, g4 = 0, g5 = 0, fair = 0, deaths = 0;
for (const [p, rs] of byPlayer) {
  const logs = rs.map((r) => r.log);
  const play = logs.reduce((s, l) => s + l.durS, 0);
  const first = logs.slice(0, 3), last = logs.length >= 8 ? logs.slice(-3) : [];
  const am = (ls: RunLog[]) => med(ls.map((l) => l.avgMult ?? 1));
  const restarted = logs.length > 1;
  const crashes = logs.filter((l) => l.deathCause !== 'escaped'); // getting out is no death
  const seen = crashes.filter((l) => l.fatalWall !== 'never').length;
  if (restarted) g2++;
  if (logs.length >= 8 || play >= 180) g5++;
  if (last.length) { g4n++; if (am(last) >= am(first) * 1.15) g4++; }
  fair += seen; deaths += crashes.length;
  const label = (rs.find((r) => r.name)?.name ?? '#' + p.slice(0, 6)).padEnd(14).slice(0, 14);
  console.log(`${label}  ${String(logs.length).padStart(4)}  ${(Math.round(play) + 's').padStart(5)}  ${String(Math.max(...logs.map((l) => l.score))).padStart(4)}  ${f1(med(first.map((l) => l.durS))).padStart(6)} → ${f1(med(last.map((l) => l.durS))).padEnd(6)}  ${am(first).toFixed(2).padStart(7)} → ${(last.length ? am(last).toFixed(2) : '–').padEnd(8)}  ${restarted ? 'yes' : 'no '}        ${seen}/${crashes.length}`);
}
const n = byPlayer.size;
console.log(`
Gates (docs/product.md; G1 and G3's "self-blamed" part need watching people, not data):
G2 restarted after first death: ${g2}/${n} (pass: 6 of 10)
G3 deaths to walls they had seen: ${deaths ? Math.round((fair / deaths) * 100) : 0}% (proxy; pass: 70%)
G4 avg multiplier last 3 ≥ 15% above first 3: ${g4}/${g4n} players with 8+ runs (pass: half)
G5 kept playing (8+ runs or 3+ min): ${g5}/${n} (pass: 5 of 10)
Quit right after a run (no retry): ${rows.filter((r) => r.log.restartDelayMs === null).length} runs; median retry delay ${f1(med(rows.map((r) => r.log.restartDelayMs).filter((x): x is number => x !== null)) / 1000)} s`);

// Beginners (docs/roadmap.md §1): players whose very first run is in this build.
const fresh = [...byPlayer.values()].filter((rs) => rs.some((r) => r.log.run === 1)).map((rs) => [...rs].sort((a, b) => a.log.run - b.log.run));
const day = (r: { log: RunLog }) => r.log.start.slice(0, 10);
const visits = [...byPlayer.values()].flatMap((rs) => [...new Set(rs.map((r) => r.log.session))].map((s) => rs.filter((r) => r.log.session === s).reduce((a, r) => a + r.log.durS, 0)));
const share = (k: number, all: number) => `${k}/${all}${all ? ` (${Math.round((100 * k) / all)}%)` : ''}`;
console.log(`
New players: ${fresh.length}
  past the first rock within 5 runs: ${share(fresh.filter((rs) => rs.slice(0, 5).some((r) => r.log.rock)).length, fresh.length)} (goal: 60%)
  runs in the first visit, median: ${f1(med(fresh.map((rs) => rs.filter((r) => r.log.session === rs[0].log.session).length)))}
  touched a soft wall in the first run: ${share(fresh.filter((rs) => (rs[0].log.bumps ?? 0) > 0).length, fresh.length)}
  taps per second in the first run, median: ${med(fresh.map((rs) => rs[0].log.pps)).toFixed(2)}
  played again on a later day: ${share(fresh.filter((rs) => rs.some((r) => day(r) > day(rs[0]))).length, fresh.length)}
Visits with over 1 minute of play: ${share(visits.filter((v) => v > 60).length, visits.length)}
Home-screen app: played from the icon by ${share([...byPlayer.values()].filter((rs) => rs.some((r) => r.log.home === 'open')).length, byPlayer.size)} players; added but played in the browser: ${[...byPlayer.values()].filter((rs) => rs.some((r) => r.log.home === 'added') && !rs.some((r) => r.log.home === 'open')).length} (an iPhone counts as a new player when opened from the icon)`);

try {
  const v = execFileSync('npx', ['wrangler', 'd1', 'execute', 'ping', local ? '--local' : '--remote', '--json', '--command', 'SELECT day, n, ran FROM visits ORDER BY day DESC LIMIT 14'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  const days = JSON.parse(v)[0].results as { day: string; n: number; ran: number }[];
  console.log('\nPage visits, last 14 days (without a run = visits - with a run):');
  for (const d of days) console.log(`  ${d.day}  visits ${d.n}, with a run ${d.ran}, without ${share(Math.max(0, d.n - d.ran), d.n)}`);
} catch {
  console.log('\nPage visits: no counter in this database yet.');
}

// The number docs/leaderboard-plan.md is judged by: who plays again on a later day, counted per device (else per player).
const byDevice = new Map<string, Set<string>>();
for (const r of rows) byDevice.set(r.log.dev ?? r.player, (byDevice.get(r.log.dev ?? r.player) ?? new Set()).add(day(r)));
console.log(`Devices that played on more than one day: ${share([...byDevice.values()].filter((d) => d.size > 1).length, byDevice.size)}`);

const scripted = rows.filter((r) => !['touch', 'mouse', 'pen', 'keyboard', 'pointer'].includes(r.log.input));
if (scripted.length) console.log(`Played by a script (counted above): ${scripted.length} runs by ${[...new Set(scripted.map((r) => r.name ?? '#' + r.player.slice(0, 6)))].join(', ')}`);

// Playtest variants (src/variant.ts): per tagline and per look, how many players came back for more.
// Small groups: read these as hints until each group has 10+ players.
for (const [label, key, names] of [
  ['Tagline', 'tagline', ['Ping to see. The dark comes back.', 'Stay silent. Fly blind.', 'The less you tap, the more you score.']],
  ['Look', 'look', null],
] as const) {
  const groups = new Map<string, RunLog[][]>();
  for (const rs of byPlayer.values()) {
    const v = (rs[0].log as unknown as Record<string, unknown>)[key];
    const name = v === undefined ? '(before variants)' : names ? (names[v as number] ?? String(v)) : String(v);
    groups.set(name, [...(groups.get(name) ?? []), rs.map((r) => r.log)]);
  }
  console.log(`\n${label}: players | restarted | median runs | median play | kept playing (8+ runs or 3+ min)`);
  for (const [name, ps] of groups) {
    const plays = ps.map((ls) => ls.reduce((s, l) => s + l.durS, 0));
    console.log(`  ${name.padEnd(40)} ${String(ps.length).padStart(3)} | ${ps.filter((ls) => ls.length > 1).length}/${ps.length} | ${med(ps.map((ls) => ls.length))} | ${Math.round(med(plays))}s | ${ps.filter((ls, i) => ls.length >= 8 || plays[i] >= 180).length}/${ps.length}`);
  }
}
