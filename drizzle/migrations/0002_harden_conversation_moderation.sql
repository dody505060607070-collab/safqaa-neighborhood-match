CREATE INDEX IF NOT EXISTS conversation_reports_office_idx ON public.conversation_reports (office_id);
CREATE INDEX IF NOT EXISTS conversation_reports_reported_idx ON public.conversation_reports (reported_user_id);

DROP POLICY IF EXISTS "blocked users cannot send messages" ON public.market_messages;
CREATE POLICY "blocked users cannot send messages" ON public.market_messages AS RESTRICTIVE FOR INSERT TO authenticated
WITH CHECK (NOT public.market_users_blocked(office_id, client_id));
DROP POLICY IF EXISTS "blocked offices cannot send offers" ON public.market_offers;
CREATE POLICY "blocked offices cannot send offers" ON public.market_offers AS RESTRICTIVE FOR INSERT TO authenticated
WITH CHECK (NOT public.market_users_blocked(office_id, client_id));
DROP POLICY IF EXISTS "blocked offices cannot revise offers" ON public.market_offers;
CREATE POLICY "blocked offices cannot revise offers" ON public.market_offers AS RESTRICTIVE FOR UPDATE TO authenticated
USING (office_id <> (select auth.uid()) OR NOT public.market_users_blocked(office_id, client_id))
WITH CHECK (office_id <> (select auth.uid()) OR NOT public.market_users_blocked(office_id, client_id));

CREATE OR REPLACE FUNCTION public.conversation_report_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE requester uuid;
BEGIN
  IF TG_OP = 'UPDATE' THEN
    IF NOT public.is_staff(auth.uid()) AND auth.role() IS DISTINCT FROM 'service_role' THEN RAISE EXCEPTION 'forbidden'; END IF;
    NEW.request_id := OLD.request_id; NEW.office_id := OLD.office_id;
    NEW.message_id := OLD.message_id; NEW.reporter_id := OLD.reporter_id;
    NEW.reported_user_id := OLD.reported_user_id; NEW.reason := OLD.reason;
    NEW.created_at := OLD.created_at; NEW.updated_at := now();
    IF NEW.status IN ('resolved','rejected') AND trim(NEW.decision_reason) = '' THEN RAISE EXCEPTION 'decision reason required'; END IF;
    RETURN NEW;
  END IF;
  SELECT client_id INTO requester FROM public.market_requests WHERE id = NEW.request_id;
  IF requester IS NULL OR NOT (
    (NEW.reporter_id = requester AND NEW.reported_user_id = NEW.office_id)
    OR (NEW.reporter_id = NEW.office_id AND NEW.reported_user_id = requester)
  ) THEN RAISE EXCEPTION 'not a conversation participant'; END IF;
  IF NOT EXISTS (SELECT 1 FROM public.market_messages WHERE request_id = NEW.request_id AND office_id = NEW.office_id)
     AND NOT EXISTS (SELECT 1 FROM public.market_offers WHERE request_id = NEW.request_id AND office_id = NEW.office_id)
  THEN RAISE EXCEPTION 'conversation not found'; END IF;
  IF NEW.message_id IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.market_messages WHERE id = NEW.message_id AND request_id = NEW.request_id
      AND office_id = NEW.office_id AND sender_id = NEW.reported_user_id
  ) THEN RAISE EXCEPTION 'message not found'; END IF;
  RETURN NEW;
END $$;
REVOKE EXECUTE ON FUNCTION public.conversation_report_guard() FROM public, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.conversation_report_guard() TO service_role;
DROP TRIGGER IF EXISTS conversation_report_guard ON public.conversation_reports;
CREATE TRIGGER conversation_report_guard BEFORE INSERT OR UPDATE ON public.conversation_reports FOR EACH ROW EXECUTE FUNCTION public.conversation_report_guard();