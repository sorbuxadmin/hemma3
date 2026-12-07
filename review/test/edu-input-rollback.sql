DO $$ BEGIN
    IF to_regprocedure('public.edu_input_events(uuid,text,jsonb)') IS NOT NULL
       OR (SELECT count(*) FROM hemma_private.edu_input_events) <> 2
    THEN RAISE EXCEPTION 'Rollback did not preserve data or close the RPC'; END IF;
END $$;
