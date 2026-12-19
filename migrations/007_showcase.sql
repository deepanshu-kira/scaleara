-- Adds the Itraveda and Hotel Kathauta View cards to Selected work (safe to run twice): npm run db:showcase
INSERT INTO work (title,category,description,url,sort,active)
SELECT 'Itraveda','Online store for attar and perfume, Lucknow','Bilingual store with four collections, Cash on Delivery and free shipping above ₹499.','/work/itraveda.html',1,1 WHERE NOT EXISTS (SELECT 1 FROM work WHERE lower(trim(title))='itraveda' OR url='/work/itraveda.html');
INSERT INTO work (title,category,description,url,sort,active)
SELECT 'Hotel Kathauta View','Hotel website with online booking, Lucknow','Room booking, in-house food menu and guest reviews verified against real invoices.','/work/hotel-kathauta-view.html',2,1 WHERE NOT EXISTS (SELECT 1 FROM work WHERE lower(trim(title))='hotel kathauta view' OR url='/work/hotel-kathauta-view.html');
