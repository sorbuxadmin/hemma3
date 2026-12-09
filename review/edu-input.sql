BEGIN;

CREATE TABLE IF NOT EXISTS hemma_private.edu_input_events (
    user_id uuid NOT NULL,
    id uuid NOT NULL,
    section text NOT NULL,
    payload jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    PRIMARY KEY (user_id, id)
);
CREATE INDEX IF NOT EXISTS edu_input_events_recent
    ON hemma_private.edu_input_events (user_id, created_at DESC, id);
ALTER TABLE hemma_private.edu_input_events ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON hemma_private.edu_input_events FROM PUBLIC, anon, authenticated;

CREATE FUNCTION hemma_private.edu_input_events(p_id uuid DEFAULT NULL, p_moment text DEFAULT NULL, p_payload jsonb DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    caller uuid := auth.uid();
    entry jsonb;
    mode text := p_payload ->> 'mode';
    expected_count integer;
BEGIN
    IF caller IS NULL OR NOT EXISTS (
        SELECT 1 FROM public.household_members m
        WHERE m.user_id = caller AND m.role IN ('admin', 'adult', 'child')
    ) THEN
        RAISE EXCEPTION 'Access denied' USING ERRCODE = '42501';
    END IF;

    IF p_id IS NOT NULL OR p_moment IS NOT NULL OR p_payload IS NOT NULL THEN
        expected_count := CASE mode WHEN 'short' THEN 10 WHEN 'long' THEN 30 WHEN 'card' THEN 1 END;
        IF p_id IS NULL OR p_moment IS NULL OR length(p_moment) > 80 OR p_moment !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
           OR jsonb_typeof(p_payload) IS DISTINCT FROM 'object' OR octet_length(p_payload::text) > 16000
           OR expected_count IS NULL OR jsonb_typeof(p_payload -> 'revision') IS DISTINCT FROM 'number'
           OR coalesce(p_payload ->> 'revision', '') !~ '^[1-9][0-9]{0,8}$'
           OR jsonb_typeof(p_payload -> 'answers') IS DISTINCT FROM 'array'
           OR p_payload - ARRAY['mode', 'revision', 'answers'] <> '{}'::jsonb
        THEN
            RAISE EXCEPTION 'Invalid event' USING ERRCODE = '22023';
        END IF;
        IF jsonb_array_length(p_payload -> 'answers') <> expected_count
           OR (SELECT count(DISTINCT value ->> 'question') FROM jsonb_array_elements(p_payload -> 'answers')) <> expected_count
        THEN
            RAISE EXCEPTION 'Invalid answers' USING ERRCODE = '22023';
        END IF;
        FOR entry IN SELECT value FROM jsonb_array_elements(p_payload -> 'answers') LOOP
            IF jsonb_typeof(entry) IS DISTINCT FROM 'object'
               OR coalesce(entry ->> 'question', '') !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
               OR coalesce(entry ->> 'moment', '') !~ '^[a-z0-9]+(-[a-z0-9]+)*$'
               OR length(entry ->> 'question') > 80 OR length(entry ->> 'moment') > 80
               OR (mode = 'card' AND (
                    coalesce(entry ->> 'rating', '') NOT IN ('remembered', 'repeat')
                    OR entry - ARRAY['question', 'moment', 'rating'] <> '{}'::jsonb
               ))
               OR (mode <> 'card' AND (
                    coalesce(entry ->> 'choice', '') !~ '^[a-z0-9]+(-[a-z0-9]+)*$' OR length(entry ->> 'choice') > 24
                    OR jsonb_typeof(entry -> 'correct') IS DISTINCT FROM 'boolean'
                    OR entry - ARRAY['question', 'moment', 'choice', 'correct'] <> '{}'::jsonb
               ))
            THEN
                RAISE EXCEPTION 'Invalid answer' USING ERRCODE = '22023';
            END IF;
        END LOOP;
        INSERT INTO hemma_private.edu_input_events (user_id, id, section, payload)
        VALUES (caller, p_id, p_moment, p_payload)
        ON CONFLICT (user_id, id) DO NOTHING;
        IF NOT EXISTS (
            SELECT 1 FROM hemma_private.edu_input_events e
            WHERE e.user_id = caller AND e.id = p_id AND e.section = p_moment AND e.payload = p_payload
        ) THEN
            RAISE EXCEPTION 'Event ID already used' USING ERRCODE = '23505';
        END IF;
    END IF;

    RETURN coalesce((
        SELECT jsonb_agg(jsonb_build_object('id', e.id, 'section', e.section, 'at', e.created_at, 'payload', e.payload)
                         ORDER BY e.created_at DESC, e.id)
        FROM (
            SELECT id, section, created_at, payload
            FROM hemma_private.edu_input_events
            WHERE user_id = caller
            ORDER BY created_at DESC, id
            LIMIT 200
        ) e
    ), '[]'::jsonb);
END;
$$;

CREATE FUNCTION public.edu_input_events(p_id uuid DEFAULT NULL, p_moment text DEFAULT NULL, p_payload jsonb DEFAULT NULL)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path = ''
AS $$ SELECT hemma_private.edu_input_events(p_id, p_moment, p_payload) $$;

GRANT USAGE ON SCHEMA hemma_private TO authenticated;
REVOKE ALL ON FUNCTION hemma_private.edu_input_events(uuid, text, jsonb), public.edu_input_events(uuid, text, jsonb)
    FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION hemma_private.edu_input_events(uuid, text, jsonb), public.edu_input_events(uuid, text, jsonb)
    TO authenticated;
COMMIT;
