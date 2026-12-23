-- Weekly Instagram lucky draw: one free demo for one winner every week. Run once: npm run db:draw   (safe to run twice)
CREATE TABLE IF NOT EXISTS draws (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  week TEXT NOT NULL UNIQUE,
  starts_at TEXT NOT NULL,
  closes_at TEXT NOT NULL,
  prize TEXT NOT NULL DEFAULT '',
  post_url TEXT NOT NULL DEFAULT '',
  media_id TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'open',
  winner_entry INTEGER,
  winner_name TEXT NOT NULL DEFAULT '',
  winner_handle TEXT NOT NULL DEFAULT '',
  winner_biz TEXT NOT NULL DEFAULT '',
  drawn_at TEXT,
  entries_total INTEGER NOT NULL DEFAULT 0,
  pool_size INTEGER NOT NULL DEFAULT 0,
  pool_rule TEXT NOT NULL DEFAULT '',
  drawn_by TEXT NOT NULL DEFAULT '',
  verified_at TEXT,
  verified_count INTEGER NOT NULL DEFAULT 0,
  prize_status TEXT NOT NULL DEFAULT 'pending',
  public INTEGER NOT NULL DEFAULT 1,
  log TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS draw_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  draw_id INTEGER NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  phone_key TEXT NOT NULL,
  email TEXT NOT NULL DEFAULT '',
  ig_handle TEXT NOT NULL,
  business TEXT NOT NULL DEFAULT '',
  city TEXT NOT NULL DEFAULT '',
  need TEXT NOT NULL DEFAULT '',
  details TEXT NOT NULL DEFAULT '',
  followed INTEGER NOT NULL DEFAULT 0,
  liked INTEGER NOT NULL DEFAULT 0,
  commented INTEGER NOT NULL DEFAULT 0,
  comment_ok INTEGER NOT NULL DEFAULT 0,
  comment_manual INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'valid',
  notes TEXT NOT NULL DEFAULT '',
  ip_hash TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_entry_phone ON draw_entries (draw_id, phone_key);
CREATE UNIQUE INDEX IF NOT EXISTS idx_entry_ig ON draw_entries (draw_id, ig_handle);
CREATE INDEX IF NOT EXISTS idx_entry_ip ON draw_entries (ip_hash, created_at);
INSERT OR IGNORE INTO settings (key, value) VALUES ('ld_on','1'),('ld_auto','1'),('ld_close_dow','0'),('ld_close_time','20:00'),('ld_prize','FREE Demo Service, worth ₹1,999. 100% free, no payment needed'),('ld_reel_url','');
