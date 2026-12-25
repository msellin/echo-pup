-- Best score per player per board. board = 'daily:YYYY-MM-DD' | 'week:YYYY-Www' | 'all'
CREATE TABLE IF NOT EXISTS scores (
  board   TEXT    NOT NULL,
  player  TEXT    NOT NULL,
  name    TEXT    NOT NULL,
  score   INTEGER NOT NULL,
  silence REAL    NOT NULL,
  seed    INTEGER NOT NULL,
  ticks   INTEGER NOT NULL,
  taps    TEXT    NOT NULL, -- replay kept for audits
  at      INTEGER NOT NULL,
  bot     INTEGER NOT NULL DEFAULT 0, -- 1 = played by a script: listed last, not ranked
  dev     TEXT    NOT NULL DEFAULT '', -- random device id of the browser that sent it (week race: one bonus place per device)
  PRIMARY KEY (board, player)
);
CREATE INDEX IF NOT EXISTS scores_rank ON scores (board, score DESC, at ASC);
-- Rename and admin lookups by player.
CREATE INDEX IF NOT EXISTS scores_player ON scores (player);
-- Spent seed tickets (one score per ticket). Rows older than 48 h are deleted now and then.
CREATE TABLE IF NOT EXISTS tickets (
  nonce TEXT    PRIMARY KEY,
  at    INTEGER NOT NULL
);
-- Page visits per UTC day, and how many of them had at least one run. Two counters, nothing about who.
CREATE TABLE IF NOT EXISTS visits (
  day TEXT    PRIMARY KEY,
  n   INTEGER NOT NULL DEFAULT 0,
  ran INTEGER NOT NULL DEFAULT 0
);
-- Anonymous playtest run stats (no taps, no names unless the player set a leaderboard name). One row per run;
-- re-sent when the next run starts so the restart delay can be filled in.
CREATE TABLE IF NOT EXISTS runs (
  player  TEXT    NOT NULL,
  session TEXT    NOT NULL,
  run     INTEGER NOT NULL,
  build   TEXT    NOT NULL,
  name    TEXT,
  at      INTEGER NOT NULL,
  data    TEXT    NOT NULL,
  PRIMARY KEY (player, session, run)
);
CREATE INDEX IF NOT EXISTS runs_build ON runs (build, at);
-- proto-6: every ticket is recorded at issue, bound to a player; spent atomically with the score write.
CREATE TABLE IF NOT EXISTS issued (
  nonce   TEXT    PRIMARY KEY,
  player  TEXT    NOT NULL,
  ip      TEXT    NOT NULL, -- HMAC of the IP, never the IP itself
  mode    TEXT    NOT NULL,
  at      INTEGER NOT NULL,
  used_at INTEGER,
  used_by TEXT,
  void    INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS issued_player ON issued (player, mode, at);
CREATE INDEX IF NOT EXISTS issued_ip ON issued (ip, mode, at);
CREATE INDEX IF NOT EXISTS issued_used ON issued (ip, used_at);
-- proto-6 run stats (replaces `runs`): hashed IP for the per-IP daily cap; rows expire after 30 days.
CREATE TABLE IF NOT EXISTS runlog (
  player  TEXT    NOT NULL,
  session TEXT    NOT NULL,
  run     INTEGER NOT NULL,
  build   TEXT    NOT NULL,
  name    TEXT,
  ip      TEXT    NOT NULL,
  at      INTEGER NOT NULL,
  data    TEXT    NOT NULL,
  PRIMARY KEY (player, session, run)
);
CREATE INDEX IF NOT EXISTS runlog_build ON runlog (build, at);
CREATE INDEX IF NOT EXISTS runlog_ip ON runlog (ip, at);
-- Pool of checked Daily caves (server/pool.ts, migrations/0004_caves.sql). Seeds are secret until their day.
CREATE TABLE IF NOT EXISTS caves (
  seed      INTEGER PRIMARY KEY, -- unsigned 32-bit cave seed: secret until its day
  out_pct   INTEGER NOT NULL,    -- simulated players with a usual best of ~450 m who get out within 10 tries, %
  star2_pct INTEGER NOT NULL,    -- usual best 300-350 m: reach 350 m within 10 tries, %
  star1_pct INTEGER NOT NULL,    -- weakest quarter: reach 200 m within 10 tries, %
  quiet     INTEGER NOT NULL,    -- best simulated flying score over the first 500 m
  day       TEXT UNIQUE          -- the UTC day it was used on; NULL = not used yet
);

-- How much one connection has done today (server/quota.ts). Old days are deleted by the 5-minute job.
CREATE TABLE IF NOT EXISTS quota (
  day  TEXT NOT NULL,
  ip   TEXT NOT NULL, -- the same scrambled code as in issued
  kind TEXT NOT NULL, -- ticket | visit
  n    INTEGER NOT NULL,
  PRIMARY KEY (day, ip, kind)
);

-- Errors in the game on players' devices, counted (server/errors.ts). Nothing about who.
CREATE TABLE IF NOT EXISTS errors (
  day   TEXT    NOT NULL,
  build TEXT    NOT NULL,
  device TEXT   NOT NULL, -- rough kind, e.g. android-fb
  msg   TEXT    NOT NULL,
  place TEXT    NOT NULL,
  n     INTEGER NOT NULL,
  PRIMARY KEY (day, build, device, msg, place)
);

-- Way home: who got out of which cave, and each player's small flock (server/way.ts, dev/active/flock-plan.md).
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
