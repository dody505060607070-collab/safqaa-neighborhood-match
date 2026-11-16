CREATE OR REPLACE FUNCTION public.request_details_text(_r public.market_requests)
RETURNS text LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE
  d jsonb := coalesce(_r.data, '{}'::jsonb);
  t text; per text := ''; lines text[] := '{}'; ph text; nm text;
  mn numeric; mx numeric; amin numeric; amax numeric; rooms numeric; baths numeric;
BEGIN
  t := CASE _r.type WHEN 'apartment' THEN 'شقة' WHEN 'villa' THEN 'فيلا' WHEN 'floor' THEN 'دور' WHEN 'land' THEN 'أرض'
    WHEN 'office' THEN 'مكتب' WHEN 'shop' THEN 'محل' WHEN 'rest_house' THEN 'استراحة' WHEN 'chalet' THEN 'شاليه' WHEN 'farm' THEN 'مزرعة'
    ELSE coalesce((SELECT o.label_ar FROM public.request_catalog_options o WHERE o.kind='type' AND o.id=_r.type LIMIT 1), _r.type) END;
  lines := lines || ('🏠 ' || t || CASE WHEN _r.purpose='rent' THEN ' للإيجار' ELSE ' للشراء' END
    || CASE d->>'condition' WHEN 'new' THEN ' (جديد)' WHEN 'used' THEN ' (مستعمل)' ELSE '' END
    || CASE WHEN coalesce(d->>'category','')<>'' THEN ' • ' || (d->>'category') ELSE '' END);
  lines := lines || ('📍 ' || _r.city || CASE WHEN cardinality(_r.districts)>0 THEN ' — ' || array_to_string(_r.districts, '، ') ELSE '' END);
  IF jsonb_typeof(d->'min')='number' THEN mn := (d->>'min')::numeric; END IF;
  IF jsonb_typeof(d->'max')='number' THEN mx := (d->>'max')::numeric; END IF;
  per := CASE d->>'period' WHEN 'yearly' THEN ' سنويًا' WHEN 'monthly' THEN ' شهريًا' ELSE '' END;
  IF coalesce(mx,0) > 0 THEN
    lines := lines || ('💰 ' || CASE WHEN coalesce(mn,0) > 0 AND mn <> mx THEN to_char(least(mn,mx),'FM999,999,999,990') || ' – ' ELSE '' END
      || to_char(greatest(coalesce(mn,0),mx),'FM999,999,999,990') || ' ريال' || per);
  END IF;
  IF jsonb_typeof(d->'areaMin')='number' THEN amin := (d->>'areaMin')::numeric; END IF;
  IF jsonb_typeof(d->'areaMax')='number' THEN amax := (d->>'areaMax')::numeric; END IF;
  IF coalesce(amax,0) > 0 THEN
    lines := lines || ('📐 ' || CASE WHEN coalesce(amin,0) > 0 AND amin <> amax THEN to_char(least(amin,amax),'FM999,999,990') || ' – ' ELSE '' END
      || to_char(greatest(coalesce(amin,0),amax),'FM999,999,990') || ' م²');
  END IF;
  IF jsonb_typeof(d->'rooms')='number' THEN rooms := (d->>'rooms')::numeric; END IF;
  IF jsonb_typeof(d->'baths')='number' THEN baths := (d->>'baths')::numeric; END IF;
  IF coalesce(rooms,0) > 0 OR coalesce(baths,0) > 0 THEN
    lines := lines || ('🛏 ' || concat_ws(' • ', CASE WHEN rooms > 0 THEN rooms::int || ' غرف' END, CASE WHEN baths > 0 THEN baths::int || ' دورات مياه' END));
  END IF;
  IF coalesce(d->>'family','')<>'' THEN lines := lines || ('👪 ' || (d->>'family')); END IF;
  IF jsonb_typeof(d->'features')='array' AND jsonb_array_length(d->'features')>0 THEN
    lines := lines || ('✨ ' || (SELECT string_agg(x, '، ') FROM jsonb_array_elements_text(d->'features') x));
  END IF;
  IF coalesce(d->>'when','')<>'' THEN lines := lines || ('⏱ ' || (d->>'when')); END IF;
  IF coalesce(trim(d->>'notes'),'')<>'' THEN lines := lines || ('📝 ' || left(trim(d->>'notes'), 400)); END IF;
  SELECT regexp_replace(coalesce(u.phone,''), '\D', '', 'g') INTO ph FROM auth.users u WHERE u.id=_r.client_id;
  SELECT nullif(trim(s.data->>'name'),'') INTO nm FROM public.user_state s WHERE s.user_id=_r.client_id;
  lines := lines || ''::text;
  IF nm IS NOT NULL THEN lines := lines || ('👤 العميل: ' || nm); END IF;
  IF coalesce(ph,'')<>'' THEN lines := lines || ('💬 تواصل مع العميل على واتساب مباشرة:' || chr(10) || 'https://wa.me/' || ph); END IF;
  lines := lines || '📲 أو قدّم عرضك وتواصل معه من تطبيق صفقة:'::text;
  RETURN array_to_string(lines, chr(10));
