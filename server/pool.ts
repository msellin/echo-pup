// The pool of checked Daily caves (table `caves`, made by `npm run pool`, docs/sim-pool.md). A cave is tied to a day
// the first time anybody asks for that day, and never used again. Pass only the server's own UTC day (utcDay(now)),
// never a day from a request: asking for a day is what reveals its cave.
import type { Db } from './api';

/** A database without the table (migration not applied) counts as an empty pool; other errors are real. */
const noTable = <T>(fallback: T) => (e: unknown): T => {
  if (/no such table: (\w+\.)?caves/.test(String(e))) return fallback;
  throw e;
};

/** The day's cave, or null when there is none to give: the caller then uses serverDailySeed. */
export async function poolCave(db: Db, day: string): Promise<{ seed: number; quiet: number } | null> {
  const read = () => db.prepare('SELECT seed, quiet FROM caves WHERE day = ?').bind(day).first<{ seed: number; quiet: number }>();
  try {
    let row = await read();
    if (!row) {
      // One statement, so of two requests racing at midnight only the first assigns a cave; both then read it.
      await db
        .prepare(
          `UPDATE caves SET day = ? WHERE seed = (SELECT seed FROM caves WHERE day IS NULL ORDER BY random() LIMIT 1)
           AND NOT EXISTS (SELECT 1 FROM caves WHERE day = ?)`,
        )
        .bind(day, day)
        .run();
      row = await read();
    }
    return row ? { seed: row.seed >>> 0, quiet: row.quiet } : null;
  } catch (e) {
    return noTable(null)(e);
  }
}

/** Unused caves left (warn when under 30). */
export async function cavesLeft(db: Db): Promise<number> {
  try {
    return (await db.prepare('SELECT COUNT(*) AS n FROM caves WHERE day IS NULL').first<{ n: number }>())!.n;
  } catch (e) {
    return noTable(0)(e);
  }
}
