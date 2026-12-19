-- Client reviews managed from /admin/reviews. Run once: npm run db:reviews
CREATE TABLE IF NOT EXISTS reviews (id INTEGER PRIMARY KEY AUTOINCREMENT, quote TEXT NOT NULL, name TEXT NOT NULL, business TEXT NOT NULL DEFAULT '', sort INTEGER NOT NULL DEFAULT 0, active INTEGER NOT NULL DEFAULT 1);
