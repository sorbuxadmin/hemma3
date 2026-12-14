CREATE EXTENSION IF NOT EXISTS pg_cron;

SELECT cron.schedule('hemma-family-inbox-retention','23 2 * * *',
  $$DELETE FROM hemma_private.family_inbox_items
    WHERE original_on + INTERVAL '24 months' <= (now() AT TIME ZONE 'Europe/Stockholm')::date$$);
