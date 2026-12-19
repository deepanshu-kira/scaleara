-- Adds the NFC Tag and Demo plans to an existing database (safe to run twice): npm run db:plans
INSERT INTO plans (name, price, period, tagline, sites, features, highlight, cta, sort, active)
SELECT 'NFC Tag',999,'starting price','Tap-to-open tags that send customers straight to your page.','1 NFC tag','Opens your website, WhatsApp, Instagram or Google reviews
Works on most modern phones, no app needed
Branded tag or counter standee
Bulk and custom designs on request',0,'Order NFC tag',1,1
WHERE NOT EXISTS (SELECT 1 FROM plans WHERE name='NFC Tag');
INSERT INTO plans (name, price, period, tagline, sites, features, highlight, cta, sort, active)
SELECT 'Demo',1999,'one-time','See a working page before you commit to a full plan.','1 static web page','One-page static website
Hosted on a free pages.dev link
Mobile friendly and fast
WhatsApp and call buttons
Upgrade to a full plan later',0,'Get a demo',2,1
WHERE NOT EXISTS (SELECT 1 FROM plans WHERE name='Demo');
UPDATE plans SET sort=1 WHERE name='NFC Tag';
UPDATE plans SET sort=2 WHERE name='Demo';
UPDATE plans SET sort=3 WHERE name='Starter';
UPDATE plans SET sort=4 WHERE name='Growth';
UPDATE plans SET sort=5 WHERE name='Ultra';
UPDATE plans SET sort=6 WHERE name='Custom';
