CREATE TABLE IF NOT EXISTS public.conversation_reports (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  request_id text NOT NULL REFERENCES public.market_requests(id) ON DELETE CASCADE,
  office_id uuid NOT NULL REFERENCES public.office_profiles(user_id) ON DELETE CASCADE,
  message_id uuid REFERENCES public.market_messages(id) ON DELETE CASCADE,
  reporter_id uuid NOT NULL DEFAULT auth.uid(),
  reported_user_id uuid NOT NULL,
  reason text NOT NULL,
  status text NOT NULL DEFAULT 'new',
  decision_reason text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT conversation_reports_status_check CHECK (status IN ('new', 'reviewing', 'resolved', 'rejected')),
  CONSTRAINT conversation_reports_reason_check CHECK (char_length(trim(reason)) BETWEEN 1 AND 2000),
  CONSTRAINT conversation_reports_distinct_users CHECK (reporter_id <> reported_user_id)
);
GRANT SELECT, INSERT, UPDATE ON public.conversation_reports TO authenticated;
GRANT ALL ON public.conversation_reports TO service_role;
ALTER TABLE public.conversation_reports ENABLE ROW LEVEL SECURITY;

CREATE TABLE IF NOT EXISTS public.user_blocks (
  blocker_id uuid NOT NULL DEFAULT auth.uid(),
  blocked_id uuid NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (blocker_id, blocked_id),
  CONSTRAINT user_blocks_distinct_users CHECK (blocker_id <> blocked_id)
);
GRANT SELECT, INSERT, DELETE ON public.user_blocks TO authenticated;
GRANT ALL ON public.user_blocks TO service_role;
ALTER TABLE public.user_blocks ENABLE ROW LEVEL SECURITY;

CREATE INDEX IF NOT EXISTS conversation_reports_status_created_idx ON public.conversation_reports (status, created_at DESC);
CREATE INDEX IF NOT EXISTS conversation_reports_reporter_idx ON public.conversation_reports (reporter_id, created_at DESC);
CREATE INDEX IF NOT EXISTS conversation_reports_request_idx ON public.conversation_reports (request_id);
CREATE INDEX IF NOT EXISTS conversation_reports_message_idx ON public.conversation_reports (message_id);
CREATE INDEX IF NOT EXISTS user_blocks_blocked_idx ON public.user_blocks (blocked_id);

CREATE OR REPLACE FUNCTION public.market_users_blocked(_first uuid, _second uuid)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT _first IS NOT NULL AND _second IS NOT NULL AND EXISTS (
    SELECT 1 FROM public.user_blocks
    WHERE (blocker_id = _first AND blocked_id = _second)
       OR (blocker_id = _second AND blocked_id = _first)
  );
