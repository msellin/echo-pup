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
