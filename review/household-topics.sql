-- Review only; apply after isolation tests and approval.
BEGIN;
GRANT INSERT (household_id,name), UPDATE (name) ON public.categories TO authenticated;
CREATE POLICY topics_insert ON public.categories FOR INSERT TO authenticated WITH CHECK (
 length(btrim(name)) BETWEEN 1 AND 80 AND EXISTS (
 SELECT 1 FROM public.household_members m WHERE m.household_id=categories.household_id AND m.user_id=(select auth.uid()) AND m.role IN ('adult','admin')));
CREATE POLICY topics_rename ON public.categories FOR UPDATE TO authenticated USING (
 EXISTS (SELECT 1 FROM public.household_members m WHERE m.household_id=categories.household_id AND m.user_id=(select auth.uid()) AND m.role IN ('adult','admin')))
 WITH CHECK (length(btrim(name)) BETWEEN 1 AND 80 AND EXISTS (
 SELECT 1 FROM public.household_members m WHERE m.household_id=categories.household_id AND m.user_id=(select auth.uid()) AND m.role IN ('adult','admin')));
COMMIT;
-- Provisioning template (trusted administrator only, after Auth account exists).
-- In one transaction insert household, profile if absent, membership and defaults.
-- Default topics: Hem, Inköp, Underhåll, Ekonomi, Administration, Övrigt.
-- Never attach an existing user to another household without checking membership.
-- No passwords in SQL or repository.
