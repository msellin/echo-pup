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
