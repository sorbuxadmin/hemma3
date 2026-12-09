BEGIN;

TRUNCATE hemma_private.edu_geometry_events, hemma_private.edu_algebra_events, hemma_private.edu_input_events;
INSERT INTO auth.users (id)
SELECT ('00000000-0000-0000-0000-' || lpad(n::text, 12, '0'))::uuid
FROM generate_series(21, 48) AS n;
INSERT INTO hemma_private.edu_members SELECT id FROM auth.users WHERE id >= '00000000-0000-0000-0000-000000000021';
INSERT INTO hemma_private.edu_admins VALUES ('00000000-0000-0000-0000-000000000022');
INSERT INTO public.household_members VALUES ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000023','admin');
INSERT INTO hemma_private.edu_geometry_events (id,user_id,moment,payload) VALUES
  (gen_random_uuid(),'00000000-0000-0000-0000-000000000011','egen','{"outcome":"independent"}'),
  (gen_random_uuid(),'00000000-0000-0000-0000-000000000012','annan','{"outcome":"supported"}');
INSERT INTO hemma_private.edu_input_events (id,user_id,section,payload,created_at)
SELECT gen_random_uuid(), '00000000-0000-0000-0000-000000000011', 'synthetic',
  '{"revision":1,"mode":"short","answers":[{"question":"q1","moment":"m","correct":true,"choice":"secret-choice"},{"question":"q2","moment":"m","correct":true},{"question":"q3","moment":"m","correct":true}]}',
  created_at
FROM unnest(ARRAY['2026-01-01'::timestamptz, '2026-01-02'::timestamptz]) AS created_at;

DO $$ BEGIN
  IF has_function_privilege('anon','public.edu_progress()','EXECUTE')
    OR has_function_privilege('anon','public.edu_admin(uuid,uuid)','EXECUTE')
    OR has_function_privilege('authenticated','hemma_private.edu_progress_for(uuid)','EXECUTE')
    OR has_table_privilege('authenticated','hemma_private.edu_admins','SELECT,INSERT,UPDATE,DELETE')
    OR has_table_privilege('authenticated','hemma_private.edu_accounts','SELECT')
  THEN RAISE EXCEPTION 'Unexpected progress privileges'; END IF;
END $$;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000011',true);
DO $$ DECLARE result jsonb := public.edu_progress(); BEGIN
  IF result->>'count' IS DISTINCT FROM '3' OR result->>'admin' IS DISTINCT FROM 'false'
    OR result->'items'->1->'knowledge'->>'consolidated' IS DISTINCT FROM '1'
    OR result->'items'->1->'knowledge'->'moments'->0->>'level' IS DISTINCT FROM 'consolidated'
    OR result->'items'->1->'latestQuiz'->>'correct' IS DISTINCT FROM '3'
    OR result::text ~ 'secret-choice|annan|q1'
  THEN RAISE EXCEPTION 'Incorrect personal progress or data leak: %', result; END IF;
END $$;

SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000012',true);
DO $$ DECLARE result jsonb := public.edu_progress(); BEGIN
  IF result->>'count' IS DISTINCT FROM '1' OR result->'items'->0->>'supported' IS DISTINCT FROM '1'
    OR result::text ~ 'synthetic|egen'
  THEN RAISE EXCEPTION 'Second account leaked or lost data'; END IF;
END $$;

DO $$ DECLARE caller text; BEGIN
  FOREACH caller IN ARRAY ARRAY['00000000-0000-0000-0000-000000000011',
    '00000000-0000-0000-0000-000000000012','00000000-0000-0000-0000-000000000021',
    '00000000-0000-0000-0000-000000000023','00000000-0000-0000-0000-000000000014']
  LOOP
    PERFORM set_config('request.jwt.claim.sub',caller,true);
    BEGIN
      PERFORM public.edu_admin();
      RAISE EXCEPTION 'Account % opened admin list', caller;
    EXCEPTION WHEN insufficient_privilege THEN NULL; END;
    BEGIN
      PERFORM public.edu_admin(account => '00000000-0000-0000-0000-000000000011');
      RAISE EXCEPTION 'Account % opened admin detail', caller;
    EXCEPTION WHEN insufficient_privilege THEN NULL; END;
  END LOOP;
  BEGIN
    PERFORM public.edu_progress();
    RAISE EXCEPTION 'Unauthorised user opened personal progress';
  EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;

SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000022',true);
DO $$ DECLARE first jsonb; second jsonb; result jsonb; BEGIN
  first := public.edu_admin();
  second := public.edu_admin(after_id => (first->>'next')::uuid);
  result := public.edu_admin(account => '00000000-0000-0000-0000-000000000011');
  IF public.edu_progress()->>'admin' IS DISTINCT FROM 'true'
    OR jsonb_array_length(first->'users') <> 25 OR jsonb_array_length(second->'users') <> 6
    OR first->'users'->0->>'count' IS DISTINCT FROM '3' OR first->'users'->3->>'count' IS DISTINCT FROM '0'
    OR (first->>'next') IS NULL OR (second->>'next') IS NOT NULL
    OR (second->'users'->0->>'user_id') <= (first->>'next')
    OR result->>'count' IS DISTINCT FROM '3' OR result::text ~ 'secret-choice|q1'
  THEN RAISE EXCEPTION 'Incorrect admin data or pagination: % % %', first, second, result; END IF;
  BEGIN
    PERFORM public.edu_admin(account => '00000000-0000-0000-0000-000000000014');
    RAISE EXCEPTION 'Inactive account exposed in admin';
  EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
END $$;
ROLLBACK;
