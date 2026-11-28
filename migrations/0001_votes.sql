-- Photo ratings (Cloudflare D1, binding name: DB)
CREATE TABLE IF NOT EXISTS voters (
  email TEXT PRIMARY KEY,
  confirmed INTEGER NOT NULL DEFAULT 0,
  created INTEGER NOT NULL,
  confirmed_at INTEGER
);
CREATE TABLE IF NOT EXISTS devices (
  id TEXT PRIMARY KEY,
  voter_email TEXT,
  created INTEGER NOT NULL,
  signups_today INTEGER NOT NULL DEFAULT 0,
  signup_day TEXT
);
CREATE TABLE IF NOT EXISTS votes (
  photo TEXT NOT NULL,      -- stable id: image path without the -hash suffix
  device TEXT NOT NULL,
  stars INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
  src TEXT NOT NULL,        -- latest image path, for the featured gallery
  page TEXT NOT NULL,
  alt TEXT,
  updated INTEGER NOT NULL,
  PRIMARY KEY (photo, device)
);
CREATE INDEX IF NOT EXISTS votes_device ON votes(device);
CREATE INDEX IF NOT EXISTS devices_voter ON devices(voter_email);
