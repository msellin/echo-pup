-- Group boards (gyms, offices, friends): a private board of today's daily cave and week points.
-- Apply: wrangler d1 execute ping --local|--remote --file=server/migrations/0001_groups.sql (idempotent).
-- Scores stay in `scores` (server-verified as before); groups only filter by player id.
CREATE TABLE IF NOT EXISTS groups (
  code       TEXT    PRIMARY KEY, -- public join code in invite links, 14 chars of 31 (69 bits), random
  name       TEXT    NOT NULL,    -- cleaned with the shared name rules, <= 24 chars
  admin_hash TEXT    NOT NULL,    -- SHA-256 (hex) of the admin secret; the secret itself is never stored
  ip         TEXT    NOT NULL,    -- HMAC of the creator's IP, for the per-IP create limit (never the IP)
  at         INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS groups_ip ON groups (ip, at);
-- One group per player for now (player is the key). hidden = removed from the board by the group admin.
CREATE TABLE IF NOT EXISTS group_members (
  player TEXT    PRIMARY KEY,
  grp    TEXT    NOT NULL,
  name   TEXT    NOT NULL,
  hidden INTEGER NOT NULL DEFAULT 0,
  ip     TEXT    NOT NULL, -- HMAC of the IP, for the per-IP join limit
  at     INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS group_members_grp ON group_members (grp);
CREATE INDEX IF NOT EXISTS group_members_ip ON group_members (ip, at);
