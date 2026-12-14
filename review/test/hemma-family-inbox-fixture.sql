CREATE SCHEMA auth;
CREATE SCHEMA hemma_private;
CREATE TABLE auth.users(id uuid PRIMARY KEY);
CREATE FUNCTION auth.uid() RETURNS uuid LANGUAGE sql STABLE
AS $$ SELECT nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='anon') THEN CREATE ROLE anon NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='authenticated') THEN CREATE ROLE authenticated NOLOGIN; END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname='service_role') THEN CREATE ROLE service_role NOLOGIN; END IF;
END $$;
GRANT USAGE ON SCHEMA hemma_private TO authenticated;
CREATE TABLE public.households(id uuid PRIMARY KEY);
CREATE TABLE public.household_members(household_id uuid,user_id uuid,role text,PRIMARY KEY(household_id,user_id));
CREATE TABLE public.tasks(
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),household_id uuid NOT NULL REFERENCES public.households,
  owner_id uuid, title text NOT NULL, description text, created_by uuid NOT NULL, visibility text NOT NULL,
  priority text NOT NULL,status text NOT NULL,due_date date,recurrence_type text NOT NULL DEFAULT 'none',
  FOREIGN KEY(household_id,created_by) REFERENCES public.household_members
);
GRANT SELECT,UPDATE ON public.tasks TO authenticated;
GRANT INSERT(household_id,created_by,title,description,visibility,priority,due_date) ON public.tasks TO authenticated;
ALTER TABLE public.tasks ENABLE ROW LEVEL SECURITY;
GRANT SELECT ON public.household_members TO authenticated;
CREATE POLICY synthetic_adult_tasks ON public.tasks FOR ALL TO authenticated USING (
  visibility='shared' AND EXISTS (SELECT 1 FROM public.household_members m
  WHERE m.household_id=tasks.household_id AND m.user_id=auth.uid() AND m.role IN ('adult','admin'))
);
INSERT INTO public.households VALUES ('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-000000000002');
INSERT INTO auth.users VALUES ('00000000-0000-0000-0000-000000000011'),('00000000-0000-0000-0000-000000000012'),
 ('00000000-0000-0000-0000-000000000013'),('00000000-0000-0000-0000-000000000021');
INSERT INTO public.household_members VALUES
 ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000011','admin'),
 ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000012','adult'),
 ('00000000-0000-0000-0000-000000000001','00000000-0000-0000-0000-000000000013','child'),
 ('00000000-0000-0000-0000-000000000002','00000000-0000-0000-0000-000000000021','adult');
