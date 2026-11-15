CREATE OR REPLACE FUNCTION public.staff_contact_user(_user uuid, _subject text, _body text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE _id uuid; _name text;
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Not allowed'; END IF;
  IF length(trim(coalesce(_body,''))) < 2 OR length(_body) > 2000 THEN RAISE EXCEPTION 'Invalid message'; END IF;
  SELECT coalesce(nullif(o.name,''), '') INTO _name FROM public.office_profiles o WHERE o.user_id = _user;
  INSERT INTO public.support_tickets(user_id, name, category, subject, body, status)
  VALUES (_user, coalesce(_name,''), 'المكتب والاشتراك', left(coalesce(nullif(trim(_subject),''),'رسالة من فريق صفقة'),200),
          rpad(trim(_body), greatest(10, length(trim(_body))), ' '), 'in_progress')
  RETURNING id INTO _id;
  INSERT INTO public.ticket_replies(ticket_id, actor, body) VALUES (_id, auth.uid(), trim(_body));
  PERFORM public.notify(_user, 'ticket', 'رسالة من فريق صفقة', left(trim(_body), 140), '/support');
  RETURN _id;
END $$;
REVOKE ALL ON FUNCTION public.staff_contact_user(uuid, text, text) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.staff_contact_user(uuid, text, text) TO authenticated;