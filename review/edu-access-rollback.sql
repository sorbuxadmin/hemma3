BEGIN;

DROP FUNCTION public.edu_home();
DROP FUNCTION hemma_private.edu_home();
DO $$
DECLARE
  target regprocedure;
  definition text;
  guard text;
  changed constant text := 'NOT hemma_private.edu_allowed()';
BEGIN
  FOREACH target IN ARRAY ARRAY[
    'hemma_private.edu_geometry(text,uuid,text,jsonb)'::regprocedure,
    'hemma_private.edu_algebra(text,uuid,text,jsonb)'::regprocedure,
    'hemma_private.edu_input_events(uuid,text,jsonb)'::regprocedure
  ] LOOP
    definition := pg_get_functiondef(target);
    guard := CASE WHEN target = 'hemma_private.edu_input_events(uuid,text,jsonb)'::regprocedure
      THEN $guard$NOT EXISTS (
        SELECT 1 FROM public.household_members m
        WHERE m.user_id = caller AND m.role IN ('admin', 'adult', 'child')
    )$guard$
      ELSE $guard$not exists(select 1 from public.household_members m where m.user_id=u and m.role in ('adult','admin','child'))$guard$
    END;
    IF array_length(string_to_array(definition, changed), 1) <> 2 THEN
      RAISE EXCEPTION 'Unexpected EDU authorization guard in %', target;
    END IF;
    EXECUTE replace(definition, changed, guard);
  END LOOP;
END $$;
DROP FUNCTION hemma_private.edu_allowed();
-- Keep explicit enrollments and personal learning events for a later relaunch.
COMMIT;
