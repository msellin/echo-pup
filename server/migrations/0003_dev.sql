-- Device id of the browser a score was sent from (random, not tied to anything else): the week race gives a bonus place
-- to one name per device (server/points.ts). Run once per database (a new database gets the column from schema.sql).
-- Apply: wrangler d1 execute ping --local|--remote --file=server/migrations/0003_dev.sql
ALTER TABLE scores ADD COLUMN dev TEXT NOT NULL DEFAULT '';
