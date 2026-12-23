CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT DEFAULT '',
  service TEXT,
  message TEXT,
  source TEXT DEFAULT '',
  ip_hash TEXT DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new',
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_leads_ip ON leads (ip_hash, created_at);
CREATE TABLE IF NOT EXISTS plans (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  price INTEGER NOT NULL DEFAULT 0,
  period TEXT NOT NULL DEFAULT 'one-time',
  tagline TEXT NOT NULL DEFAULT '',
  sites TEXT NOT NULL DEFAULT '',
  features TEXT NOT NULL DEFAULT '',
  highlight INTEGER NOT NULL DEFAULT 0,
  cta TEXT NOT NULL DEFAULT 'Get a quote',
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1,
  mrp INTEGER NOT NULL DEFAULT 0,
  extra TEXT NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS login_attempts (
  ip_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_login_ip ON login_attempts (ip_hash, created_at);
INSERT INTO plans (name, price, period, tagline, sites, features, highlight, cta, sort, active, mrp, extra)
SELECT * FROM (VALUES
  ('NFC Tag',999,'starting price','Tap-to-open tags that send customers straight to your page.','1 NFC tag','Opens your website, WhatsApp, Instagram or Google reviews
Works on most modern phones, no app needed
Branded tag or counter standee
Bulk and custom designs on request',0,'Order NFC tag',1,1,1998,''),
  ('Demo',1999,'one-time','See a working page before you commit to a full plan.','1 static web page','One-page static website
Hosted on a free pages.dev link
Mobile friendly and fast
WhatsApp and call buttons
Upgrade to a full plan later',0,'Get a demo',2,1,3998,''),
  ('Starter',7999,'one-time','For shops and small brands that need to be online.','1 website','Up to 5-page website
Mobile friendly and fast
WhatsApp and call buttons
Google Maps and basic SEO',0,'Get a quote',3,1,15998,'Optional: ₹1,999/month for management and maintenance, from the 4th month.'),
  ('Growth',12999,'one-time','For brands that want steady customers online.','Up to 3 websites','Everything in Starter
Social media management
Amazon, Flipkart or Meesho store setup
Monthly report',1,'Get a quote',4,1,25998,'Optional: ₹1,999/month for management and maintenance, from the 4th month.'),
  ('Ultra',19999,'one-time','For brands that run more than one business or website.','Up to 5 websites','Everything in Growth
Advanced SEO and Search Console setup
Priority support',0,'Get a quote',5,1,39998,'Optional: ₹1,999/month for management and maintenance, from the 4th month.'),
  ('Business Software',29999,'per year','Billing, stock and inventory software built around how your business works.','Custom software','Custom billing and GST-ready invoices
Stock and inventory management
Sales, stock and low-stock reports
Set up for your products and staff
Training for your team
Management, maintenance and support included for the full year',0,'Get software quote',6,1,59998,''),
  ('Custom',29999,'one-time','For brands with online and offline shops.','Websites as per your scope','Everything in Ultra
Shop signage and branding
QR and payment standees
Display and packaging',0,'Talk to us',7,1,59998,'Optional: ₹1,999/month for management and maintenance, from the 4th month.')
) WHERE (SELECT COUNT(*) FROM plans) = 0;
CREATE TABLE IF NOT EXISTS work (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT '',
  description TEXT NOT NULL DEFAULT '',
  url TEXT NOT NULL DEFAULT '',
  media_id INTEGER,
  sort INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS media (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  mime TEXT NOT NULL,
  data TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL DEFAULT '');
CREATE TABLE IF NOT EXISTS reviews (id INTEGER PRIMARY KEY AUTOINCREMENT, quote TEXT NOT NULL, name TEXT NOT NULL, business TEXT NOT NULL DEFAULT '', sort INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1, rating INTEGER NOT NULL DEFAULT 5, pending INTEGER NOT NULL DEFAULT 0, ip_hash TEXT NOT NULL DEFAULT '', created_at TEXT NOT NULL DEFAULT '');
INSERT INTO reviews (quote,name,business,sort,active,rating,created_at)
SELECT 'ScaleAra gave our hotel a clean website with room booking and our food menu in one place. Guests can see real reviews, and the team fixes whatever we ask quickly.','Owner','Hotel Kathauta View, Lucknow',1,1,5,datetime('now')
WHERE NOT EXISTS (SELECT 1 FROM reviews WHERE business='Hotel Kathauta View, Lucknow');
INSERT INTO reviews (quote,name,business,sort,active,rating,created_at)
SELECT 'Our attar and perfume store now runs in Hindi and English, with Cash on Delivery and free shipping set up properly. Ordering is easy for customers and every change is done fast.','Owner','Itraveda, Lucknow',2,1,5,datetime('now')
WHERE NOT EXISTS (SELECT 1 FROM reviews WHERE business='Itraveda, Lucknow');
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
