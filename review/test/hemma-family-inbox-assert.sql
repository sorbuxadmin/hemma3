INSERT INTO hemma_private.family_inbox_households VALUES ('00000000-0000-0000-0000-000000000001');
INSERT INTO hemma_private.family_inbox_items(id,household_id,source,source_key,original_on,subject,title,summary,event_on,task_title,task_due) VALUES
 ('00000000-0000-0000-0000-000000000101','00000000-0000-0000-0000-000000000001','Unikum','synthetic-1',
  (now() AT TIME ZONE 'Europe/Stockholm')::date,'Testbarn','Utflykt','Ta med matsäck',
  (now() AT TIME ZONE 'Europe/Stockholm')::date+5,'Packa matsäck',(now() AT TIME ZONE 'Europe/Stockholm')::date+4),
 ('00000000-0000-0000-0000-000000000102','00000000-0000-0000-0000-000000000001','Unikum','synthetic-2',
  (now() AT TIME ZONE 'Europe/Stockholm')::date,'Testbarn','Nästa termin','Framtida info',
  (now() AT TIME ZONE 'Europe/Stockholm')::date+20,NULL,NULL);

SET ROLE anon;
DO $$ BEGIN
  PERFORM public.family_inbox_list('00000000-0000-0000-0000-000000000001');
  RAISE EXCEPTION 'Anonymous read was allowed';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;
RESET ROLE;

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000011',false);
DO $$
DECLARE household uuid := '00000000-0000-0000-0000-000000000001';
  item uuid := '00000000-0000-0000-0000-000000000101';
  rows jsonb; task uuid;
BEGIN
  rows := public.family_inbox_list(household);
  IF jsonb_array_length(rows)<>1 OR rows->0->>'is_new'<>'true' THEN RAISE EXCEPTION 'Incorrect personal unread count or horizon'; END IF;
  PERFORM public.family_inbox_mark_seen(household,jsonb_build_array(jsonb_build_object('id',item,'revision',1)));
  IF public.family_inbox_list(household)->0->>'is_new'<>'false' THEN RAISE EXCEPTION 'Read marker did not persist'; END IF;
  task := public.family_inbox_create_task(household,item,1,'Förbered matsäck',NULL);
  IF task IS NULL THEN RAISE EXCEPTION 'Task missing'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.tasks WHERE id=task AND owner_id IS NULL AND visibility='shared') THEN RAISE EXCEPTION 'Task is not shared'; END IF;
END $$;

SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000012',false);
DO $$
DECLARE household uuid := '00000000-0000-0000-0000-000000000001';
  item uuid := '00000000-0000-0000-0000-000000000101';
  rows jsonb := public.family_inbox_list(household);
  task uuid := (rows->0->>'task_id')::uuid;
BEGIN
  IF rows->0->>'is_new'<>'true' OR task IS NULL THEN RAISE EXCEPTION 'Second adult state incorrect'; END IF;
  IF public.family_inbox_create_task(household,item,1,'Duplicate',NULL) IS DISTINCT FROM task
     OR (SELECT count(*) FROM public.tasks)<>1 THEN RAISE EXCEPTION 'Duplicate task'; END IF;
  UPDATE public.tasks SET status='done' WHERE id=task;
  IF public.family_inbox_list(household)->0->>'task_status'<>'done' THEN RAISE EXCEPTION 'Completion not shared'; END IF;
  BEGIN
    UPDATE public.tasks SET owner_id='00000000-0000-0000-0000-000000000013' WHERE id=task;
    RAISE EXCEPTION 'Task assignment to child was allowed';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;

SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000013',false);
DO $$ BEGIN
  PERFORM public.family_inbox_list('00000000-0000-0000-0000-000000000001');
  RAISE EXCEPTION 'Child read was allowed';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;

SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000021',false);
DO $$ BEGIN
  IF public.family_inbox_list('00000000-0000-0000-0000-000000000002') IS NOT NULL
  THEN RAISE EXCEPTION 'Inbox was visible in a non-enabled household'; END IF;
  PERFORM public.family_inbox_create_task('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000101',1,'Wrong household',NULL);
  RAISE EXCEPTION 'Cross-household write was allowed';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;
RESET ROLE;

UPDATE hemma_private.family_inbox_items SET revision=2 WHERE id='00000000-0000-0000-0000-000000000101';
SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000011',false);
DO $$ BEGIN
  PERFORM public.family_inbox_mark_seen('00000000-0000-0000-0000-000000000001',
    '[{"id":"00000000-0000-0000-0000-000000000101","revision":1}]');
  IF public.family_inbox_list('00000000-0000-0000-0000-000000000001')->0->>'is_new'<>'true'
  THEN RAISE EXCEPTION 'Stale read incorrectly hid a newer revision'; END IF;
END $$;
RESET ROLE;
