BEGIN;

CREATE TABLE hemma_private.family_inbox_import_subjects (
  household_id uuid NOT NULL REFERENCES hemma_private.family_inbox_households(household_id) ON DELETE CASCADE,
  source text NOT NULL CHECK (source IN ('Unikum', 'Pysslingen')),
  subject text NOT NULL CHECK (length(subject) BETWEEN 1 AND 80 AND btrim(subject)=subject AND subject<>'Familjen'),
  PRIMARY KEY (household_id,source,subject)
);
ALTER TABLE hemma_private.family_inbox_import_subjects ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON hemma_private.family_inbox_import_subjects FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION hemma_private.family_inbox_import_options(p_household uuid)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$
BEGIN
  PERFORM hemma_private.require_family_inbox_adult(p_household);
  RETURN (SELECT coalesce(jsonb_agg(jsonb_build_object('source',source,'subject',subject) ORDER BY source,subject),'[]')
    FROM hemma_private.family_inbox_import_subjects WHERE household_id=p_household);
END;
$$;

CREATE FUNCTION hemma_private.family_inbox_import_save(p_household uuid,p_source text,p_subject text,
  p_fingerprint text,p_title text,p_summary text,p_original_on date,p_event_on date,p_task_title text,p_task_due date)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$
DECLARE
  actor uuid := hemma_private.require_family_inbox_adult(p_household);
  today date := (now() AT TIME ZONE 'Europe/Stockholm')::date;
  source_ref text;
  item uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM hemma_private.family_inbox_import_subjects s
    WHERE s.household_id=p_household AND s.source=p_source AND (p_subject IS NULL OR s.subject=p_subject))
  THEN RAISE EXCEPTION 'Invalid import source or subject' USING ERRCODE='42501'; END IF;
  IF p_fingerprint IS NULL OR p_fingerprint !~ '^[0-9a-f]{64}$'
    OR p_original_on IS NULL OR p_original_on>today OR p_original_on<DATE '2026-12-01'
    OR p_original_on+INTERVAL '24 months'<=today
    OR (p_task_due IS NOT NULL AND p_task_title IS NULL)
  THEN RAISE EXCEPTION 'Invalid import fields' USING ERRCODE='22023'; END IF;

  source_ref := 'manual:' || p_fingerprint || ':' || md5(coalesce(p_subject,'Familjen'));
  INSERT INTO hemma_private.family_inbox_items
    (household_id,source,source_key,original_on,subject,title,summary,event_on,important,task_title,task_due)
  VALUES (p_household,p_source,source_ref,p_original_on,coalesce(p_subject,'Familjen'),
    btrim(p_title),btrim(p_summary),p_event_on,true,btrim(p_task_title),p_task_due)
  ON CONFLICT (household_id,source,source_key) DO NOTHING
  RETURNING id INTO item;
  IF item IS NULL THEN
    RETURN jsonb_build_object('duplicate',true);
  END IF;
  INSERT INTO hemma_private.family_inbox_seen(item_id,user_id,revision) VALUES (item,actor,1);
  RETURN jsonb_build_object('id',item,'duplicate',false);
END;
$$;

CREATE FUNCTION public.family_inbox_import_options(p_household uuid)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path=''
AS $$ SELECT hemma_private.family_inbox_import_options(p_household) $$;

CREATE FUNCTION public.family_inbox_import_save(p_household uuid,p_source text,p_subject text,
  p_fingerprint text,p_title text,p_summary text,p_original_on date,p_event_on date,p_task_title text,p_task_due date)
RETURNS jsonb LANGUAGE sql SECURITY INVOKER SET search_path=''
AS $$ SELECT hemma_private.family_inbox_import_save(p_household,p_source,p_subject,p_fingerprint,
  p_title,p_summary,p_original_on,p_event_on,p_task_title,p_task_due) $$;

CREATE FUNCTION hemma_private.family_inbox_import_task(p_household uuid,p_request uuid,p_title text,p_note text,p_due date)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$
DECLARE
  actor uuid := hemma_private.require_family_inbox_adult(p_household);
  task_id uuid;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM hemma_private.family_inbox_households WHERE household_id=p_household)
  THEN RAISE EXCEPTION 'Invalid import household' USING ERRCODE='42501'; END IF;
  IF p_request IS NULL OR p_title IS NULL OR length(btrim(p_title)) NOT BETWEEN 1 AND 250
    OR length(p_note)>4000
  THEN RAISE EXCEPTION 'Invalid task fields' USING ERRCODE='22023'; END IF;

  INSERT INTO public.tasks(id,household_id,created_by,title,description,visibility,status,priority,due_date)
  VALUES (p_request,p_household,actor,btrim(p_title),nullif(btrim(p_note),''),'shared','todo','normal',p_due)
  ON CONFLICT (id) DO NOTHING
  RETURNING id INTO task_id;
  IF task_id IS NULL THEN
    SELECT id INTO task_id FROM public.tasks
    WHERE id=p_request AND household_id=p_household AND created_by=actor AND visibility='shared';
    IF task_id IS NULL THEN RAISE EXCEPTION 'Invalid task request' USING ERRCODE='42501'; END IF;
  END IF;
  RETURN task_id;
END;
$$;

CREATE FUNCTION public.family_inbox_import_task(p_household uuid,p_request uuid,p_title text,p_note text,p_due date)
RETURNS uuid LANGUAGE sql SECURITY INVOKER SET search_path=''
AS $$ SELECT hemma_private.family_inbox_import_task(p_household,p_request,p_title,p_note,p_due) $$;

REVOKE ALL ON FUNCTION
  hemma_private.family_inbox_import_options(uuid),public.family_inbox_import_options(uuid),
  hemma_private.family_inbox_import_save(uuid,text,text,text,text,text,date,date,text,date),
  public.family_inbox_import_save(uuid,text,text,text,text,text,date,date,text,date),
  hemma_private.family_inbox_import_task(uuid,uuid,text,text,date),public.family_inbox_import_task(uuid,uuid,text,text,date)
FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION
  hemma_private.family_inbox_import_options(uuid),public.family_inbox_import_options(uuid),
  hemma_private.family_inbox_import_save(uuid,text,text,text,text,text,date,date,text,date),
  public.family_inbox_import_save(uuid,text,text,text,text,text,date,date,text,date),
  hemma_private.family_inbox_import_task(uuid,uuid,text,text,date),public.family_inbox_import_task(uuid,uuid,text,text,date)
TO authenticated;

COMMIT;
