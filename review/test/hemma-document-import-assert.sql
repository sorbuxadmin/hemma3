INSERT INTO hemma_private.family_inbox_import_subjects VALUES
 ('00000000-0000-0000-0000-000000000001','Unikum','Testbarn'),
 ('00000000-0000-0000-0000-000000000001','Pysslingen','Annat testbarn');

SET ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000011',false);
DO $$
DECLARE home uuid := '00000000-0000-0000-0000-000000000001';
  published date := (now() AT TIME ZONE 'Europe/Stockholm')::date;
  saved jsonb; repeat_save jsonb; row_data jsonb;
  request_id uuid := '00000000-0000-0000-0000-000000000200';
BEGIN
  IF has_column_privilege('authenticated','public.tasks','id','INSERT')
  THEN RAISE EXCEPTION 'Task ID insert permission was broadened'; END IF;
  IF public.family_inbox_import_task(home,request_id,'Betala räkning','Kontrollera beloppet',published+2) IS DISTINCT FROM request_id
  THEN RAISE EXCEPTION 'General task was not created'; END IF;
  IF public.family_inbox_import_task(home,request_id,'Betala räkning','Kontrollera beloppet',published+2) IS DISTINCT FROM request_id
  THEN RAISE EXCEPTION 'Retry did not return the existing task'; END IF;
  IF (SELECT count(*) FROM public.tasks WHERE id=request_id AND visibility='shared'
        AND title='Betala räkning' AND description='Kontrollera beloppet' AND owner_id IS NULL)<>1
  THEN RAISE EXCEPTION 'Retry did not keep one shared general task'; END IF;
  IF jsonb_array_length(public.family_inbox_import_options(home))<>2 THEN RAISE EXCEPTION 'Missing sources'; END IF;
  saved := public.family_inbox_import_save(home,'Unikum','Testbarn',repeat('a',64),'Veckobrev',
    'Syntetisk sammanfattning',published,NULL,'Packa väskan',published+2);
  repeat_save := public.family_inbox_import_save(home,'Unikum','Testbarn',repeat('a',64),'Ändrad rubrik',
    'Syntetisk sammanfattning',published,NULL,'Packa väskan',published+2);
  IF saved->>'duplicate'<>'false' OR repeat_save->>'duplicate'<>'true' THEN RAISE EXCEPTION 'Deduplication failed'; END IF;
  SELECT item INTO STRICT row_data FROM jsonb_array_elements(public.family_inbox_list(home)) item WHERE item->>'id'=saved->>'id';
  IF row_data->>'is_new'<>'false' OR row_data->>'title'<>'Veckobrev' THEN RAISE EXCEPTION 'Invalid saved row'; END IF;

  BEGIN
    PERFORM public.family_inbox_import_save(home,'Pysslingen','Testbarn',repeat('a',64),'Fel källa',
      'Syntetisk sammanfattning',published,NULL,NULL,NULL);
    RAISE EXCEPTION 'Child allowed in wrong source';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;

  PERFORM set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000012',false);
  SELECT item INTO STRICT row_data FROM jsonb_array_elements(public.family_inbox_list(home)) item WHERE item->>'id'=saved->>'id';
  IF row_data->>'is_new'<>'true' THEN RAISE EXCEPTION 'Other adult cannot see a new item'; END IF;
  IF public.family_inbox_create_task(home,(saved->>'id')::uuid,1,'Packa väskan',published+2) IS NULL
  THEN RAISE EXCEPTION 'Task creation failed'; END IF;

  BEGIN
    PERFORM public.family_inbox_import_task(home,request_id,'Ny uppgift',NULL,NULL);
    RAISE EXCEPTION 'Second adult reused first adult task request';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  PERFORM set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000013',false);
  BEGIN
    PERFORM public.family_inbox_import_options(home);
    RAISE EXCEPTION 'Child allowed to read import options';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  BEGIN
    PERFORM public.family_inbox_import_task(home,gen_random_uuid(),'Barnuppgift',NULL,NULL);
    RAISE EXCEPTION 'Child can create import task';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
  PERFORM set_config('request.jwt.claim.sub','00000000-0000-0000-0000-000000000021',false);
  BEGIN
    PERFORM public.family_inbox_import_save(home,'Unikum','Testbarn',repeat('b',64),'Fel hushåll',
      'Syntetisk sammanfattning',published,NULL,NULL,NULL);
    RAISE EXCEPTION 'Cross-household import allowed';
  EXCEPTION WHEN insufficient_privilege THEN NULL;
  END;
END $$;
RESET ROLE;

SET ROLE anon;
DO $$ BEGIN
  PERFORM public.family_inbox_import_options('00000000-0000-0000-0000-000000000001');
  RAISE EXCEPTION 'Anonymous option access allowed';
EXCEPTION WHEN insufficient_privilege THEN NULL;
END $$;
RESET ROLE;
