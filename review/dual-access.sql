-- REVIEW ONLY. Do not execute against production without approval.
BEGIN;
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

    IF p_token IS NOT NULL THEN
SELECT a.household_id,a.user_id INTO STRICT v_household,v_child FROM hemma_private.validate_child_access(p_token) a;
ELSE
SELECT m.household_id,m.user_id INTO STRICT v_household,v_child FROM public.household_members m WHERE m.user_id=auth.uid() AND m.role='child' FOR SHARE;
END IF;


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
$function$
;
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

    IF p_token IS NOT NULL THEN
SELECT a.household_id,a.user_id INTO STRICT v_household,v_child FROM hemma_private.validate_child_access(p_token) a;
ELSE
SELECT m.household_id,m.user_id INTO STRICT v_household,v_child FROM public.household_members m WHERE m.user_id=auth.uid() AND m.role='child' FOR SHARE;
END IF;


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
$function$
;
CREATE OR REPLACE FUNCTION hemma_private.edu_algebra(p_token text, p_id uuid, p_moment text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare u uuid; begin if p_token is not null then select v.user_id into u from hemma_private.validate_child_access(p_token) v; else u:=auth.uid(); if not exists(select 1 from public.household_members m where m.user_id=u and m.role in ('adult','admin','child')) then raise exception 'Invalid access' using errcode='42501'; end if; end if; if u is null then raise exception 'Invalid access' using errcode='42501'; end if; if p_id is not null then if p_payload is null or jsonb_typeof(p_payload)<>'object' or octet_length(p_payload::text)>8192 or coalesce(p_payload->>'outcome','') not in ('independent','supported','incorrect') then raise exception 'Invalid payload'; end if; insert into hemma_private.edu_algebra_events(id,user_id,moment,payload) values(p_id,u,p_moment,p_payload) on conflict(id) do nothing; end if; return coalesce((select jsonb_object_agg(moment,stats) from (select moment,jsonb_build_object('independent',count(*) filter(where payload->>'outcome'='independent'),'supported',count(*) filter(where payload->>'outcome'='supported'),'incorrect',count(*) filter(where payload->>'outcome'='incorrect')) stats from hemma_private.edu_algebra_events where user_id=u group by moment)x),'{}'::jsonb); end $function$
;
CREATE OR REPLACE FUNCTION hemma_private.edu_geometry(p_token text, p_id uuid, p_moment text, p_payload jsonb)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$ declare u uuid; result jsonb; stage integer; n integer; total integer; begin if p_token is not null then select v.user_id into u from hemma_private.validate_child_access(p_token) v; else u:=auth.uid(); if not exists(select 1 from public.household_members m where m.user_id=u and m.role in ('adult','admin','child')) then raise exception 'Invalid access' using errcode='42501'; end if; end if; if u is null then raise exception 'Invalid access' using errcode='42501'; end if; perform pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(u::text,0)); if p_id is not null then if p_payload is null or jsonb_typeof(p_payload)<>'object' or octet_length(p_payload::text)>8192 or coalesce(p_payload->>'outcome','') not in ('independent','supported') or p_moment is null or length(p_moment)>128 or (p_payload->>'progress_stage' is not null and p_payload->>'progress_stage' !~ '^[0-7](id,user_id,moment,payload) values(p_id,u,p_moment,p_payload) on conflict(id) do nothing; end if; result := coalesce((select jsonb_object_agg(moment,stats) from (select moment,jsonb_build_object('independent',count(*) filter(where payload->>'outcome'='independent'),'supported',count(*) filter(where payload->>'outcome'='supported')) stats from hemma_private.edu_geometry_events where user_id=u group by moment) x),'{}'::jsonb); select count(*) into total from hemma_private.edu_geometry_events where user_id=u and payload->>'outcome' in ('independent','supported');
for stage in 0..6 loop
select count(*) into n from hemma_private.edu_geometry_events where user_id=u and payload->>'outcome'='independent' and payload->>'progress_stage'=stage::text;
if n<5 then return result || jsonb_build_object('_progress',jsonb_build_object('level',stage,'levelWins',n,'wins',total)); end if;
end loop;
return result || jsonb_build_object('_progress',jsonb_build_object('level',7,'levelWins',0,'wins',total));
end $function$
;
COMMIT;
) then raise exception 'Invalid payload'; end if; insert into hemma_private.edu_geometry_events(id,user_id,moment,payload) values(p_id,u,p_moment,p_payload) on conflict(id) do nothing; end if; result := coalesce((select jsonb_object_agg(moment,stats) from (select moment,jsonb_build_object('independent',count(*) filter(where payload->>'outcome'='independent'),'supported',count(*) filter(where payload->>'outcome'='supported')) stats from hemma_private.edu_geometry_events where user_id=u group by moment) x),'{}'::jsonb); select count(*) into total from hemma_private.edu_geometry_events where user_id=u and payload->>'outcome' in ('independent','supported');
for stage in 0..6 loop
select count(*) into n from hemma_private.edu_geometry_events where user_id=u and payload->>'outcome'='independent' and payload->>'progress_stage'=stage::text;
if n<5 then return result || jsonb_build_object('_progress',jsonb_build_object('level',stage,'levelWins',n,'wins',total)); end if;
end loop;
return result || jsonb_build_object('_progress',jsonb_build_object('level',7,'levelWins',0,'wins',total));
end $function$
;
COMMIT;
