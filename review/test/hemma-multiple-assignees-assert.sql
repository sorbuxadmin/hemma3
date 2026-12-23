SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000011',false);

DO $$
DECLARE
  home uuid := '00000000-0000-0000-0000-000000000001';
  adult uuid := '00000000-0000-0000-0000-000000000011';
  child uuid := '00000000-0000-0000-0000-000000000013';
  outsider uuid := '00000000-0000-0000-0000-000000000021';
  linked uuid;
  joint uuid;
BEGIN
  INSERT INTO public.tasks(household_id,owner_id,additional_owner_ids,title,created_by,visibility,priority)
  VALUES(home,adult,ARRAY[child],'Gemensam testuppgift',adult,'shared','normal') RETURNING id INTO joint;
  BEGIN
    UPDATE public.tasks SET additional_owner_ids=ARRAY[outsider] WHERE id=joint;
    RAISE EXCEPTION 'Outsider became co-assignee';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    UPDATE public.tasks SET additional_owner_ids=ARRAY[adult] WHERE id=joint;
    RAISE EXCEPTION 'Duplicate assignee was accepted';
  EXCEPTION WHEN invalid_parameter_value THEN NULL;
  END;
  SELECT (item->>'task_id')::uuid INTO STRICT linked
  FROM jsonb_array_elements(public.family_inbox_list(home)) item WHERE item->>'task_id' IS NOT NULL;
  BEGIN
    UPDATE public.tasks SET owner_id=adult,additional_owner_ids=ARRAY[child] WHERE id=linked;
    RAISE EXCEPTION 'Child could be co-assigned a linked inbox task';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  PERFORM set_config('request.jwt.claim.sub',child::text,true);
  IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements(hemma_private.child_get_tasks(NULL)->'tasks') t WHERE t->>'id'=joint::text)
  THEN RAISE EXCEPTION 'Child could not see joint task'; END IF;
  IF hemma_private.child_set_done(NULL,joint,true) IS DISTINCT FROM true
  THEN RAISE EXCEPTION 'Child could not complete joint task'; END IF;
  PERFORM set_config('request.jwt.claim.sub',adult::text,true);
  IF NOT EXISTS (SELECT 1 FROM public.tasks WHERE id=joint AND status='done' AND owner_id=adult AND additional_owner_ids=ARRAY[child])
  THEN RAISE EXCEPTION 'Adult could not see the same completed task'; END IF;
END $$;
RESET ROLE;
