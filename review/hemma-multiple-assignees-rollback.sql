BEGIN;

-- Keep the column and assignees so a later release can restore full support.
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

CREATE OR REPLACE FUNCTION hemma_private.child_set_done(p_token text, p_task_id uuid, p_done boolean)
 RETURNS boolean
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
    v_household uuid;
    v_child uuid;
    v_task public.tasks%ROWTYPE;

    v_today date :=
        (now() AT TIME ZONE 'Europe/Stockholm')::date;

BEGIN

    -- Validera personlig atkomstnyckel

    IF p_token IS NOT NULL THEN RAISE EXCEPTION 'Invalid access' USING ERRCODE='42501'; END IF;
SELECT m.household_id,m.user_id INTO STRICT v_household,v_child FROM public.household_members m WHERE m.user_id=auth.uid() AND m.role='child' FOR SHARE;


    -- Kontrollera parametrar

    IF p_task_id IS NULL
    OR p_done IS NULL
    THEN
        RAISE EXCEPTION 'Invalid parameters'
        USING ERRCODE = '22023';
    END IF;


    -- Kontrollera uppgiftens agare
    -- Las raden under andringen

    SELECT t.*
    INTO v_task
    FROM public.tasks t
    WHERE t.id = p_task_id
    AND t.household_id = v_household
    AND t.owner_id = v_child
    AND t.visibility = 'shared'
    FOR UPDATE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Access denied'
        USING ERRCODE = '42501';
    END IF;


    -- ENGANGSUPPGIFT

    IF v_task.recurrence_type = 'none' THEN

        -- Tillat endast dagens avprickningar
        -- att angra eller upprepa

        IF v_task.status = 'done'
        AND (
            (
                v_task.completed_at
                AT TIME ZONE 'Europe/Stockholm'
            )::date
            IS DISTINCT FROM v_today
        )
        THEN
            RAISE EXCEPTION 'Task already closed'
            USING ERRCODE = '42501';
        END IF;


        -- Uppdatera endast status

        UPDATE public.tasks
        SET status = CASE
            WHEN p_done THEN 'done'
            ELSE 'todo'
        END
        WHERE id = p_task_id
        AND status IS DISTINCT FROM
            CASE
                WHEN p_done THEN 'done'
                ELSE 'todo'
            END;

        RETURN p_done;

    END IF;


    -- ATERKOMMANDE UPPGIFT

    IF v_task.status = 'done'
    OR v_task.recurrence_start IS NULL
    OR v_task.recurrence_start > v_today
    OR v_task.recurrence_type NOT IN (
        'daily', 'weekly'
    )
    THEN
        RAISE EXCEPTION 'Task not active'
        USING ERRCODE = '42501';
    END IF;


    -- Kontrollera veckodag

    IF v_task.recurrence_type = 'weekly'
    AND NOT COALESCE(
        EXTRACT(
            ISODOW FROM v_today
        )::smallint = ANY(
            v_task.recurrence_days
        ),
        false
    )
    THEN
        RAISE EXCEPTION 'Task not scheduled today'
        USING ERRCODE = '42501';
    END IF;


    -- Registrera eller angra dagens avprickning

    IF p_done THEN

        INSERT INTO public.task_completions (
            task_id,
            occurrence_date,
            completed_by
        )
        VALUES (
            p_task_id,
            v_today,
            v_child
        )
        ON CONFLICT (
            task_id,
            occurrence_date
        )
        DO NOTHING;

    ELSE

        DELETE FROM public.task_completions
        WHERE task_id = p_task_id
        AND occurrence_date = v_today;

    END IF;

    RETURN p_done;

END;
$function$;

COMMIT;
