SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000011',false);

DO $$
DECLARE
  home uuid := '00000000-0000-0000-0000-000000000001';
  other_home uuid := '00000000-0000-0000-0000-000000000002';
  first_adult uuid := '00000000-0000-0000-0000-000000000011';
  second_adult uuid := '00000000-0000-0000-0000-000000000012';
  child uuid := '00000000-0000-0000-0000-000000000013';
  outsider uuid := '00000000-0000-0000-0000-000000000021';
  source_id uuid := '00000000-0000-0000-0000-000000000101';
  linked_task uuid;
  rejected_owner uuid;
BEGIN
  SELECT (item->>'task_id')::uuid INTO STRICT linked_task
  FROM jsonb_array_elements(public.family_inbox_list(home)) item WHERE item->>'id'=source_id::text;
  IF linked_task IS NULL THEN RAISE EXCEPTION 'Missing existing linked task'; END IF;
  IF public.family_inbox_task_owners(home,linked_task) IS DISTINCT FROM ARRAY[first_adult,second_adult]
    OR public.family_inbox_task_owners(home,gen_random_uuid()) IS NOT NULL
  THEN RAISE EXCEPTION 'Wrong linked-task assignees'; END IF;

  UPDATE public.tasks SET owner_id=second_adult WHERE id=linked_task;
  PERFORM set_config('request.jwt.claim.sub',second_adult::text,true);
  IF NOT EXISTS (SELECT 1 FROM public.tasks WHERE id=linked_task AND owner_id=second_adult AND visibility='shared')
  THEN RAISE EXCEPTION 'Assigned task is missing'; END IF;
  IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements(public.family_inbox_list(home)) item
                 WHERE item->>'id'=source_id::text AND item->>'task_id'=linked_task::text)
  THEN RAISE EXCEPTION 'Existing link is missing'; END IF;
  UPDATE public.tasks SET owner_id=NULL WHERE id=linked_task;

  FOREACH rejected_owner IN ARRAY ARRAY[child,outsider] LOOP
    BEGIN
      UPDATE public.tasks SET owner_id=rejected_owner WHERE id=linked_task;
      RAISE EXCEPTION 'Invalid assignee was accepted';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
  END LOOP;
  BEGIN
    UPDATE public.tasks SET visibility='private' WHERE id=linked_task;
    RAISE EXCEPTION 'Linked task was made private';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    UPDATE public.tasks SET household_id=other_home WHERE id=linked_task;
    RAISE EXCEPTION 'Linked task changed household';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  FOREACH rejected_owner IN ARRAY ARRAY[child,outsider] LOOP
    PERFORM set_config('request.jwt.claim.sub',rejected_owner::text,true);
    BEGIN
      PERFORM public.family_inbox_task_owners(home,linked_task);
      RAISE EXCEPTION 'Unauthorized member could look up assignees';
    EXCEPTION WHEN insufficient_privilege THEN NULL;
    END;
  END LOOP;
END $$;
RESET ROLE;
