BEGIN;

CREATE TABLE hemma_private.family_inbox_households (
  household_id uuid PRIMARY KEY REFERENCES public.households(id) ON DELETE CASCADE
);
ALTER TABLE hemma_private.family_inbox_households ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON hemma_private.family_inbox_households FROM PUBLIC,anon,authenticated,service_role;

CREATE TABLE hemma_private.family_inbox_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  household_id uuid NOT NULL REFERENCES hemma_private.family_inbox_households(household_id) ON DELETE CASCADE,
  source text NOT NULL CHECK (source IN ('Unikum', 'Pysslingen', 'IST')),
  source_key text NOT NULL CHECK (length(source_key) BETWEEN 1 AND 160),
  original_on date NOT NULL CHECK (original_on >= DATE '2026-12-01'),
  subject text NOT NULL CHECK (length(btrim(subject)) BETWEEN 1 AND 80),
  title text NOT NULL CHECK (length(btrim(title)) BETWEEN 1 AND 200),
  summary text NOT NULL CHECK (length(btrim(summary)) BETWEEN 1 AND 600),
  event_on date,
  important boolean NOT NULL DEFAULT false,
  task_title text CHECK (length(btrim(task_title)) BETWEEN 1 AND 250),
  task_due date,
  revision integer NOT NULL DEFAULT 1 CHECK (revision > 0),
  withdrawn boolean NOT NULL DEFAULT false,
  task_id uuid UNIQUE REFERENCES public.tasks(id) ON DELETE SET NULL,
  UNIQUE (household_id, source, source_key)
);