EXCEPTION WHEN others THEN
  RETURN _r.city || ' • ' || _r.type;
END $$;
REVOKE ALL ON FUNCTION public.request_details_text(public.market_requests) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.request_details_text(public.market_requests) TO service_role;

CREATE OR REPLACE FUNCTION public.trg_request_notify()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE body text;
BEGIN
  body := public.request_details_text(new);
  insert into notifications(user_id, kind, title, body, link)
  select p.user_id, 'request', 'طلب عقاري جديد في نطاقك', body, '/office/requests/' || new.id
  from office_profiles p where p.user_id <> new.client_id and office_can_receive(p.user_id, new.id);
  if tg_op = 'INSERT' and new.status = 'active' then
    perform notify_admins('request_new', 'طلب عقاري جديد', new.city || ' • ' || new.type, '/admin/requests');
  end if;
  return new;
end $$;

CREATE OR REPLACE FUNCTION public.trg_office_notify()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
begin
  if tg_op = 'INSERT' then
    perform notify_admins('office_pending', 'مكتب جديد ينتظر الاعتماد', new.name, '/admin/offices/' || new.user_id);
    if new.status = 'pending' and not public.is_staff(auth.uid()) then
      perform notify(new.user_id, 'office_status', 'تم استلام طلبك من صفقة',
        'شكرًا لتسجيل «' || new.name || '» في صفقة. فريقنا يراجع بيانات مكتبك وسيتم الرد عليك قريبًا.', '/office/verification');
    end if;
  elsif new.status is distinct from old.status then
    perform notify(new.user_id, 'office_status',
      case new.status when 'approved' then 'تم قبول مكتبك في صفقة 🎉' when 'rejected' then 'لم يُعتمد مكتبك' when 'needs_info' then 'مطلوب استكمال بيانات مكتبك' else 'تحديث حالة مكتبك' end,
      case new.status when 'approved' then 'مبروك! تم قبول «' || new.name || '» في صفقة. من الآن تصلك الطلبات العقارية الجديدة في نطاقك على واتساب وداخل التطبيق بكل التفاصيل، وتقدر تتواصل مع العميل مباشرة.'
        when 'rejected' then coalesce(nullif(new.admin_note,''), 'تواصل معنا من مركز المساعدة لمعرفة التفاصيل.')
        when 'needs_info' then coalesce(nullif(new.admin_note,''), 'افتح التطبيق وأكمل البيانات المطلوبة.')
        else 'طلبك قيد المراجعة.' end,
      case new.status when 'approved' then '/office/home' else '/office/verification' end);
    if new.status = 'pending' then perform notify_admins('office_pending', 'مكتب ينتظر الاعتماد', new.name, '/admin/offices/' || new.user_id); end if;
  end if;
  return new;
end $$;

-- Admin switches an office (or someone who chose "office") back to a property-seeker account.
CREATE OR REPLACE FUNCTION public.admin_make_client(_user uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id=_user) THEN RAISE EXCEPTION 'user not found'; END IF;
  IF public.is_staff(_user) THEN RAISE EXCEPTION 'staff account'; END IF;
  DELETE FROM public.work_tasks WHERE office_id=_user;
  DELETE FROM public.office_members WHERE office_id=_user;
  DELETE FROM public.office_profiles WHERE user_id=_user;
  INSERT INTO public.user_roles(user_id, role) VALUES (_user, 'client') ON CONFLICT DO NOTHING;
  INSERT INTO public.user_state(user_id, data) VALUES (_user, jsonb_build_object('role','client'))
    ON CONFLICT (user_id) DO UPDATE SET data = public.user_state.data || jsonb_build_object('role','client'), updated_at = now();
  INSERT INTO public.audit_log(actor, action, detail) VALUES (auth.uid(), 'office_to_client', jsonb_build_object('user', _user));
  PERFORM public.notify(_user, 'account', 'تم تحويل حسابك إلى حساب باحث عن عقار', 'تقدر الحين تطلب عقارك وتوصلك العروض من المكاتب.', '/home');
