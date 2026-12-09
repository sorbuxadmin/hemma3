BEGIN;
DROP FUNCTION public.edu_admin(uuid, uuid), public.edu_progress();
DROP FUNCTION hemma_private.edu_admin(uuid, uuid), hemma_private.edu_progress();
DROP FUNCTION hemma_private.edu_progress_for(uuid);
DROP VIEW hemma_private.edu_accounts;
DROP TABLE hemma_private.edu_admins;
COMMIT;
