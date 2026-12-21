-- New Year sale (50% off), Business Software plan and the first two reviews. Safe to run twice: npm run db:sale
UPDATE plans SET mrp = price * 2 WHERE mrp = 0 AND name <> 'Business Software';
INSERT INTO plans (name, price, period, tagline, sites, features, highlight, cta, sort, active, mrp, extra)
SELECT 'Business Software',29999,'per year','Billing, stock and inventory software built around how your business works.','Custom software','Custom billing and GST-ready invoices
Stock and inventory management
Sales, stock and low-stock reports
Set up for your products and staff
Training for your team
Management, maintenance and support included for the full year',0,'Get software quote',6,1,59998,''
WHERE NOT EXISTS (SELECT 1 FROM plans WHERE name='Business Software');
UPDATE plans SET extra='Optional: ₹1,999/month for management and maintenance, from the 4th month.' WHERE name IN ('Starter','Growth','Ultra','Custom') AND extra='';
UPDATE plans SET sort=1 WHERE name='NFC Tag';
UPDATE plans SET sort=2 WHERE name='Demo';
UPDATE plans SET sort=3 WHERE name='Starter';
UPDATE plans SET sort=4 WHERE name='Growth';
UPDATE plans SET sort=5 WHERE name='Ultra';
UPDATE plans SET sort=6 WHERE name='Business Software';
UPDATE plans SET sort=7 WHERE name='Custom';
INSERT INTO reviews (quote,name,business,sort,active,rating,created_at)
SELECT 'ScaleAra gave our hotel a clean website with room booking and our food menu in one place. Guests can see real reviews, and the team fixes whatever we ask quickly.','Owner','Hotel Kathauta View, Lucknow',1,1,5,datetime('now')
WHERE NOT EXISTS (SELECT 1 FROM reviews WHERE business='Hotel Kathauta View, Lucknow');
INSERT INTO reviews (quote,name,business,sort,active,rating,created_at)
SELECT 'Our attar and perfume store now runs in Hindi and English, with Cash on Delivery and free shipping set up properly. Ordering is easy for customers and every change is done fast.','Owner','Itraveda, Lucknow',2,1,5,datetime('now')
WHERE NOT EXISTS (SELECT 1 FROM reviews WHERE business='Itraveda, Lucknow');
