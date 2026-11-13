CREATE TABLE public.admin_employees (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), name text NOT NULL CHECK(length(trim(name)) BETWEEN 2 AND 120), phone text NOT NULL UNIQUE CHECK(phone ~ '^\+[1-9][0-9]{7,14}$'), job_title text NOT NULL DEFAULT '', active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT,INSERT,UPDATE,DELETE ON public.admin_employees TO authenticated; GRANT ALL ON public.admin_employees TO service_role;
ALTER TABLE public.admin_employees ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff manage employee directory" ON public.admin_employees FOR ALL TO authenticated USING(public.is_staff(auth.uid())) WITH CHECK(public.is_staff(auth.uid()));
ALTER TABLE public.work_tasks ADD COLUMN description text NOT NULL DEFAULT '', ADD COLUMN priority text NOT NULL DEFAULT 'normal' CHECK(priority IN ('normal','urgent')), ADD COLUMN employee_id uuid REFERENCES public.admin_employees(id) ON DELETE SET NULL, ADD COLUMN links text[] NOT NULL DEFAULT '{}', ADD COLUMN attachment_paths text[] NOT NULL DEFAULT '{}';
CREATE TABLE public.task_deliveries (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), task_id uuid NOT NULL REFERENCES public.work_tasks(id) ON DELETE CASCADE, phone text NOT NULL, payload jsonb NOT NULL, state text NOT NULL DEFAULT 'pending' CHECK(state IN ('pending','sending','accepted','failed','unknown')), attempts integer NOT NULL DEFAULT 0, next_attempt_at timestamptz NOT NULL DEFAULT now(), error text, accepted_at timestamptz, created_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT ON public.task_deliveries TO authenticated; GRANT ALL ON public.task_deliveries TO service_role;
ALTER TABLE public.task_deliveries ENABLE ROW LEVEL SECURITY;
CREATE POLICY "staff read task deliveries" ON public.task_deliveries FOR SELECT TO authenticated USING(public.is_staff(auth.uid()));
CREATE INDEX task_deliveries_pending_idx ON public.task_deliveries(state,next_attempt_at);
CREATE FUNCTION public.admin_task_details_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF NEW.employee_id IS NOT NULL AND (NEW.office_id IS NOT NULL OR NOT EXISTS(SELECT 1 FROM public.admin_employees WHERE id=NEW.employee_id AND active)) THEN RAISE EXCEPTION 'Employee unavailable'; END IF;
IF cardinality(NEW.links)>10 OR cardinality(NEW.attachment_paths)>10 OR length(NEW.description)>10000 THEN RAISE EXCEPTION 'Too many details'; END IF;
IF EXISTS(SELECT 1 FROM unnest(NEW.links) x WHERE x !~ '^https?://[^[:space:]]+$') THEN RAISE EXCEPTION 'Invalid link'; END IF;
IF auth.uid() IS NOT NULL AND EXISTS(SELECT 1 FROM unnest(NEW.attachment_paths) x WHERE split_part(x,'/',1)<>auth.uid()::text AND (TG_OP='INSERT' OR NOT(x=ANY(OLD.attachment_paths)))) THEN RAISE EXCEPTION 'Invalid attachment'; END IF;
IF TG_OP='UPDATE' AND auth.uid() IS NOT NULL AND NOT public.is_staff(auth.uid()) AND NOT public.office_team_manager(OLD.office_id) AND (NEW.description IS DISTINCT FROM OLD.description OR NEW.priority IS DISTINCT FROM OLD.priority OR NEW.employee_id IS DISTINCT FROM OLD.employee_id OR NEW.links IS DISTINCT FROM OLD.links OR NEW.attachment_paths IS DISTINCT FROM OLD.attachment_paths) THEN RAISE EXCEPTION 'Only manager edits details'; END IF;
RETURN NEW; END $$;
CREATE TRIGGER admin_task_details_guard BEFORE INSERT OR UPDATE ON public.work_tasks FOR EACH ROW EXECUTE FUNCTION public.admin_task_details_guard();
CREATE FUNCTION public.queue_admin_task_delivery() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE p text; BEGIN
IF NEW.office_id IS NOT NULL OR NEW.employee_id IS NULL THEN RETURN NEW; END IF;
IF TG_OP='UPDATE' AND ROW(NEW.title,NEW.description,NEW.priority,NEW.due_at,NEW.status,NEW.employee_id,NEW.links,NEW.attachment_paths) IS NOT DISTINCT FROM ROW(OLD.title,OLD.description,OLD.priority,OLD.due_at,OLD.status,OLD.employee_id,OLD.links,OLD.attachment_paths) THEN RETURN NEW; END IF;
SELECT phone INTO p FROM public.admin_employees WHERE id=NEW.employee_id AND active;
IF p IS NOT NULL THEN INSERT INTO public.task_deliveries(task_id,phone,payload) VALUES(NEW.id,p,to_jsonb(NEW)); END IF;
RETURN NEW; END $$;
CREATE TRIGGER queue_admin_task_delivery AFTER INSERT OR UPDATE ON public.work_tasks FOR EACH ROW EXECUTE FUNCTION public.queue_admin_task_delivery();
REVOKE ALL ON FUNCTION public.admin_task_details_guard(), public.queue_admin_task_delivery() FROM public,anon,authenticated;
CREATE POLICY "staff read private task attachments" ON storage.objects FOR SELECT TO authenticated USING(bucket_id='attachments' AND public.is_staff(auth.uid()) AND EXISTS(SELECT 1 FROM public.work_tasks t WHERE t.office_id IS NULL AND name=ANY(t.attachment_paths)));
CREATE FUNCTION public.claim_task_deliveries(_task uuid DEFAULT NULL) RETURNS SETOF public.task_deliveries LANGUAGE sql SECURITY DEFINER SET search_path=public AS $$ UPDATE public.task_deliveries SET state='sending',attempts=attempts+1,next_attempt_at=now()+interval '2 minutes' WHERE id IN(SELECT id FROM public.task_deliveries WHERE state IN ('pending','failed') AND next_attempt_at<=now() AND attempts<5 AND (_task IS NULL OR task_id=_task) ORDER BY next_attempt_at LIMIT 3 FOR UPDATE SKIP LOCKED) RETURNING * $$;
REVOKE ALL ON FUNCTION public.claim_task_deliveries(uuid) FROM public,anon,authenticated; GRANT EXECUTE ON FUNCTION public.claim_task_deliveries(uuid) TO service_role;