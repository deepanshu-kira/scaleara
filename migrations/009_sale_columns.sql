-- Adds sale price, monthly-charge line and customer review fields. Run ONCE on an existing database: npm run db:columns
ALTER TABLE plans ADD COLUMN mrp INTEGER NOT NULL DEFAULT 0;
ALTER TABLE plans ADD COLUMN extra TEXT NOT NULL DEFAULT '';
ALTER TABLE reviews ADD COLUMN rating INTEGER NOT NULL DEFAULT 5;
ALTER TABLE reviews ADD COLUMN pending INTEGER NOT NULL DEFAULT 0;
ALTER TABLE reviews ADD COLUMN ip_hash TEXT NOT NULL DEFAULT '';
ALTER TABLE reviews ADD COLUMN created_at TEXT NOT NULL DEFAULT '';
