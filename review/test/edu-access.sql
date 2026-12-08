BEGIN;
INSERT INTO auth.users VALUES ('00000000-0000-0000-0000-000000000021');
INSERT INTO hemma_private.edu_members VALUES ('00000000-0000-0000-0000-000000000021');
GRANT USAGE ON SCHEMA auth TO authenticated;
GRANT EXECUTE ON FUNCTION hemma_private.edu_geometry(text,uuid,text,jsonb), hemma_private.edu_algebra(text,uuid,text,jsonb) TO authenticated;
DO $$
BEGIN
  IF has_function_privilege('anon','public.edu_home()','EXECUTE')
    OR has_table_privilege('authenticated','hemma_private.edu_members','SELECT,INSERT,UPDATE,DELETE')
  THEN RAISE EXCEPTION 'Unexpected permission'; END IF;
END $$;
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000013',false);
DO $$ BEGIN
  IF public.edu_home()->>'hemma' <> 'true' OR public.edu_home()->'input'->>'count' <> '1'
  THEN RAISE EXCEPTION 'Adult activity missing or leaked'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000012',false);
DO $$ BEGIN
  IF public.edu_home()->>'hemma' <> 'true' OR public.edu_home()->'input'->>'count' <> '0'
  THEN RAISE EXCEPTION 'Child activity missing or leaked'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000021',false);
DO $$ BEGIN
  IF public.edu_home()->>'hemma' <> 'false' OR public.edu_home()->'input'->>'count' <> '0'
  THEN RAISE EXCEPTION 'Incorrect EDU-only access'; END IF;
  PERFORM public.edu_input_events(gen_random_uuid(),'synthetic','{"mode":"card","revision":1,"answers":[{"question":"q","moment":"m","rating":"repeat"}]}');
  PERFORM hemma_private.edu_geometry(NULL,gen_random_uuid(),'synthetic','{"outcome":"independent","progress_stage":0}');
  PERFORM hemma_private.edu_algebra(NULL,gen_random_uuid(),'synthetic','{"outcome":"independent"}');
  IF public.edu_home()->'geometry'->>'count' <> '1' OR public.edu_home()->'algebra'->>'independent' <> '1'
    OR public.edu_home()->'input'->>'count' <> '1' THEN RAISE EXCEPTION 'Own results missing'; END IF;
  BEGIN
    PERFORM public.child_get_tasks(NULL);
    RAISE EXCEPTION 'EDU access leaked child tasks';
  EXCEPTION WHEN insufficient_privilege OR no_data_found THEN NULL;
  END;
END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000014',false);
DO $$ BEGIN
  BEGIN
    PERFORM public.edu_home();
    RAISE EXCEPTION 'Unauthorized';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
ROLLBACK;
