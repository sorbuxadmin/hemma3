DO $$ DECLARE a jsonb; b jsonb; BEGIN
PERFORM set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000011',true);
FOR i IN 1..5 LOOP
a:=hemma_private.edu_geometry(NULL,gen_random_uuid(),'rect:A','{"outcome":"independent","progress_stage":0}');
END LOOP;
IF a->'_progress'->>'level' <> '1' THEN RAISE EXCEPTION 'stage failed'; END IF;
b:=hemma_private.edu_geometry('synthetic-active',NULL,NULL,NULL);
IF a IS DISTINCT FROM b THEN RAISE EXCEPTION 'identity mismatch'; END IF;
PERFORM set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000012',true);
b:=hemma_private.edu_geometry(NULL,NULL,NULL,NULL);
IF b->'_progress'->>'wins' <> '0' THEN RAISE EXCEPTION 'cross user leakage'; END IF;
PERFORM set_config('request.jwt.claim.sub','',true);
BEGIN PERFORM hemma_private.edu_geometry(NULL,NULL,NULL,NULL); RAISE EXCEPTION 'anonymous accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
BEGIN PERFORM hemma_private.edu_geometry('revoked',NULL,NULL,NULL); RAISE EXCEPTION 'revoked accepted'; EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
