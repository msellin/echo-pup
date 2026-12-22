-- Pool of checked Daily caves (server/pool.ts). The rows come from `npm run pool` and are never committed.
-- Apply: wrangler d1 execute ping --local|--remote --file=server/migrations/0004_caves.sql
CREATE TABLE IF NOT EXISTS caves (
  seed      INTEGER PRIMARY KEY, -- unsigned 32-bit cave seed: secret until its day
  out_pct   INTEGER NOT NULL,    -- simulated players with a usual best of ~450 m who get out within 10 tries, %
  star2_pct INTEGER NOT NULL,    -- usual best 300-350 m: reach 350 m within 10 tries, %
  star1_pct INTEGER NOT NULL,    -- weakest quarter: reach 200 m within 10 tries, %
  quiet     INTEGER NOT NULL,    -- best simulated flying score over the first 500 m
  day       TEXT UNIQUE          -- the UTC day it was used on; NULL = not used yet
);
