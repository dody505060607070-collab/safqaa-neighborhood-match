CREATE OR REPLACE FUNCTION public.market_request_validate()
 RETURNS trigger LANGUAGE plpgsql SET search_path TO 'public'
AS $function$ DECLARE _path text; BEGIN
IF NEW.city='' OR NEW.type NOT IN ('apartment','villa','floor','land','office','shop','rest_house','chalet','farm') OR NEW.purpose NOT IN ('rent','buy') OR NEW.status NOT IN ('active','closed','expired','draft') THEN RAISE EXCEPTION 'Invalid request'; END IF;
IF coalesce((NEW.data->>'min')::numeric,0)<=0 OR coalesce((NEW.data->>'max')::numeric,0)<(NEW.data->>'min')::numeric THEN RAISE EXCEPTION 'Invalid budget'; END IF;
IF NEW.data ? 'attachments' THEN IF jsonb_typeof(NEW.data->'attachments')<>'array' THEN RAISE EXCEPTION 'Invalid attachments'; END IF;
FOR _path IN SELECT jsonb_array_elements_text(NEW.data->'attachments') LOOP IF split_part(_path,'/',1)<>NEW.client_id::text THEN RAISE EXCEPTION 'Invalid attachment owner'; END IF; END LOOP; END IF;
RETURN NEW; END $function$;

CREATE OR REPLACE FUNCTION public.trg_request_notify()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
begin
  insert into notifications(user_id, kind, title, body, link)
  select p.user_id, 'request', 'طلب جديد في نطاقك', new.city || ' • ' || new.type, '/office/requests/' || new.id
  from office_profiles p where p.user_id <> new.client_id and office_can_receive(p.user_id, new.id);
  if tg_op = 'INSERT' and new.status = 'active' then
    perform notify_admins('request_new', 'طلب عقاري جديد', new.city || ' • ' || new.type, '/admin/requests');
  end if;
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.trg_office_notify()
 RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
begin
  if tg_op = 'INSERT' then
    perform notify_admins('office_pending', 'مكتب جديد ينتظر الاعتماد', new.name, '/admin/offices/' || new.user_id);
  elsif new.status is distinct from old.status then
    perform notify(new.user_id, 'office_status',
      case new.status when 'approved' then 'تم اعتماد مكتبك في صفقة' when 'rejected' then 'لم يُعتمد مكتبك' when 'needs_info' then 'مطلوب استكمال بيانات مكتبك' else 'تحديث حالة مكتبك' end,
      case new.status when 'approved' then 'مرحبًا بك في صفقة. ستصلك الطلبات العقارية الجديدة في نطاقك على التطبيق وواتساب.'
        when 'rejected' then coalesce(nullif(new.admin_note,''), 'تواصل معنا من مركز المساعدة لمعرفة التفاصيل.')
        when 'needs_info' then coalesce(nullif(new.admin_note,''), 'افتح التطبيق وأكمل البيانات المطلوبة.')
        else 'طلبك قيد المراجعة.' end,
      case new.status when 'approved' then '/office/home' else '/office/verification' end);
    if new.status = 'pending' then perform notify_admins('office_pending', 'مكتب ينتظر الاعتماد', new.name, '/admin/offices/' || new.user_id); end if;
  end if;
  return new;
end $function$;

CREATE OR REPLACE FUNCTION public.admin_delete_request(_id text)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;
  DELETE FROM public.market_reports WHERE offer_id IN (SELECT id FROM public.market_offers WHERE request_id=_id);
  DELETE FROM public.market_messages WHERE request_id=_id;
  DELETE FROM public.market_offers WHERE request_id=_id;
  DELETE FROM public.market_requests WHERE id=_id;
  IF NOT FOUND THEN RAISE EXCEPTION 'not found'; END IF;
  INSERT INTO public.audit_log(actor, action, detail) VALUES (auth.uid(), 'admin_delete_request', jsonb_build_object('request', _id));
