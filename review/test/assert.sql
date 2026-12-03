DO $$ DECLARE a jsonb; b jsonb; BEGIN
PERFORM set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000011',true);
FOR i IN 1..5 LOOP
a:=hemma_private.edu_geometry(NULL,gen_random_uuid(),'rect:A','{"outcome":"independent","progress_stage":0}');
END LOOP;
IF a->'_progress'->>'level' IS DISTINCT FROM '1' THEN RAISE EXCEPTION 'stage failed'; END IF;
b:=hemma_private.edu_geometry(NULL,NULL,NULL,NULL);
BEGIN PERFORM hemma_private.edu_geometry('synthetic-active',NULL,NULL,NULL); RAISE EXCEPTION 'legacy token accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
IF a IS DISTINCT FROM b THEN RAISE EXCEPTION 'identity mismatch'; END IF;
PERFORM set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000012',true);
b:=hemma_private.edu_geometry(NULL,NULL,NULL,NULL);
IF b->'_progress'->>'wins' IS DISTINCT FROM '0' THEN RAISE EXCEPTION 'cross user leakage'; END IF;
PERFORM set_config('request.jwt.claim.sub','',true);
BEGIN PERFORM hemma_private.edu_geometry(NULL,NULL,NULL,NULL); RAISE EXCEPTION 'anonymous accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
BEGIN PERFORM hemma_private.edu_geometry('revoked',NULL,NULL,NULL); RAISE EXCEPTION 'revoked accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;

-- Synthetic role and task fixtures
INSERT INTO public.household_members VALUES ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000013','adult');
INSERT INTO public.tasks(id,household_id,owner_id,title,visibility,status,recurrence_type,recurrence_start) VALUES
('00000000-0000-0000-0000-000000000021','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000011','Own','shared','todo','none',NULL),
('00000000-0000-0000-0000-000000000022','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000012','Other','shared','todo','none',NULL),
('00000000-0000-0000-0000-000000000023','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000011','Private','private','todo','none',NULL),
('00000000-0000-0000-0000-000000000024','00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000011','Daily','shared','todo','daily',current_date-1);
DO $$ DECLARE a jsonb; b jsonb; e uuid:=gen_random_uuid(); BEGIN
PERFORM set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000011',true);
a:=hemma_private.child_get_tasks(NULL);
b:=hemma_private.child_get_tasks(NULL);
IF a IS DISTINCT FROM b OR jsonb_array_length(a->'tasks')<>2 THEN RAISE EXCEPTION 'task filtering or identity mismatch'; END IF;
BEGIN PERFORM hemma_private.child_set_done(NULL,'00000000-0000-0000-0000-000000000022',true); RAISE EXCEPTION 'other task accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
BEGIN PERFORM hemma_private.child_set_done(NULL,'00000000-0000-0000-0000-000000000023',true); RAISE EXCEPTION 'private task accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
PERFORM hemma_private.child_set_done(NULL,'00000000-0000-0000-0000-000000000024',true);
PERFORM hemma_private.child_set_done(NULL,'00000000-0000-0000-0000-000000000024',true);
IF (SELECT count(*) FROM public.task_completions)<>1 THEN RAISE EXCEPTION 'duplicate completion'; END IF;
PERFORM hemma_private.child_set_done(NULL,'00000000-0000-0000-0000-000000000024',false);
IF EXISTS(SELECT 1 FROM public.task_completions) THEN RAISE EXCEPTION 'undo failed'; END IF;
a:=hemma_private.edu_geometry(NULL,e,'rect:A','{"outcome":"independent","progress_stage":1}');
b:=hemma_private.edu_geometry(NULL,e,'rect:A','{"outcome":"independent","progress_stage":1}');
IF a IS DISTINCT FROM b THEN RAISE EXCEPTION 'duplicate geometry event'; END IF;
a:=hemma_private.edu_algebra(NULL,e,'linear','{"outcome":"independent"}');
b:=hemma_private.edu_algebra(NULL,e,'linear','{"outcome":"independent"}');
IF a IS DISTINCT FROM b OR a->'linear'->>'independent' IS DISTINCT FROM '1' THEN RAISE EXCEPTION 'algebra retry'; END IF;
PERFORM set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000012',true);
IF hemma_private.edu_algebra(NULL,NULL,NULL,NULL)<>'{}'::jsonb THEN RAISE EXCEPTION 'algebra leakage'; END IF;
PERFORM set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000013',true);
BEGIN PERFORM hemma_private.child_get_tasks(NULL); RAISE EXCEPTION 'adult child route accepted'; EXCEPTION WHEN no_data_found THEN NULL; END;
PERFORM hemma_private.edu_geometry(NULL,NULL,NULL,NULL);
RAISE NOTICE 'PASS task isolation, completion retry/undo, geometry/algebra retry, adult role';
END $$;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000011',false);
DO $$ BEGIN
IF jsonb_array_length(public.child_get_tasks(NULL)->'tasks')<>2 THEN RAISE EXCEPTION 'authenticated wrapper failed'; END IF;
PERFORM public.child_set_done(NULL,'00000000-0000-0000-0000-000000000024',true);
BEGIN PERFORM * FROM hemma_private.edu_geometry_events; RAISE EXCEPTION 'direct table read allowed'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
SET ROLE anon;
SELECT set_config('request.jwt.claim.sub','',false);
DO $$ BEGIN
BEGIN PERFORM public.child_get_tasks('synthetic-active'); RAISE EXCEPTION 'anon token accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;

-- Mirror production read policies relevant to child routing.
GRANT USAGE ON SCHEMA auth TO authenticated;
GRANT SELECT ON public.household_members,public.tasks TO authenticated;
ALTER TABLE public.household_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY members_read_own ON public.household_members FOR SELECT TO authenticated USING(user_id=(SELECT auth.uid()));
CREATE POLICY tasks_read ON public.tasks FOR SELECT TO authenticated USING(household_id IN (SELECT household_id FROM public.household_members WHERE user_id=(SELECT auth.uid()) AND role IN ('admin','adult')) AND (visibility='shared' OR owner_id=(SELECT auth.uid())));
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000011',false);
DO $$ BEGIN
IF (SELECT count(*) FROM public.household_members) IS DISTINCT FROM 1::bigint THEN RAISE EXCEPTION 'membership RLS'; END IF;
IF EXISTS(SELECT 1 FROM public.tasks) THEN RAISE EXCEPTION 'child direct tasks exposed'; END IF;
IF jsonb_array_length(public.child_get_tasks(NULL)->'tasks') IS DISTINCT FROM 2 THEN RAISE EXCEPTION 'child RPC RLS regression'; END IF;
END $$;
RESET ROLE;
