ALTER TABLE public.tasks ADD COLUMN created_at timestamptz NOT NULL DEFAULT now(),
  ADD COLUMN completed_at timestamptz, ADD COLUMN recurrence_start date, ADD COLUMN recurrence_days smallint[];
ALTER TABLE public.tasks ALTER status SET DEFAULT 'todo';
CREATE TABLE public.profiles(id uuid PRIMARY KEY,display_name text NOT NULL,color text NOT NULL);
INSERT INTO public.profiles VALUES ('00000000-0000-0000-0000-000000000013','Testbarn','#DCEAF8');
CREATE TABLE public.task_completions(task_id uuid,occurrence_date date,completed_by uuid,PRIMARY KEY(task_id,occurrence_date));
GRANT INSERT(owner_id) ON public.tasks TO authenticated;
