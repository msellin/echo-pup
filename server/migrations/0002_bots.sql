-- Runs played by a script: shown at the end of the leaderboard with a robot, never ranked. Run once per database
-- (a new database gets the column from schema.sql). Apply: wrangler d1 execute ping --local|--remote --file=server/migrations/0002_bots.sql
ALTER TABLE scores ADD COLUMN bot INTEGER NOT NULL DEFAULT 0;
