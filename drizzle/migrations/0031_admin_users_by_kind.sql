CREATE OR REPLACE FUNCTION public.admin_users_by_kind(_kind text DEFAULT '', _q text DEFAULT '', _limit int DEFAULT 50, _offset int DEFAULT 0)
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE r jsonb; q text := lower(trim(coalesce(_q,''))); k text := coalesce(_kind,'');
BEGIN
  IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'forbidden'; END IF;
  WITH base AS (
    SELECT u.id, u.phone, u.created_at, u.last_sign_in_at,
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
END $$;
REVOKE ALL ON FUNCTION public.admin_users_by_kind(text,text,int,int) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.admin_users_by_kind(text,text,int,int) TO authenticated, service_role;