END $$;
REVOKE ALL ON FUNCTION public.admin_make_client(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_make_client(uuid) TO authenticated, service_role;

CREATE OR REPLACE FUNCTION public.admin_make_office(_user uuid, _name text, _city text, _phone text, _approve boolean)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE ph text;
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;
  IF NOT EXISTS (SELECT 1 FROM auth.users WHERE id=_user) THEN RAISE EXCEPTION 'user not found'; END IF;
  IF public.is_staff(_user) THEN RAISE EXCEPTION 'staff account'; END IF;
  IF EXISTS (SELECT 1 FROM public.office_profiles WHERE user_id=_user) THEN RAISE EXCEPTION 'already office'; END IF;
  IF length(trim(coalesce(_name,''))) NOT BETWEEN 2 AND 120 THEN RAISE EXCEPTION 'invalid name'; END IF;
  IF length(trim(coalesce(_city,''))) NOT BETWEEN 2 AND 80 THEN RAISE EXCEPTION 'invalid city'; END IF;
  SELECT coalesce(nullif(trim(_phone),''), '+'||u.phone, '') INTO ph FROM auth.users u WHERE u.id=_user;
  IF length(ph) > 20 THEN RAISE EXCEPTION 'invalid phone'; END IF;
  DELETE FROM public.user_roles WHERE user_id=_user AND role='client';
  INSERT INTO public.user_state(user_id, data) VALUES (_user, jsonb_build_object('role','office'))
    ON CONFLICT (user_id) DO UPDATE SET data = public.user_state.data || jsonb_build_object('role','office'), updated_at = now();
  INSERT INTO public.office_profiles(user_id, name, city, phone, coverage, types, purposes, status, admin_note)
  VALUES (_user, trim(_name), trim(_city), ph,
    jsonb_build_array(jsonb_build_object('city', trim(_city), 'districts', 'all')),
    ARRAY['apartment','villa','floor','land','office','shop','rest_house','chalet','farm'], ARRAY['rent','buy'],
    CASE WHEN _approve THEN 'approved' ELSE 'pending' END, 'حُوّل من حساب عميل بواسطة الإدارة');
  INSERT INTO public.audit_log(actor, action, detail) VALUES (auth.uid(), 'client_to_office', jsonb_build_object('user', _user, 'name', trim(_name), 'city', trim(_city), 'approved', _approve));
  PERFORM public.notify(_user, 'office_status', 'تم تحويل حسابك إلى مكتب عقاري',
    CASE WHEN _approve THEN 'مكتبك معتمد الآن، وتصلك الطلبات الجديدة في نطاقك على واتساب وداخل التطبيق.' ELSE 'أكمل بيانات المكتب لمراجعتها واعتمادها.' END,
    CASE WHEN _approve THEN '/office/home' ELSE '/office/verification' END);
END $$;

CREATE OR REPLACE FUNCTION public.admin_users_by_kind(_kind text DEFAULT '', _q text DEFAULT '', _limit int DEFAULT 50, _offset int DEFAULT 0)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r jsonb; q text := lower(trim(coalesce(_q,''))); k text := coalesce(_kind,'');
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;
  WITH base AS (
    SELECT u.id, u.phone, u.created_at, u.last_sign_in_at, (u.banned_until IS NOT NULL AND u.banned_until > now()) AS suspended,
      CASE WHEN u.email LIKE '%@phone.safqa.app' THEN NULL ELSE u.email END AS email,
      coalesce(nullif(s.data->>'name',''), nullif(u.raw_user_meta_data->>'name',''), '') AS name,
      coalesce(s.data->>'role','') AS saved_role,
      (SELECT array_agg(ur.role::text) FROM public.user_roles ur WHERE ur.user_id=u.id) AS roles,
      (SELECT count(*) FROM public.market_requests m WHERE m.client_id=u.id) AS requests,
      o.status AS office_status, o.name AS office_name, o.city AS office_city, o.phone AS office_phone
    FROM auth.users u
    LEFT JOIN public.user_state s ON s.user_id=u.id
    LEFT JOIN public.office_profiles o ON o.user_id=u.id
  ), typed AS (
    SELECT b.*, CASE
      WHEN EXISTS (SELECT 1 FROM unnest(coalesce(b.roles,'{}'::text[])) x WHERE x IN ('admin','super_admin')) THEN 'staff'
      WHEN b.office_status IS NOT NULL THEN 'office'
      WHEN b.saved_role='office' AND NOT ('client' = ANY(coalesce(b.roles,'{}'::text[]))) THEN 'office'
      ELSE 'client' END AS kind
    FROM base b
  ), f AS (
    SELECT * FROM typed WHERE (k='' OR kind=k) AND (q='' OR lower(name) LIKE '%'||q||'%' OR (regexp_replace(q,'\D','','g')<>'' AND (coalesce(phone,'') LIKE '%'||regexp_replace(q,'\D','','g')||'%' OR regexp_replace(coalesce(office_phone,''),'\D','','g') LIKE '%'||regexp_replace(q,'\D','','g')||'%')) OR lower(coalesce(email,'')) LIKE '%'||q||'%' OR lower(coalesce(office_name,'')) LIKE '%'||q||'%')
  )
  SELECT jsonb_build_object(
    'total', (SELECT count(*) FROM f),
    'today', (SELECT count(*) FROM typed WHERE (k='' OR kind=k) AND created_at > now()-interval '1 day'),
    'counts', jsonb_build_object('client',(SELECT count(*) FROM typed WHERE kind='client'),'office',(SELECT count(*) FROM typed WHERE kind='office'),'staff',(SELECT count(*) FROM typed WHERE kind='staff')),
    'rows', coalesce((SELECT jsonb_agg(to_jsonb(x) ORDER BY x.created_at DESC) FROM (SELECT * FROM f ORDER BY created_at DESC LIMIT greatest(1,least(_limit,1000)) OFFSET greatest(0,_offset)) x), '[]'::jsonb)
  ) INTO r;
  RETURN r;
END $$;

-- Full staff-only profile of one seeker/office account.
CREATE OR REPLACE FUNCTION public.admin_user_detail(_user uuid)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r jsonb;
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;
  SELECT jsonb_build_object(
    'id', u.id, 'phone', u.phone, 'created_at', u.created_at, 'last_sign_in_at', u.last_sign_in_at,
    'suspended', (u.banned_until IS NOT NULL AND u.banned_until > now()),
    'email', CASE WHEN u.email LIKE '%@phone.safqa.app' THEN NULL ELSE u.email END,
    'name', coalesce(nullif(s.data->>'name',''), nullif(u.raw_user_meta_data->>'name',''), ''),
    'saved_role', coalesce(s.data->>'role',''),
    'roles', (SELECT coalesce(jsonb_agg(ur.role::text), '[]'::jsonb) FROM public.user_roles ur WHERE ur.user_id=u.id),
    'office', (SELECT jsonb_build_object('name', o.name, 'status', o.status, 'city', o.city, 'phone', o.phone, 'created_at', o.created_at, 'approved_at', o.approved_at) FROM public.office_profiles o WHERE o.user_id=u.id),
    'requests', (SELECT coalesce(jsonb_agg(jsonb_build_object('id', m.id, 'city', m.city, 'type', m.type, 'purpose', m.purpose, 'districts', m.districts, 'status', m.status, 'created_at', m.created_at, 'min', m.data->'min', 'max', m.data->'max', 'period', m.data->>'period') ORDER BY m.created_at DESC), '[]'::jsonb) FROM (SELECT * FROM public.market_requests WHERE client_id=u.id ORDER BY created_at DESC LIMIT 50) m),
    'offers_received', (SELECT count(*) FROM public.market_offers WHERE client_id=u.id),
    'offers_sent', (SELECT count(*) FROM public.market_offers WHERE office_id=u.id),
    'tickets', (SELECT count(*) FROM public.support_tickets WHERE user_id=u.id)
  ) INTO r
  FROM auth.users u LEFT JOIN public.user_state s ON s.user_id=u.id WHERE u.id=_user;
  RETURN r;
END $$;
REVOKE ALL ON FUNCTION public.admin_user_detail(uuid) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_user_detail(uuid) TO authenticated, service_role;