END $function$;
REVOKE ALL ON FUNCTION public.admin_delete_request(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_request(text) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_delete_user_data(_user uuid)
 RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF _user = auth.uid() OR public.is_staff(_user) THEN RAISE EXCEPTION 'staff account'; END IF;
  DELETE FROM public.work_tasks WHERE office_id=_user; UPDATE public.work_tasks SET assignee=NULL WHERE assignee=_user;
  DELETE FROM public.office_members WHERE user_id=_user OR office_id=_user;
  DELETE FROM public.market_reports WHERE user_id=_user OR offer_id IN (SELECT id FROM public.market_offers WHERE client_id=_user OR office_id=_user OR request_id IN (SELECT id FROM public.market_requests WHERE client_id=_user));
  DELETE FROM public.market_messages WHERE client_id=_user OR office_id=_user OR sender_id=_user OR request_id IN (SELECT id FROM public.market_requests WHERE client_id=_user);
  DELETE FROM public.market_offers WHERE client_id=_user OR office_id=_user OR request_id IN (SELECT id FROM public.market_requests WHERE client_id=_user);
  DELETE FROM public.market_requests WHERE client_id=_user;
  DELETE FROM public.office_profiles WHERE user_id=_user;
  DELETE FROM public.notifications WHERE user_id=_user;
  DELETE FROM public.push_tokens WHERE user_id=_user;
  DELETE FROM public.app_events WHERE user_id=_user;
  DELETE FROM public.user_state WHERE user_id=_user;
  DELETE FROM public.user_roles WHERE user_id=_user;
  DELETE FROM public.contract_requests WHERE user_id=_user;
  DELETE FROM public.subscriptions WHERE office_user_id=_user;
  INSERT INTO public.audit_log(actor, action, detail) VALUES (auth.uid(), 'admin_delete_user', jsonb_build_object('user', _user));
END $function$;
REVOKE ALL ON FUNCTION public.admin_delete_user_data(uuid) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.admin_delete_user_data(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.admin_users_by_kind(_kind text DEFAULT ''::text, _q text DEFAULT ''::text, _limit integer DEFAULT 50, _offset integer DEFAULT 0)
 RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE r jsonb; q text := lower(trim(coalesce(_q,''))); k text := coalesce(_kind,'');
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;
  WITH base AS (
    SELECT u.id, u.phone, u.created_at, u.last_sign_in_at,
      (u.banned_until IS NOT NULL AND u.banned_until > now()) AS suspended,
      CASE WHEN u.email LIKE '%@phone.safqa.app' THEN NULL ELSE u.email END AS email,
      coalesce(nullif(s.data->>'name',''), nullif(u.raw_user_meta_data->>'name',''), '') AS name,
      coalesce(s.data->>'role','') AS saved_role,
      (SELECT array_agg(ur.role::text) FROM public.user_roles ur WHERE ur.user_id=u.id) AS roles,
      (SELECT count(*) FROM public.market_requests m WHERE m.client_id=u.id) AS requests,
      o.status AS office_status, o.name AS office_name, o.city AS office_city
    FROM auth.users u
    LEFT JOIN public.user_state s ON s.user_id=u.id
    LEFT JOIN public.office_profiles o ON o.user_id=u.id
  ), typed AS (
    SELECT b.*, CASE
      WHEN EXISTS (SELECT 1 FROM unnest(coalesce(b.roles,'{}'::text[])) x WHERE x IN ('admin','super_admin')) THEN 'staff'
      WHEN b.office_status IS NOT NULL OR b.saved_role='office' THEN 'office'
      ELSE 'client' END AS kind
    FROM base b
  ), f AS (
    SELECT * FROM typed WHERE (k='' OR kind=k) AND (q='' OR lower(name) LIKE '%'||q||'%' OR (regexp_replace(q,'\D','','g')<>'' AND coalesce(phone,'') LIKE '%'||regexp_replace(q,'\D','','g')||'%') OR lower(coalesce(email,'')) LIKE '%'||q||'%' OR lower(coalesce(office_name,'')) LIKE '%'||q||'%')
  )
  SELECT jsonb_build_object(
    'total', (SELECT count(*) FROM f),
    'today', (SELECT count(*) FROM typed WHERE (k='' OR kind=k) AND created_at > now()-interval '1 day'),
    'counts', jsonb_build_object('client',(SELECT count(*) FROM typed WHERE kind='client'),'office',(SELECT count(*) FROM typed WHERE kind='office'),'staff',(SELECT count(*) FROM typed WHERE kind='staff')),
    'rows', coalesce((SELECT jsonb_agg(to_jsonb(x) ORDER BY x.created_at DESC) FROM (SELECT * FROM f ORDER BY created_at DESC LIMIT greatest(1,least(_limit,200)) OFFSET greatest(0,_offset)) x), '[]'::jsonb)
  ) INTO r;
  RETURN r;
END $function$;