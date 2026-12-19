-- Run ONLY if you already created the basic table from the first version.
ALTER TABLE leads ADD COLUMN email TEXT DEFAULT '';
ALTER TABLE leads ADD COLUMN source TEXT DEFAULT '';
ALTER TABLE leads ADD COLUMN ip_hash TEXT DEFAULT '';
ALTER TABLE leads ADD COLUMN status TEXT NOT NULL DEFAULT 'new';
CREATE INDEX IF NOT EXISTS idx_leads_ip ON leads (ip_hash, created_at);
