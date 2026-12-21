-- Work cards link to clean URLs (no .html), matching the canonical tags. Safe to run twice: npm run db:urls
UPDATE work SET url = replace(url, '.html', '') WHERE url LIKE '/work/%.html';
