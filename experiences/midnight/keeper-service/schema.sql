-- Provision once in a dedicated empty D1. Re-applying does not reset allowances.
CREATE TABLE IF NOT EXISTS keeper_meter (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  day INTEGER NOT NULL,
  writes INTEGER NOT NULL,
  signups INTEGER NOT NULL,
  drivers INTEGER NOT NULL CHECK (drivers >= 0)
);

-- next
INSERT OR IGNORE INTO keeper_meter VALUES (1, 0, 0, 0, 0);

-- next
-- Account-free receipts for recently redeemed Turnstile challenges. The admission
-- cap limits this table to at most two days of successful registrations.
CREATE TABLE IF NOT EXISTS keeper_spent (
  digest TEXT PRIMARY KEY,
  used INTEGER NOT NULL
) WITHOUT ROWID;

-- next
CREATE TABLE IF NOT EXISTS keeper_versions (
  account TEXT NOT NULL,
  revision INTEGER NOT NULL CHECK (revision > 0),
  mutation TEXT NOT NULL,
  updated INTEGER NOT NULL,
  snapshot TEXT NOT NULL CHECK(length(CAST(snapshot AS BLOB)) <= 131072),
  PRIMARY KEY (account, revision)
) WITHOUT ROWID;

-- next
-- The admission condition, budget debit and three-revision retention are atomic.
CREATE TRIGGER IF NOT EXISTS keeper_written AFTER INSERT ON keeper_versions
BEGIN
  UPDATE keeper_meter SET
    day = NEW.updated / 86400000,
    writes = CASE WHEN day < NEW.updated / 86400000 THEN 1 ELSE writes + 1 END,
    signups = CASE WHEN day < NEW.updated / 86400000 THEN 0 ELSE signups END + (NEW.revision = 1),
    drivers = drivers + (NEW.revision = 1)
  WHERE id = 1;
  DELETE FROM keeper_versions WHERE account = NEW.account AND revision <= NEW.revision - 3;
END;

-- next
CREATE TRIGGER IF NOT EXISTS keeper_erased AFTER DELETE ON keeper_versions
WHEN NOT EXISTS (SELECT 1 FROM keeper_versions WHERE account = OLD.account)
BEGIN
  UPDATE keeper_meter SET drivers = drivers - 1 WHERE id = 1;
END;
