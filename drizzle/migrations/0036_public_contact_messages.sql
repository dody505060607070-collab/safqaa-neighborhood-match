CREATE TABLE public.contact_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL CHECK (char_length(btrim(name)) BETWEEN 2 AND 80),
  phone text NOT NULL CHECK (phone ~ '^\+[1-9][0-9]{7,14}$'),
  email text CHECK (email IS NULL OR (char_length(email) <= 120 AND email ~ '^\S+@\S+\.\S+$')),
  message text NOT NULL CHECK (char_length(btrim(message)) BETWEEN 5 AND 2000),
  user_id uuid,
  handled boolean NOT NULL DEFAULT false,
  handled_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT INSERT ON public.contact_messages TO anon;
GRANT SELECT, INSERT, UPDATE ON public.contact_messages TO authenticated;
GRANT ALL ON public.contact_messages TO service_role;
ALTER TABLE public.contact_messages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can send a contact message" ON public.contact_messages
  FOR INSERT TO anon, authenticated
  WITH CHECK (handled = false AND handled_at IS NULL AND (user_id IS NULL OR user_id = auth.uid()));
CREATE POLICY "Staff read contact messages" ON public.contact_messages
  FOR SELECT TO authenticated USING (public.is_staff(auth.uid()));
CREATE POLICY "Staff update contact messages" ON public.contact_messages
  FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

CREATE INDEX contact_messages_created_idx ON public.contact_messages (created_at DESC);
CREATE INDEX contact_messages_phone_idx ON public.contact_messages (phone, created_at DESC);

CREATE OR REPLACE FUNCTION public.contact_messages_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    IF (SELECT count(*) FROM public.contact_messages WHERE phone = NEW.phone AND created_at > now() - interval '1 hour') >= 3 THEN
      RAISE EXCEPTION 'too_many_messages' USING ERRCODE = 'P0001';
    END IF;
    NEW.handled := false; NEW.handled_at := NULL; NEW.created_at := now();
    PERFORM public.notify_admins('ticket', 'رسالة جديدة من صفحة الدعم', NEW.name || ' • ' || left(NEW.message, 80), '/admin/support');
  ELSIF TG_OP = 'UPDATE' THEN
    NEW.name := OLD.name; NEW.phone := OLD.phone; NEW.email := OLD.email; NEW.message := OLD.message; NEW.user_id := OLD.user_id; NEW.created_at := OLD.created_at;
    NEW.handled_at := CASE WHEN NEW.handled THEN coalesce(OLD.handled_at, now()) ELSE NULL END;
  END IF;
  RETURN NEW;
END $$;
REVOKE ALL ON FUNCTION public.contact_messages_guard() FROM PUBLIC, anon, authenticated;
CREATE TRIGGER contact_messages_guard BEFORE INSERT OR UPDATE ON public.contact_messages
  FOR EACH ROW EXECUTE FUNCTION public.contact_messages_guard();