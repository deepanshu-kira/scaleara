-- Removes duplicate Selected work cards (same title). Keeps the one with an uploaded image, else the oldest. Safe to run twice: npm run db:dedupe
DELETE FROM work WHERE id NOT IN (
  SELECT id FROM (
    SELECT id, ROW_NUMBER() OVER (PARTITION BY lower(trim(title)) ORDER BY (media_id IS NULL), id) AS rn FROM work
  ) WHERE rn = 1
);
