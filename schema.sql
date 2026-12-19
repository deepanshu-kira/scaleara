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
  active INTEGER NOT NULL DEFAULT 1
);
CREATE TABLE IF NOT EXISTS login_attempts (
  ip_hash TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_login_ip ON login_attempts (ip_hash, created_at);
INSERT INTO plans (name, price, period, tagline, sites, features, highlight, cta, sort, active)
SELECT * FROM (VALUES
  ('NFC Tag',999,'starting price','Tap-to-open tags that send customers straight to your page.','1 NFC tag','Opens your website, WhatsApp, Instagram or Google reviews
Works on most modern phones, no app needed
Branded tag or counter standee
Bulk and custom designs on request',0,'Order NFC tag',1,1),
  ('Demo',1999,'one-time','See a working page before you commit to a full plan.','1 static web page','One-page static website
Hosted on a free pages.dev link
Mobile friendly and fast
WhatsApp and call buttons
Upgrade to a full plan later',0,'Get a demo',2,1),
  ('Starter',7999,'one-time','For shops and small brands that need to be online.','1 website','Up to 5-page website
Mobile friendly and fast
WhatsApp and call buttons
Google Maps and basic SEO',0,'Get a quote',3,1),
  ('Growth',12999,'one-time','For brands that want steady customers online.','Up to 3 websites','Everything in Starter
Social media management
Amazon, Flipkart or Meesho store setup
Monthly report',1,'Get a quote',4,1),
  ('Ultra',19999,'one-time','For brands that run more than one business or website.','Up to 5 websites','Everything in Growth
Advanced SEO and Search Console setup
Priority support',0,'Get a quote',5,1),
  ('Custom',29999,'one-time','For brands with online and offline shops.','Websites as per your scope','Everything in Ultra
Shop signage and branding
QR and payment standees
Display and packaging',0,'Talk to us',6,1)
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
CREATE TABLE IF NOT EXISTS reviews (id INTEGER PRIMARY KEY AUTOINCREMENT, quote TEXT NOT NULL, name TEXT NOT NULL, business TEXT NOT NULL DEFAULT '', sort INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1);
