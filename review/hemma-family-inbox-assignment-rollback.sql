BEGIN;

CREATE OR REPLACE FUNCTION hemma_private.lock_family_inbox_task()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=''
AS $$
BEGIN
  IF (NEW.owner_id IS DISTINCT FROM OLD.owner_id OR NEW.visibility IS DISTINCT FROM 'shared'
      OR NEW.recurrence_type IS DISTINCT FROM 'none' OR NEW.household_id IS DISTINCT FROM OLD.household_id)
     AND EXISTS (SELECT 1 FROM hemma_private.family_inbox_items i WHERE i.task_id=OLD.id) THEN
    RAISE EXCEPTION 'Inbox task is shared by adults' USING ERRCODE='42501';
  END IF;
  RETURN NEW;
END;
$$;

DROP FUNCTION public.family_inbox_task_owners(uuid,uuid);
DROP FUNCTION hemma_private.family_inbox_task_owners(uuid,uuid);

COMMIT;
