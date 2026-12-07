BEGIN;
-- Retain practice history for an authorized relaunch.
DROP FUNCTION IF EXISTS public.edu_input_events(uuid, text, jsonb);
DROP FUNCTION IF EXISTS hemma_private.edu_input_events(uuid, text, jsonb);
COMMIT;
