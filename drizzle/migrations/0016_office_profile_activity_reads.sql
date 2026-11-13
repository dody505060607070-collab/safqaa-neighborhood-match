CREATE OR REPLACE FUNCTION public.admin_office_detail(_office uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE result jsonb;
BEGIN
 IF NOT public.is_staff(auth.uid()) THEN RAISE EXCEPTION 'Forbidden'; END IF;
 SELECT jsonb_build_object('office',to_jsonb(o),'profile',coalesce(u.data->'office','{}'::jsonb),'subscription_ends_at',(select max(s.ends_at) from public.subscriptions s where s.office_user_id=o.user_id and s.starts_at<=now() and s.ends_at>now()),'entitlement',public.office_entitlement(o.user_id),'metrics',jsonb_build_object('matched_requests',(select count(*) from public.market_requests r where public.office_can_receive(o.user_id,r.id)),'offers',(select count(*) from public.market_offers f where f.office_id=o.user_id),'clients',(select count(distinct m.client_id) from public.market_messages m where m.office_id=o.user_id),'messages',(select count(*) from public.market_messages m where m.office_id=o.user_id),'profile_views',(select count(*) from public.app_events e where e.path='/offices/'||o.user_id and e.kind in ('open','view')),'profile_visitors',(select count(distinct e.session_id) from public.app_events e where e.path='/offices/'||o.user_id and e.kind in ('open','view')),'office_sessions',(select count(distinct e.session_id) from public.app_events e where e.user_id=o.user_id and e.kind='open')),'properties',coalesce(u.data->'properties','[]'::jsonb)) INTO result FROM public.office_profiles o LEFT JOIN public.user_state u ON u.user_id=o.user_id WHERE o.user_id=_office;
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.admin_office_detail(uuid) FROM PUBLIC,anon;
GRANT EXECUTE ON FUNCTION public.admin_office_detail(uuid) TO authenticated,service_role;
CREATE OR REPLACE FUNCTION public.public_office_profile(_office uuid) RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
 SELECT jsonb_build_object('id',o.user_id,'name',o.name,'city',o.city,'verified',o.status='approved','since',o.created_at,'coverage',o.coverage,'types',o.types,'purposes',o.purposes,'about',coalesce(u.data->'office'->>'about',''),'address',coalesce(u.data->'office'->>'address',''),'latitude',u.data->'office'->'latitude','longitude',u.data->'office'->'longitude') FROM public.office_profiles o LEFT JOIN public.user_state u ON u.user_id=o.user_id WHERE o.user_id=_office AND o.status='approved';
$$;
REVOKE ALL ON FUNCTION public.public_office_profile(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.public_office_profile(uuid) TO anon,authenticated,service_role;