$$;
REVOKE EXECUTE ON FUNCTION public.market_users_blocked(uuid, uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.market_users_blocked(uuid, uuid) TO authenticated, service_role;

DROP POLICY IF EXISTS "conversation reports read" ON public.conversation_reports;
CREATE POLICY "conversation reports read"
ON public.conversation_reports FOR SELECT TO authenticated
USING (reporter_id = (select auth.uid()) OR public.is_staff((select auth.uid())));

DROP POLICY IF EXISTS "conversation participants report" ON public.conversation_reports;
CREATE POLICY "conversation participants report"
ON public.conversation_reports FOR INSERT TO authenticated
WITH CHECK (
  reporter_id = (select auth.uid())
  AND status = 'new'
  AND decision_reason = ''
  AND (
    (reporter_id = office_id AND reported_user_id = (SELECT r.client_id FROM public.market_requests r WHERE r.id = request_id))
    OR
    (reporter_id = (SELECT r.client_id FROM public.market_requests r WHERE r.id = request_id) AND reported_user_id = office_id)
  )
  AND (
    message_id IS NULL OR EXISTS (
      SELECT 1 FROM public.market_messages m
      WHERE m.id = message_id
        AND m.request_id = conversation_reports.request_id
        AND m.office_id = conversation_reports.office_id
        AND m.sender_id = conversation_reports.reported_user_id
    )
  )
);

DROP POLICY IF EXISTS "staff review conversation reports" ON public.conversation_reports;
CREATE POLICY "staff review conversation reports"
ON public.conversation_reports FOR UPDATE TO authenticated
USING (public.is_staff((select auth.uid())))
WITH CHECK (public.is_staff((select auth.uid())));

DROP POLICY IF EXISTS "users read own blocks" ON public.user_blocks;
CREATE POLICY "users read own blocks"
ON public.user_blocks FOR SELECT TO authenticated
USING (blocker_id = (select auth.uid()) OR blocked_id = (select auth.uid()) OR public.is_staff((select auth.uid())));

DROP POLICY IF EXISTS "users block others" ON public.user_blocks;
CREATE POLICY "users block others"
ON public.user_blocks FOR INSERT TO authenticated
WITH CHECK (blocker_id = (select auth.uid()) AND blocked_id <> (select auth.uid()));

DROP POLICY IF EXISTS "users unblock others" ON public.user_blocks;
CREATE POLICY "users unblock others"
ON public.user_blocks FOR DELETE TO authenticated
USING (blocker_id = (select auth.uid()));

DROP POLICY IF EXISTS "chat participants write" ON public.market_messages;
CREATE POLICY "chat participants write"
ON public.market_messages FOR INSERT TO authenticated
WITH CHECK (
  sender_id = (select auth.uid())
  AND NOT public.market_users_blocked(sender_id, CASE WHEN sender_id = office_id THEN client_id ELSE office_id END)
  AND (
    (
      (select auth.uid()) = office_id
      AND (
        public.office_can_receive((select auth.uid()), request_id)
        OR EXISTS (SELECT 1 FROM public.market_offers f WHERE f.request_id = market_messages.request_id AND f.office_id = (select auth.uid()))
      )
    )
    OR
    (
      EXISTS (SELECT 1 FROM public.market_requests r WHERE r.id = market_messages.request_id AND r.client_id = (select auth.uid()))
      AND (
        EXISTS (SELECT 1 FROM public.market_offers f WHERE f.request_id = market_messages.request_id AND f.office_id = market_messages.office_id)
        OR EXISTS (SELECT 1 FROM public.market_messages m WHERE m.request_id = market_messages.request_id AND m.office_id = market_messages.office_id AND m.sender_id = market_messages.office_id)
      )
    )
  )
);

DROP POLICY IF EXISTS "matching office sends offer" ON public.market_offers;
CREATE POLICY "matching office sends offer"
ON public.market_offers FOR INSERT TO authenticated
WITH CHECK (
  office_id = (select auth.uid())
  AND public.office_can_receive((select auth.uid()), request_id)
  AND NOT public.market_users_blocked((select auth.uid()), (SELECT r.client_id FROM public.market_requests r WHERE r.id = request_id))
);

CREATE OR REPLACE FUNCTION public.delete_own_app_data()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
DECLARE _uid uuid := auth.uid();
BEGIN
  IF _uid IS NULL THEN RAISE EXCEPTION 'Unauthorized'; END IF;
  DELETE FROM public.conversation_reports WHERE reporter_id = _uid OR reported_user_id = _uid;
  DELETE FROM public.user_blocks WHERE blocker_id = _uid OR blocked_id = _uid;
  DELETE FROM public.work_tasks WHERE office_id = _uid;
  UPDATE public.work_tasks SET assignee = NULL WHERE assignee = _uid;
  DELETE FROM public.office_members WHERE user_id = _uid OR office_id = _uid;
  DELETE FROM public.market_messages WHERE client_id = _uid OR office_id = _uid OR sender_id = _uid;
  DELETE FROM public.market_offers WHERE client_id = _uid OR office_id = _uid;
  DELETE FROM public.market_requests WHERE client_id = _uid;
  DELETE FROM public.office_profiles WHERE user_id = _uid;
  DELETE FROM public.notifications WHERE user_id = _uid;
  DELETE FROM public.push_tokens WHERE user_id = _uid;
  DELETE FROM public.app_events WHERE user_id = _uid;
  DELETE FROM public.user_state WHERE user_id = _uid;
  DELETE FROM public.user_roles WHERE user_id = _uid;
  DELETE FROM public.contract_requests WHERE user_id = _uid;
  DELETE FROM public.subscriptions WHERE office_user_id = _uid;
  UPDATE public.subscriptions SET created_by = NULL WHERE created_by = _uid;
  UPDATE public.audit_log SET actor = NULL WHERE actor = _uid;
END
$function$;

CREATE OR REPLACE FUNCTION public.admin_delete_user_data(_user uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $function$
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF _user = auth.uid() OR public.is_staff(_user) THEN RAISE EXCEPTION 'staff account'; END IF;
  DELETE FROM public.conversation_reports WHERE reporter_id = _user OR reported_user_id = _user;
  DELETE FROM public.user_blocks WHERE blocker_id = _user OR blocked_id = _user;
  DELETE FROM public.work_tasks WHERE office_id = _user;
  UPDATE public.work_tasks SET assignee = NULL WHERE assignee = _user;
  DELETE FROM public.office_members WHERE user_id = _user OR office_id = _user;
  DELETE FROM public.market_reports WHERE user_id = _user OR offer_id IN (SELECT id FROM public.market_offers WHERE client_id = _user OR office_id = _user OR request_id IN (SELECT id FROM public.market_requests WHERE client_id = _user));
  DELETE FROM public.market_messages WHERE client_id = _user OR office_id = _user OR sender_id = _user OR request_id IN (SELECT id FROM public.market_requests WHERE client_id = _user);
  DELETE FROM public.market_offers WHERE client_id = _user OR office_id = _user OR request_id IN (SELECT id FROM public.market_requests WHERE client_id = _user);
  DELETE FROM public.market_requests WHERE client_id = _user;
  DELETE FROM public.office_profiles WHERE user_id = _user;
  DELETE FROM public.notifications WHERE user_id = _user;
  DELETE FROM public.push_tokens WHERE user_id = _user;
  DELETE FROM public.app_events WHERE user_id = _user;
  DELETE FROM public.user_state WHERE user_id = _user;
  DELETE FROM public.user_roles WHERE user_id = _user;
  DELETE FROM public.contract_requests WHERE user_id = _user;
  DELETE FROM public.subscriptions WHERE office_user_id = _user;
  INSERT INTO public.audit_log(actor, action, detail) VALUES (auth.uid(), 'admin_delete_user', jsonb_build_object('user', _user));
END
$function$;
