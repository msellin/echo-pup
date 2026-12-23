// POST /api/error: an error in the game on a player's device (src/health.ts). Only counted per day; nothing about who.
import { utcDay } from '../src/boards';
import type { Db } from './api';

const MAX_KINDS_DAY = 200; // different errors kept per day: a flood of made-up ones cannot fill the database
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.slice(0, max) : '');

export async function saveError(db: Db, body: unknown, now: number): Promise<boolean> {
  const b = (body ?? {}) as Record<string, unknown>;
  const msg = text(b.msg, 160);
  if (!msg || !/^[\w.-]{1,20}$/.test(text(b.build, 20)) || !/^[a-z-]{1,12}$/.test(text(b.on, 12))) return false;
  const day = utcDay(now);
  const key = [day, b.build, b.on, msg, text(b.place, 160)];
  const r = await db.prepare('UPDATE errors SET n = n + 1 WHERE day = ? AND build = ? AND device = ? AND msg = ? AND place = ? RETURNING n').bind(...key).first<{ n: number }>();
  if (r) return true;
  await db.prepare('INSERT OR IGNORE INTO errors (day, build, device, msg, place, n) SELECT ?,?,?,?,?,1 WHERE (SELECT COUNT(*) FROM errors WHERE day = ?) < ?').bind(...key, day, MAX_KINDS_DAY).run();
  return true;
}
export const cleanErrors = (db: Db, now = Date.now()) => db.prepare('DELETE FROM errors WHERE day < ?').bind(utcDay(now - 30 * 864e5)).run();
