-- Way home: who got out of which cave, and each player's small flock (server/way.ts, dev/active/flock-plan.md).
-- Apply: wrangler d1 execute ping --local|--remote --file=server/migrations/0007_way.sql (idempotent; also in schema.sql).
CREATE TABLE IF NOT EXISTS way_runs (
  player TEXT    NOT NULL,
  seed   INTEGER NOT NULL, -- the cave; its number can change
  score  INTEGER NOT NULL, -- best score of a flight that got out, computed by the server
  ticks  INTEGER NOT NULL,
  taps   TEXT    NOT NULL, -- replay kept for audits
  at     INTEGER NOT NULL, -- when this score was made
  prev   INTEGER NOT NULL DEFAULT 0, -- the best before it
  PRIMARY KEY (player, seed)
);
CREATE INDEX IF NOT EXISTS way_runs_cave ON way_runs (seed, score);
CREATE TABLE IF NOT EXISTS way_players (
  player   TEXT PRIMARY KEY,
  tag      TEXT    NOT NULL, -- public tag (playerTag), used in challenge links
  name     TEXT,             -- NULL = "a bat with no name"
  no_name  INTEGER NOT NULL DEFAULT 0, -- 1: name taken away by us, a new one is not accepted
  top      INTEGER NOT NULL, -- highest cave number got out of on the own way (0: only as a guest)
  moved_at INTEGER NOT NULL, -- when top last grew
  seen     INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS way_players_top ON way_players (top, seen);
CREATE INDEX IF NOT EXISTS way_players_up ON way_players (top, seen DESC);
CREATE INDEX IF NOT EXISTS way_players_far ON way_players (top DESC, moved_at);
CREATE INDEX IF NOT EXISTS way_players_tag ON way_players (tag);
-- Friends by challenge link, one row each way. Group members are friends too (group_members).
CREATE TABLE IF NOT EXISTS way_friends (
  a  TEXT    NOT NULL,
  b  TEXT    NOT NULL,
  at INTEGER NOT NULL,
  PRIMARY KEY (a, b)
);
-- The strangers a player sees now: kept, so they become familiar.
CREATE TABLE IF NOT EXISTS way_flock (
  player TEXT NOT NULL,
  other  TEXT NOT NULL,
  PRIMARY KEY (player, other)
);
