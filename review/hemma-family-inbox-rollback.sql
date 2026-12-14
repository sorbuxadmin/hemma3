BEGIN;

-- Disable exposure while preserving records and shared tasks for a controlled recovery.
REVOKE EXECUTE ON FUNCTION public.family_inbox_list(uuid),public.family_inbox_mark_seen(uuid,jsonb),
  public.family_inbox_create_task(uuid,uuid,integer,text,date),hemma_private.family_inbox_list(uuid),
  hemma_private.family_inbox_mark_seen(uuid,jsonb),hemma_private.family_inbox_create_task(uuid,uuid,integer,text,date)
  FROM authenticated;

COMMIT;
