-- 007 · security_events (Phase 1, 13 Dec 2026)
-- The durable side of the security watch. Phase 1 writes exactly one kind of row — 'ip_lockout',
-- when one address has failed 20 times in 10 minutes — because a row per FAILURE is what would
-- hand an attacker the Cloudflare bill. Phase 2's live watch and the owner's email read from here.
CREATE TABLE IF NOT EXISTS security_events (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  kind       TEXT NOT NULL,            -- 'ip_lockout', and whatever Phase 2 adds
  subject    TEXT NOT NULL DEFAULT '', -- who/what it is about (an email, an account, a job)
  detail     TEXT NOT NULL DEFAULT '', -- one human sentence
  ip         TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS security_events_at ON security_events (created_at);
CREATE INDEX IF NOT EXISTS security_events_kind_at ON security_events (kind, created_at);