CREATE TABLE hemma_private.family_inbox_seen (
  item_id uuid NOT NULL REFERENCES hemma_private.family_inbox_items(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  revision integer NOT NULL CHECK (revision > 0),
  PRIMARY KEY (item_id,user_id)
);
ALTER TABLE hemma_private.family_inbox_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE hemma_private.family_inbox_seen ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON hemma_private.family_inbox_items,hemma_private.family_inbox_seen
  FROM PUBLIC,anon,authenticated,service_role;

CREATE FUNCTION hemma_private.require_family_inbox_adult(p_household uuid)
RETURNS uuid
LANGUAGE plpgsql SECURITY INVOKER SET search_path=''
AS $$
DECLARE actor uuid := auth.uid();
BEGIN
  PERFORM 1 FROM public.household_members m
  WHERE m.household_id=p_household AND m.user_id=actor
    AND m.role IN ('adult','admin')
  FOR SHARE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Invalid access' USING ERRCODE='42501'; END IF;
  RETURN actor;
END;
$$;

CREATE FUNCTION hemma_private.family_inbox_list(p_household uuid)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$
DECLARE
  actor uuid := hemma_private.require_family_inbox_adult(p_household);
  today date := (now() AT TIME ZONE 'Europe/Stockholm')::date;
  result jsonb;
BEGIN
  IF NOT EXISTS (SELECT 1 FROM hemma_private.family_inbox_households h WHERE h.household_id=p_household)
  THEN RETURN NULL; END IF;
  SELECT coalesce(jsonb_agg(to_jsonb(row_data) ORDER BY row_data.date,row_data.id),'[]'::jsonb)
    INTO result
  FROM (
    SELECT i.id,i.source,i.subject,i.title,i.summary,coalesce(i.event_on,i.original_on) AS date,
           CASE WHEN i.task_due>=today OR i.task_due IS NULL THEN i.task_title END AS task_title,
           i.task_due,i.task_id,t.status AS task_status,i.revision,
           coalesce(s.revision,0)<i.revision AS is_new
    FROM hemma_private.family_inbox_items i
    LEFT JOIN public.tasks t ON t.id=i.task_id AND t.household_id=i.household_id
    LEFT JOIN hemma_private.family_inbox_seen s ON s.item_id=i.id AND s.user_id=actor
    WHERE i.household_id=p_household AND NOT i.withdrawn
      AND i.original_on<=today AND i.original_on+INTERVAL '24 months'>today
      AND ((i.event_on BETWEEN today AND today+14)
        OR (i.event_on IS NULL AND i.original_on>=today-14)
        OR (i.important AND i.event_on>=today)
        OR t.status IN ('todo','in_progress'))
    ORDER BY coalesce(i.event_on,i.original_on),i.id
    LIMIT 100
  ) row_data;
  RETURN result;
END;
$$;

CREATE FUNCTION hemma_private.family_inbox_mark_seen(p_household uuid,p_items jsonb)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$
DECLARE actor uuid := hemma_private.require_family_inbox_adult(p_household);
BEGIN
  IF jsonb_typeof(p_items) IS DISTINCT FROM 'array' OR jsonb_array_length(p_items)>100 THEN
    RAISE EXCEPTION 'Invalid items' USING ERRCODE='22023';
  END IF;
  INSERT INTO hemma_private.family_inbox_seen(item_id,user_id,revision)
  SELECT DISTINCT i.id,actor,i.revision
  FROM jsonb_to_recordset(p_items) AS requested(id uuid,revision integer)
  JOIN hemma_private.family_inbox_items i ON i.id=requested.id AND i.revision=requested.revision
  WHERE i.household_id=p_household AND NOT i.withdrawn
  ON CONFLICT (item_id,user_id) DO UPDATE SET revision=greatest(family_inbox_seen.revision,excluded.revision);
END;
$$;

CREATE FUNCTION hemma_private.family_inbox_create_task(
  p_household uuid,p_item uuid,p_revision integer,p_title text,p_due date
) RETURNS uuid
LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$
DECLARE
  actor uuid := hemma_private.require_family_inbox_adult(p_household);
  today date := (now() AT TIME ZONE 'Europe/Stockholm')::date;
  item hemma_private.family_inbox_items%ROWTYPE;
  task uuid;
BEGIN
  SELECT * INTO item FROM hemma_private.family_inbox_items i
  WHERE i.id=p_item AND i.household_id=p_household AND NOT i.withdrawn
    AND i.original_on<=today AND i.original_on+INTERVAL '24 months'>today
    AND (i.event_on IS NULL OR i.event_on>=today)
  FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Invalid item' USING ERRCODE='42501'; END IF;
  IF item.task_id IS NOT NULL THEN RETURN item.task_id; END IF;
  IF item.revision IS DISTINCT FROM p_revision OR item.task_title IS NULL
     OR (item.task_due IS NOT NULL AND item.task_due<today)
     OR p_title IS NULL OR length(btrim(p_title)) NOT BETWEEN 1 AND 250 THEN
    RAISE EXCEPTION 'Invalid or changed task proposal' USING ERRCODE='22023';
  END IF;
  INSERT INTO public.tasks(household_id,title,created_by,visibility,status,priority,due_date)
    VALUES(p_household,btrim(p_title),actor,'shared','todo','normal',p_due)
    RETURNING id INTO task;
  UPDATE hemma_private.family_inbox_items SET task_id=task WHERE id=item.id;
  RETURN task;
END;
$$;

CREATE FUNCTION hemma_private.lock_family_inbox_task()
RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$
BEGIN
  IF (NEW.owner_id IS NOT NULL OR NEW.visibility IS DISTINCT FROM 'shared' OR NEW.recurrence_type IS DISTINCT FROM 'none'
      OR NEW.household_id IS DISTINCT FROM OLD.household_id)
     AND EXISTS (SELECT 1 FROM hemma_private.family_inbox_items i WHERE i.task_id=OLD.id) THEN
    RAISE EXCEPTION 'Inbox task is shared by adults' USING ERRCODE='42501';
  END IF;
  RETURN NEW;
END;
$$;
CREATE TRIGGER family_inbox_task_stays_shared
BEFORE UPDATE OF owner_id,visibility,household_id,recurrence_type ON public.tasks
FOR EACH ROW EXECUTE FUNCTION hemma_private.lock_family_inbox_task();

CREATE FUNCTION public.family_inbox_list(p_household uuid) RETURNS jsonb
LANGUAGE sql SECURITY INVOKER SET search_path=''
AS $$ SELECT hemma_private.family_inbox_list(p_household) $$;
CREATE FUNCTION public.family_inbox_mark_seen(p_household uuid,p_items jsonb) RETURNS void
LANGUAGE sql SECURITY INVOKER SET search_path=''
AS $$ SELECT hemma_private.family_inbox_mark_seen(p_household,p_items) $$;
CREATE FUNCTION public.family_inbox_create_task(p_household uuid,p_item uuid,p_revision integer,p_title text,p_due date)
RETURNS uuid LANGUAGE sql SECURITY INVOKER SET search_path=''
AS $$ SELECT hemma_private.family_inbox_create_task(p_household,p_item,p_revision,p_title,p_due) $$;

REVOKE ALL ON FUNCTION hemma_private.require_family_inbox_adult(uuid),
  hemma_private.lock_family_inbox_task(),
  hemma_private.family_inbox_list(uuid),hemma_private.family_inbox_mark_seen(uuid,jsonb),
  hemma_private.family_inbox_create_task(uuid,uuid,integer,text,date),
  public.family_inbox_list(uuid),public.family_inbox_mark_seen(uuid,jsonb),
  public.family_inbox_create_task(uuid,uuid,integer,text,date)
  FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION hemma_private.family_inbox_list(uuid),hemma_private.family_inbox_mark_seen(uuid,jsonb),
  hemma_private.family_inbox_create_task(uuid,uuid,integer,text,date),
  public.family_inbox_list(uuid),public.family_inbox_mark_seen(uuid,jsonb),
  public.family_inbox_create_task(uuid,uuid,integer,text,date)
  TO authenticated;

COMMIT;
