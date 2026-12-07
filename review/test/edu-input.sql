GRANT USAGE ON SCHEMA auth TO authenticated;
INSERT INTO public.household_members VALUES ('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000013','adult');

DO $$
BEGIN
    IF has_function_privilege('anon', 'public.edu_input_events(uuid,text,jsonb)', 'execute')
       OR has_table_privilege('authenticated', 'hemma_private.edu_input_events', 'SELECT,INSERT,UPDATE,DELETE')
    THEN RAISE EXCEPTION 'Unexpected grants'; END IF;
END $$;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000011',false);
DO $$
DECLARE
    answers jsonb;
    stored jsonb;
    event_id uuid := '00000000-0000-0000-0000-000000000099';
BEGIN
    IF public.edu_input_events() <> '[]'::jsonb THEN RAISE EXCEPTION 'Unexpected initial history'; END IF;
    SELECT jsonb_agg(jsonb_build_object('question','question-' || n,'moment','history','choice','a','correct',true))
    INTO answers FROM generate_series(1,10) AS n;
    stored := jsonb_build_object('mode','short','revision',1,'answers',answers);
    PERFORM public.edu_input_events(event_id,'history-pilot',stored);
    PERFORM public.edu_input_events(event_id,'history-pilot',stored);
    IF jsonb_array_length(public.edu_input_events()) <> 1 THEN RAISE EXCEPTION 'Duplicate insert'; END IF;
    IF public.edu_input_events()->0->'payload' <> stored THEN RAISE EXCEPTION 'Bad roundtrip'; END IF;
    BEGIN
        PERFORM public.edu_input_events(event_id,'another-section',stored);
        RAISE EXCEPTION 'Accepted reused ID';
    EXCEPTION WHEN unique_violation THEN NULL;
    END;
    BEGIN
        PERFORM public.edu_input_events(gen_random_uuid(),'history-pilot',stored || '{"answers":[]}'::jsonb);
        RAISE EXCEPTION 'Accepted invalid payload';
    EXCEPTION WHEN invalid_parameter_value THEN NULL;
    END;
END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000013',false);
DO $$
BEGIN
    IF public.edu_input_events() <> '[]'::jsonb THEN RAISE EXCEPTION 'Cross-household leak'; END IF;
    PERFORM public.edu_input_events('00000000-0000-0000-0000-000000000099','other-section',
        '{"mode":"card","revision":1,"answers":[{"question":"card-1","moment":"history","rating":"repeat"}]}'::jsonb);
    IF public.edu_input_events()->0->>'section' <> 'other-section' THEN RAISE EXCEPTION 'Cross-user collision'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000012',false);
DO $$ BEGIN
    IF public.edu_input_events() <> '[]'::jsonb THEN RAISE EXCEPTION 'Same-household leak'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000014',false);
DO $$ BEGIN
    BEGIN
        PERFORM public.edu_input_events();
        RAISE EXCEPTION 'Non-member accepted';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
END $$;
RESET ROLE;
