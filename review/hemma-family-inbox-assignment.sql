BEGIN;

CREATE OR REPLACE FUNCTION hemma_private.lock_family_inbox_task()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM hemma_private.family_inbox_items i WHERE i.task_id=OLD.id) THEN
    RETURN NEW;
  END IF;
  IF NEW.visibility IS DISTINCT FROM 'shared' OR NEW.recurrence_type IS DISTINCT FROM 'none'
     OR NEW.household_id IS DISTINCT FROM OLD.household_id THEN
    RAISE EXCEPTION 'Inbox task stays shared in its household' USING ERRCODE='42501';
  END IF;
  IF NEW.owner_id IS NOT NULL AND NEW.owner_id IS DISTINCT FROM OLD.owner_id THEN
    PERFORM 1 FROM public.household_members m
    WHERE m.household_id=OLD.household_id AND m.user_id=NEW.owner_id AND m.role IN ('adult','admin')
    FOR SHARE;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Inbox task assignee must be an adult in this household' USING ERRCODE='42501';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

CREATE FUNCTION hemma_private.family_inbox_task_owners(p_household uuid,p_task uuid)
RETURNS uuid[] LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$
BEGIN
  PERFORM hemma_private.require_family_inbox_adult(p_household);
  IF NOT EXISTS (SELECT 1 FROM hemma_private.family_inbox_items i WHERE i.household_id=p_household AND i.task_id=p_task) THEN
    RETURN NULL;
  END IF;
  RETURN ARRAY(SELECT m.user_id FROM public.household_members m
    WHERE m.household_id=p_household AND m.role IN ('adult','admin') ORDER BY m.user_id);
END;
$$;

CREATE FUNCTION public.family_inbox_task_owners(p_household uuid,p_task uuid)
RETURNS uuid[] LANGUAGE sql SECURITY INVOKER SET search_path=''
AS $$ SELECT hemma_private.family_inbox_task_owners(p_household,p_task) $$;

REVOKE ALL ON FUNCTION hemma_private.family_inbox_task_owners(uuid,uuid),public.family_inbox_task_owners(uuid,uuid)
FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION hemma_private.family_inbox_task_owners(uuid,uuid),public.family_inbox_task_owners(uuid,uuid)
TO authenticated;

COMMIT;
