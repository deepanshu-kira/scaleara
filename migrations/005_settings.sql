-- Contact, WhatsApp and social links editable from /admin/settings. Run once: npm run db:settings
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL DEFAULT '');
INSERT OR IGNORE INTO settings (key, value) VALUES ('email','scaleara@gmail.com'),('whatsapp','918887730348'),('wa_message',''),('wa_float','1'),('notify_email',''),('instagram','https://instagram.com/scaleara'),('facebook',''),('youtube',''),('linkedin',''),('x',''),('telegram','');
