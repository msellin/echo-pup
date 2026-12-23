-- Apply before deploying: wrangler d1 execute ping --local|--remote --file=server/migrations/0005_quota.sql
-- How much one connection has done today (server/quota.ts). Old days are deleted by the 5-minute job.
CREATE TABLE IF NOT EXISTS quota (
  day  TEXT NOT NULL,
  ip   TEXT NOT NULL, -- the same scrambled code as in issued
  kind TEXT NOT NULL, -- ticket | visit
  n    INTEGER NOT NULL,
  PRIMARY KEY (day, ip, kind)
);
