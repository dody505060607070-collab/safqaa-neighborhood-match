CREATE OR REPLACE FUNCTION public.admin_users_list(_q text DEFAULT '', _limit int DEFAULT 50, _offset int DEFAULT 0)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r jsonb; q text := lower(trim(coalesce(_q,'')));
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;
  WITH base AS (
    SELECT u.id, u.phone, u.created_at, u.last_sign_in_at,
      CASE WHEN u.email LIKE '%@phone.safqa.app' THEN NULL ELSE u.email END AS email,
      coalesce(nullif(s.data->>'name',''), nullif(u.raw_user_meta_data->>'name',''), '') AS name,
      coalesce(s.data->>'role','') AS saved_role,
      (SELECT array_agg(ur.role::text) FROM public.user_roles ur WHERE ur.user_id=u.id) AS roles,
      (SELECT count(*) FROM public.market_requests m WHERE m.client_id=u.id) AS requests,
      o.status AS office_status, o.name AS office_name
    FROM auth.users u
    LEFT JOIN public.user_state s ON s.user_id=u.id
    LEFT JOIN public.office_profiles o ON o.user_id=u.id
  ), f AS (
    SELECT * FROM base WHERE q='' OR lower(name) LIKE '%'||q||'%' OR coalesce(phone,'') LIKE '%'||regexp_replace(q,'\D','','g')||'%' AND regexp_replace(q,'\D','','g')<>'' OR lower(coalesce(email,'')) LIKE '%'||q||'%' OR lower(coalesce(office_name,'')) LIKE '%'||q||'%'
  )
  SELECT jsonb_build_object(
    'total', (SELECT count(*) FROM f),
    'today', (SELECT count(*) FROM base WHERE created_at > now()-interval '1 day'),
    'rows', coalesce((SELECT jsonb_agg(to_jsonb(x) ORDER BY x.created_at DESC) FROM (SELECT * FROM f ORDER BY created_at DESC LIMIT greatest(1,least(_limit,200)) OFFSET greatest(0,_offset)) x), '[]'::jsonb)
  ) INTO r;
  RETURN r;
END $$;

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
  INSERT INTO public.office_profiles(user_id, name, city, phone, coverage, types, purposes, status, admin_note)
  VALUES (_user, trim(_name), trim(_city), ph,
    jsonb_build_array(jsonb_build_object('city', trim(_city), 'districts', 'all')),
    ARRAY['apartment','villa','floor','land','office','shop'], ARRAY['rent','buy'],
    CASE WHEN _approve THEN 'approved' ELSE 'pending' END, 'حُوّل من حساب عميل بواسطة الإدارة');
  INSERT INTO public.audit_log(actor, action, detail) VALUES (auth.uid(), 'client_to_office', jsonb_build_object('user', _user, 'name', trim(_name), 'city', trim(_city), 'approved', _approve));
  PERFORM public.notify(_user, 'office_status', 'تم تحويل حسابك إلى مكتب عقاري',
    CASE WHEN _approve THEN 'مكتبك معتمد الآن. أكمل نطاق الخدمة وبيانات المكتب.' ELSE 'أكمل بيانات المكتب لمراجعتها واعتمادها.' END,
    CASE WHEN _approve THEN '/office/home' ELSE '/office/verification' END);
END $$;

REVOKE ALL ON FUNCTION public.admin_users_list(text,int,int) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.admin_make_office(uuid,text,text,text,boolean) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_users_list(text,int,int) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.admin_make_office(uuid,text,text,text,boolean) TO authenticated, service_role;