BEGIN;

CREATE TABLE IF NOT EXISTS hemma_private.edu_members (user_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE);
ALTER TABLE hemma_private.edu_members ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON hemma_private.edu_members FROM PUBLIC, anon, authenticated;

CREATE FUNCTION hemma_private.edu_allowed()
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL AND (
    EXISTS (SELECT 1 FROM public.household_members WHERE user_id = auth.uid() AND role IN ('admin','adult','child'))
    OR EXISTS (SELECT 1 FROM hemma_private.edu_members WHERE user_id = auth.uid())
  );
$$;

-- Replace only the membership guards. Reject unexpected function bodies transactionally.
DO $$
DECLARE
  target regprocedure;
  definition text;
  guard text;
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
    IF array_length(string_to_array(definition, guard), 1) <> 2 THEN
      RAISE EXCEPTION 'Unexpected EDU authorization guard in %', target;
    END IF;
    EXECUTE replace(definition, guard, 'NOT hemma_private.edu_allowed()');
  END LOOP;
END $$;

CREATE FUNCTION hemma_private.edu_home()
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
  caller uuid := auth.uid();
BEGIN
  IF NOT hemma_private.edu_allowed() THEN
    RAISE EXCEPTION 'Access denied' USING ERRCODE = '42501';
  END IF;
  RETURN jsonb_build_object(
    'hemma', EXISTS (SELECT 1 FROM public.household_members WHERE user_id = caller AND role IN ('admin','adult','child')),
    'geometry', (SELECT jsonb_build_object('count',count(*),'at',max(created_at),'independent',count(*) FILTER (WHERE payload->>'outcome' = 'independent')) FROM hemma_private.edu_geometry_events WHERE user_id = caller),
    'algebra', (SELECT jsonb_build_object('count',count(*),'at',max(created_at),'independent',count(*) FILTER (WHERE payload->>'outcome' = 'independent')) FROM hemma_private.edu_algebra_events WHERE user_id = caller),
    'input', (
      SELECT jsonb_build_object('count',count(*),'at',max(created_at),'latestQuiz',(
        SELECT jsonb_build_object('section',e.section,'correct',(SELECT count(*) FROM jsonb_array_elements(e.payload->'answers') a WHERE a->>'correct' = 'true'),
          'total',jsonb_array_length(e.payload->'answers'))
        FROM hemma_private.edu_input_events e
        WHERE e.user_id = caller AND e.payload->>'mode' IN ('short','long')
        ORDER BY e.created_at DESC, e.id LIMIT 1
      )) FROM hemma_private.edu_input_events WHERE user_id = caller
    )
  );
END;
$$;

CREATE FUNCTION public.edu_home()
RETURNS jsonb LANGUAGE sql STABLE SECURITY INVOKER SET search_path = ''
AS $$ SELECT hemma_private.edu_home() $$;

REVOKE ALL ON FUNCTION hemma_private.edu_allowed(), hemma_private.edu_home(), public.edu_home()
  FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION hemma_private.edu_home(), public.edu_home() TO authenticated;
COMMIT;
