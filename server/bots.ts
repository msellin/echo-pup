// Finds scores made by a script and labels them (scores.bot = 1): listed last with a robot, no rank. Nothing is deleted.
// Runs every 5 minutes (wrangler.toml [triggers]); the same rules run when a score is submitted (server/api.ts).
// Two rules:
//  1. The play stats name a scripted run with the same score and length, from any player or connection.
//  2. The score came from a connection where scripted runs were played AND its taps have a machine's rhythm. Never one of
//     the two alone: families and gyms share a connection, and rhythm alone is no proof.
// Not caught: a script that sends no stats, from a connection not seen before. Look at the top by hand now and then.
import { BUILD_ID } from '../src/config';
import type { Db } from './api';

export interface Scripted { ip: string; score: number; durS: number; cause?: string | null; tapSum?: number | null }
export interface Candidate { board: string; player: string; score: number; ticks: number; taps: string; ip: string | null }

const MIN_SCORE = 500; // short runs often end alike, so a person on the same connection could match a scripted one
const WINDOW_MS = 26 * 3600_000;

/** Share of tap gaps that are whole tenths of a second (12 ticks). Hand-played runs: 4-29 %; the scripts seen: 32-67 %. */
export function tenths(taps: number[]): number {
  let n = 0;
  for (let i = 1; i < taps.length; i++) if ((taps[i] - taps[i - 1]) % 12 === 0) n++;
  return taps.length > 1 ? n / (taps.length - 1) : 0;
}

export function findBots(scripted: Scripted[], scores: Candidate[]): Candidate[] {
  const ips = new Set(scripted.map((s) => s.ip));
  return scores.filter((c) => {
    if (c.score < MIN_SCORE) return false;
    // Every run that gets out of a cave lasts equally long (speed follows distance), so there the length says nothing:
    // the taps must be the same ones (their steps added up). The number of taps is not enough: our own test bots matched by chance.
    const sameTaps = (s: Scripted) => s.cause !== 'escaped' || s.tapSum === (JSON.parse(c.taps) as { t: number[] }).t.reduce((a, t) => a + t, 0);
    if (scripted.some((s) => s.score === c.score && Math.abs(s.durS - c.ticks / 120) < 0.3 && sameTaps(s))) return true;
    if (!c.ip || !ips.has(c.ip)) return false;
    const t = (JSON.parse(c.taps) as { t: number[] }).t;
    return t.length >= 100 && tenths(t) >= 0.45;
  });
}

async function scriptedRuns(db: Db, since: number): Promise<Scripted[]> {
  const r = await db
    .prepare(
      `SELECT ip, json_extract(data, '$.score') AS score, json_extract(data, '$.durS') AS durS,
         json_extract(data, '$.deathCause') AS cause, json_extract(data, '$.tapSum') AS tapSum FROM runlog
       WHERE build = ? AND at > ? AND json_extract(data, '$.input') NOT IN ('touch', 'mouse', 'pen', 'keyboard', 'pointer') ORDER BY at DESC LIMIT 2000`,
    )
    .bind(BUILD_ID, since)
    .all<Scripted>();
  return r.results;
}

/** The same two rules for one run, when it is submitted. */
export async function isScript(db: Db, run: Candidate, now: number): Promise<boolean> {
  return run.score >= MIN_SCORE && findBots(await scriptedRuns(db, now - WINDOW_MS), [run]).length > 0;
}

export async function sweepBots(db: Db, now = Date.now()): Promise<Candidate[]> {
  const since = now - WINDOW_MS;
  const scripted = await scriptedRuns(db, since);
  if (!scripted.length) return [];
  const scores = await db
    .prepare(
      `SELECT s.board, s.player, s.score, s.ticks, s.taps, (SELECT i.ip FROM issued i WHERE i.used_by = s.player AND i.used_at = s.at LIMIT 1) AS ip
       FROM scores s WHERE s.at > ? AND s.bot = 0 AND s.score >= ? ORDER BY s.score DESC LIMIT 500`,
    )
    .bind(since, MIN_SCORE)
    .all<Candidate>();
  const bots = findBots(scripted, scores.results);
  for (const b of bots) await db.prepare('UPDATE scores SET bot = 1 WHERE board = ? AND player = ? AND score = ?').bind(b.board, b.player, b.score).run();
  if (bots.length) console.log(`labelled as scripts: ${bots.map((b) => `${b.board} ${b.score}`).join(', ')}`);
  return bots;
}
