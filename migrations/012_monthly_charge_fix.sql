-- Business Software is all-inclusive; the optional Rs 1,999/month care line belongs to the website plans. Safe to run twice: npm run db:monthly
UPDATE plans SET extra='', features=replace(features,'1 year of service and updates included','Management, maintenance and support included for the full year') WHERE name='Business Software';
UPDATE plans SET extra='Optional: ₹1,999/month for management and maintenance, from the 4th month.' WHERE name IN ('Starter','Growth','Ultra','Custom') AND (extra='' OR extra LIKE 'Then %');
