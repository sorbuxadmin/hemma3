DO $$ BEGIN
  IF to_regprocedure('public.edu_home()') IS NOT NULL
    OR to_regprocedure('hemma_private.edu_allowed()') IS NOT NULL
    OR to_regclass('hemma_private.edu_members') IS NULL
  THEN RAISE EXCEPTION 'EDU access rollback failed'; END IF;
END $$;
