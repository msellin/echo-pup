// Daily limits per connection, against a loop that starts games all day (owner 2026-12-23: a friend tried).
// The per-minute limits in wrangler.toml stop bursts; these stop a slow flood from filling the database. Over the limit
// nothing is written. Far above a gym on one Wi-Fi: the busiest connection so far asked for 380 tickets in all.
import { utcDay } from '../src/boards';
import type { Db } from './api';

export const DAILY = { ticket: 3000, visit: 1000, error: 50, way: 2000, waynew: 200, friend: 20 };

/** Count one action; false when this connection has used up its day. */
export async function spend(db: Db, ip: string, kind: keyof typeof DAILY, now: number): Promise<boolean> {
  const day = utcDay(now);
  const row = await db.prepare('SELECT n FROM quota WHERE day = ? AND ip = ? AND kind = ?').bind(day, ip, kind).first<{ n: number }>();
  if ((row?.n ?? 0) >= DAILY[kind]) return false;
  await db.prepare('INSERT INTO quota (day, ip, kind, n) VALUES (?,?,?,1) ON CONFLICT (day, ip, kind) DO UPDATE SET n = n + 1').bind(day, ip, kind).run();
  return true;
}
export const cleanQuota = (db: Db, now = Date.now()) => db.prepare('DELETE FROM quota WHERE day < ?').bind(utcDay(now)).run();
