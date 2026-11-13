CREATE TABLE public.office_members (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), office_id uuid NOT NULL REFERENCES public.office_profiles(user_id) ON DELETE CASCADE, user_id uuid, email text NOT NULL, role text NOT NULL DEFAULT 'employee' CHECK(role IN ('manager','employee')), status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','active')), created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(office_id,email), UNIQUE(office_id,user_id));
GRANT SELECT ON public.office_members TO authenticated; GRANT ALL ON public.office_members TO service_role;
ALTER TABLE public.office_members ENABLE ROW LEVEL SECURITY;
CREATE FUNCTION public.office_team_manager(_office uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT _office=auth.uid() OR EXISTS(SELECT 1 FROM public.office_members WHERE office_id=_office AND user_id=auth.uid() AND status='active' AND role='manager') $$;
CREATE FUNCTION public.office_team_member(_office uuid) RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$ SELECT _office=auth.uid() OR EXISTS(SELECT 1 FROM public.office_members WHERE office_id=_office AND user_id=auth.uid() AND status='active') $$;
CREATE POLICY "team visible to its members or invitee" ON public.office_members FOR SELECT TO authenticated USING(public.office_team_member(office_id) OR lower(email)=lower(auth.jwt()->>'email'));
CREATE FUNCTION public.manage_office_member(_office uuid,_email text,_role text,_remove boolean DEFAULT false) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF NOT public.office_team_manager(_office) THEN RAISE EXCEPTION 'Forbidden'; END IF;
IF _role NOT IN ('manager','employee') OR length(_email)>254 OR _email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' THEN RAISE EXCEPTION 'Invalid invitation'; END IF;
IF _office<>auth.uid() AND (_role='manager' OR EXISTS(SELECT 1 FROM public.office_members WHERE office_id=_office AND email=lower(trim(_email)) AND role='manager')) THEN RAISE EXCEPTION 'Only owner manages managers'; END IF;
IF _remove THEN DELETE FROM public.office_members WHERE office_id=_office AND email=lower(trim(_email)); ELSE INSERT INTO public.office_members(office_id,email,role) VALUES(_office,lower(trim(_email)),_role) ON CONFLICT(office_id,email) DO UPDATE SET role=excluded.role; END IF;
END $$;
CREATE FUNCTION public.accept_office_invite(_id uuid) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF auth.uid() IS NULL OR NOT EXISTS(SELECT 1 FROM auth.users WHERE id=auth.uid() AND email_confirmed_at IS NOT NULL) THEN RAISE EXCEPTION 'Confirmed account required'; END IF;
UPDATE public.office_members SET user_id=auth.uid(),status='active' WHERE id=_id AND lower(email)=lower(auth.jwt()->>'email') AND status='pending'; IF NOT FOUND THEN RAISE EXCEPTION 'Invitation unavailable'; END IF;
END $$;
REVOKE ALL ON FUNCTION public.manage_office_member(uuid,text,text,boolean), public.accept_office_invite(uuid), public.office_team_manager(uuid), public.office_team_member(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.manage_office_member(uuid,text,text,boolean), public.accept_office_invite(uuid), public.office_team_manager(uuid), public.office_team_member(uuid) TO authenticated;
CREATE TABLE public.work_tasks (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), office_id uuid REFERENCES public.office_profiles(user_id) ON DELETE CASCADE, title text NOT NULL CHECK(length(title) BETWEEN 1 AND 200), assignee uuid, status text NOT NULL DEFAULT 'open' CHECK(status IN ('open','working','done')), due_at timestamptz, source_key text UNIQUE, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now());
GRANT SELECT, INSERT, UPDATE, DELETE ON public.work_tasks TO authenticated; GRANT ALL ON public.work_tasks TO service_role;
ALTER TABLE public.work_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY "read permitted tasks" ON public.work_tasks FOR SELECT TO authenticated USING((office_id IS NULL AND public.is_staff(auth.uid())) OR public.office_team_member(office_id));
CREATE POLICY "create permitted tasks" ON public.work_tasks FOR INSERT TO authenticated WITH CHECK(((office_id IS NULL AND public.is_staff(auth.uid())) OR public.office_team_manager(office_id)) AND source_key IS NULL);
CREATE POLICY "update permitted tasks" ON public.work_tasks FOR UPDATE TO authenticated USING((office_id IS NULL AND public.is_staff(auth.uid())) OR public.office_team_manager(office_id) OR (assignee=auth.uid() AND public.office_team_member(office_id))) WITH CHECK((office_id IS NULL AND public.is_staff(auth.uid())) OR public.office_team_manager(office_id) OR (assignee=auth.uid() AND public.office_team_member(office_id)));
CREATE POLICY "delete permitted tasks" ON public.work_tasks FOR DELETE TO authenticated USING((office_id IS NULL AND public.is_staff(auth.uid())) OR public.office_team_manager(office_id));
CREATE FUNCTION public.work_task_guard() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF TG_OP='UPDATE' AND auth.uid() IS NOT NULL AND (NEW.office_id IS DISTINCT FROM OLD.office_id OR NEW.source_key IS DISTINCT FROM OLD.source_key) THEN RAISE EXCEPTION 'Task scope cannot change'; END IF;
IF TG_OP='UPDATE' AND auth.uid() IS NOT NULL AND NOT public.is_staff(auth.uid()) AND NOT public.office_team_manager(OLD.office_id) AND (NEW.title IS DISTINCT FROM OLD.title OR NEW.assignee IS DISTINCT FROM OLD.assignee OR NEW.due_at IS DISTINCT FROM OLD.due_at) THEN RAISE EXCEPTION 'Only a manager can edit task details'; END IF;
IF NEW.office_id IS NOT NULL AND NEW.assignee IS NOT NULL AND NEW.assignee<>NEW.office_id AND NOT EXISTS(SELECT 1 FROM public.office_members WHERE office_id=NEW.office_id AND user_id=NEW.assignee AND status='active') THEN RAISE EXCEPTION 'Assignee is not a member'; END IF;
NEW.updated_at=now(); RETURN NEW; END $$;
CREATE TRIGGER work_task_guard BEFORE INSERT OR UPDATE ON public.work_tasks FOR EACH ROW EXECUTE FUNCTION public.work_task_guard();
CREATE FUNCTION public.automatic_admin_task() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF TG_TABLE_NAME='office_profiles' THEN
IF NEW.status='pending' THEN INSERT INTO public.work_tasks(title,source_key) VALUES('مراجعة المكتب: '||NEW.name,'office:'||NEW.user_id::text) ON CONFLICT(source_key) DO UPDATE SET status='open'; ELSE UPDATE public.work_tasks SET status='done' WHERE source_key='office:'||NEW.user_id::text; END IF;
ELSE
IF NEW.status='new' THEN INSERT INTO public.work_tasks(title,source_key) VALUES('متابعة التعاقد: '||NEW.company,'contract:'||NEW.id::text) ON CONFLICT(source_key) DO NOTHING; ELSE UPDATE public.work_tasks SET status='done' WHERE source_key='contract:'||NEW.id::text; END IF;
END IF; RETURN NEW; END $$;
CREATE TRIGGER office_review_task AFTER INSERT OR UPDATE OF status ON public.office_profiles FOR EACH ROW EXECUTE FUNCTION public.automatic_admin_task();
CREATE TRIGGER contract_followup_task AFTER INSERT OR UPDATE OF status ON public.contract_requests FOR EACH ROW EXECUTE FUNCTION public.automatic_admin_task();
ALTER TABLE public.market_messages ADD COLUMN attachments jsonb NOT NULL DEFAULT '[]'::jsonb;
CREATE POLICY "participants read linked attachments" ON storage.objects FOR SELECT TO authenticated USING(bucket_id='attachments' AND (EXISTS(SELECT 1 FROM public.market_requests r WHERE r.data->'attachments' ? name) OR EXISTS(SELECT 1 FROM public.market_messages m WHERE m.attachments ? name)));
CREATE INDEX market_requests_created_id_idx ON public.market_requests(created_at DESC,id);
CREATE INDEX market_messages_created_id_idx ON public.market_messages(created_at,id);
CREATE INDEX work_tasks_scope_status_idx ON public.work_tasks(office_id,status,created_at DESC);