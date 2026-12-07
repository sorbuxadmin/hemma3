BEGIN;

-- Category writes are scoped by membership; IDs and household assignment stay immutable.
GRANT INSERT (household_id, name), UPDATE (name) ON public.categories TO authenticated;
CREATE POLICY topics_insert ON public.categories FOR INSERT TO authenticated WITH CHECK (
    name = btrim(name) AND length(name) BETWEEN 1 AND 80
    AND EXISTS (
        SELECT 1 FROM public.household_members m
        WHERE m.household_id = categories.household_id
          AND m.user_id = (SELECT auth.uid()) AND m.role IN ('adult', 'admin')
    )
);
CREATE POLICY topics_rename ON public.categories FOR UPDATE TO authenticated
    USING (EXISTS (
        SELECT 1 FROM public.household_members m
        WHERE m.household_id = categories.household_id
          AND m.user_id = (SELECT auth.uid()) AND m.role IN ('adult', 'admin')
    ))
    WITH CHECK (
        name = btrim(name) AND length(name) BETWEEN 1 AND 80
        AND EXISTS (
            SELECT 1 FROM public.household_members m
            WHERE m.household_id = categories.household_id
              AND m.user_id = (SELECT auth.uid()) AND m.role IN ('adult', 'admin')
        )
    );

GRANT INSERT (description), UPDATE (description) ON public.tasks TO authenticated;

CREATE OR REPLACE FUNCTION hemma_private.child_get_tasks(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_household uuid;
    v_child uuid;
    v_name text;
    v_color text;
    v_tasks jsonb;

    v_today date :=
        (now() AT TIME ZONE 'Europe/Stockholm')::date;

BEGIN

    -- Validera personlig atkomstnyckel

    IF p_token IS NOT NULL THEN RAISE EXCEPTION 'Invalid access' USING ERRCODE='42501'; END IF;
SELECT m.household_id,m.user_id INTO STRICT v_household,v_child FROM public.household_members m WHERE m.user_id=auth.uid() AND m.role='child' FOR SHARE;


    -- Hamta barnets profil

    SELECT p.display_name, p.color
    INTO STRICT v_name, v_color
    FROM public.profiles p
    WHERE p.id = v_child;


    -- Hamta endast barnets tilldelade uppgifter

    SELECT COALESCE(
        jsonb_agg(
            jsonb_build_object(
                'id', t.id,
                'title', t.title,
                'description', t.description,
                'due_date', t.due_date,
                'recurring',
                    t.recurrence_type <> 'none',
                'done',
                    CASE
                        WHEN t.recurrence_type = 'none'
                        THEN t.status = 'done'
                        ELSE EXISTS (
                            SELECT 1
                            FROM public.task_completions c
                            WHERE c.task_id = t.id
                            AND c.occurrence_date = v_today
                        )
                    END,
                'upcoming',
                    t.recurrence_type = 'none'
                    AND t.due_date IS NOT NULL
                    AND t.due_date > v_today
                    AND t.status <> 'done'
            )
            ORDER BY
                t.due_date NULLS LAST,
                t.created_at,
                t.id
        ),
        '[]'::jsonb
    )
    INTO v_tasks
    FROM public.tasks t
    WHERE t.household_id = v_household
    AND t.owner_id = v_child
    AND t.visibility = 'shared'

    AND (
        (
            t.recurrence_type = 'none'
            AND (
                t.status <> 'done'
                OR (
                    t.completed_at
                    AT TIME ZONE 'Europe/Stockholm'
                )::date = v_today
            )
        )
        OR
        (
            t.recurrence_type IN ('daily', 'weekly')
            AND t.status <> 'done'
            AND t.recurrence_start <= v_today
            AND (
                t.recurrence_type = 'daily'
                OR (
                    t.recurrence_type = 'weekly'
                    AND EXTRACT(
                        ISODOW FROM v_today
                    )::smallint = ANY(t.recurrence_days)
                )
            )
        )
    );


    RETURN jsonb_build_object(
        'display_name', v_name,
        'color', v_color,
        'today', v_today,
        'tasks', v_tasks
    );

END;
$function$;

-- Only the database operator may execute provisioning. Auth handles invitations separately.
CREATE FUNCTION hemma_private.provision_household(
    p_owner uuid,
    p_household_name text,
    p_display_name text,
    p_topics text[] DEFAULT ARRAY['Hem', 'Inköp', 'Underhåll', 'Ekonomi', 'Administration', 'Övrigt']
) RETURNS uuid
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
DECLARE
    v_household uuid;
BEGIN
    IF nullif(btrim(p_household_name), '') IS NULL
       OR nullif(btrim(p_display_name), '') IS NULL
       OR coalesce(cardinality(p_topics), 0) = 0
       OR EXISTS (
           SELECT 1 FROM unnest(p_topics) AS topic(name)
           WHERE name IS NULL OR length(btrim(name)) NOT BETWEEN 1 AND 80
       )
       OR (SELECT count(DISTINCT btrim(name)) FROM unnest(p_topics) AS topic(name)) <> cardinality(p_topics)
    THEN
        RAISE EXCEPTION 'Invalid household, profile or topic names' USING ERRCODE = '22023';
    END IF;

    PERFORM 1 FROM auth.users WHERE id = p_owner FOR UPDATE;
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Auth account required' USING ERRCODE = '22023';
    END IF;

    -- Serialize membership changes while checking that this account is unassigned.
    LOCK TABLE public.household_members IN SHARE ROW EXCLUSIVE MODE;
    IF EXISTS (SELECT 1 FROM public.household_members WHERE user_id = p_owner) THEN
        RAISE EXCEPTION 'Auth account already belongs to a household' USING ERRCODE = '23505';
    END IF;

    INSERT INTO public.households (name) VALUES (btrim(p_household_name))
    RETURNING id INTO v_household;
    INSERT INTO public.profiles (id, display_name) VALUES (p_owner, btrim(p_display_name))
    ON CONFLICT (id) DO NOTHING;
    INSERT INTO public.household_members (household_id, user_id, role)
    VALUES (v_household, p_owner, 'admin');
    INSERT INTO public.categories (household_id, name)
    SELECT v_household, btrim(name) FROM unnest(p_topics) AS topic(name);
    RETURN v_household;
END;
$$;

REVOKE ALL ON FUNCTION hemma_private.provision_household(uuid, text, text, text[])
FROM PUBLIC, anon, authenticated, service_role;
COMMIT;
