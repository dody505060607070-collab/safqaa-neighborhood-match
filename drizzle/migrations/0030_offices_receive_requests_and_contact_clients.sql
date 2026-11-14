CREATE OR REPLACE FUNCTION public.office_can_receive(_office uuid, _req text)
 RETURNS boolean
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$ SELECT (_office=auth.uid() OR public.is_staff(auth.uid()) OR auth.role()='service_role' OR pg_trigger_depth()>0 OR (auth.uid() IS NULL AND current_setting('role',true) NOT IN ('anon','authenticated'))) AND exists(SELECT 1 FROM public.office_profiles o JOIN public.market_requests r ON r.id=_req WHERE o.user_id=_office AND r.status='active' AND o.status='approved' AND public.office_entitlement(o.user_id)<>'expired' AND (cardinality(o.types)=0 OR r.type=any(o.types)) AND (cardinality(o.purposes)=0 OR r.purpose=any(o.purposes)) AND exists(SELECT 1 FROM jsonb_array_elements(o.coverage) c WHERE c->>'city'=r.city AND (c->'districts'='"all"'::jsonb OR 'كل الأحياء'=any(r.districts) OR exists(SELECT 1 FROM jsonb_array_elements_text(CASE WHEN jsonb_typeof(c->'districts')='array' THEN c->'districts' ELSE '[]'::jsonb END) d WHERE d=any(r.districts))))); $function$;

DROP POLICY IF EXISTS "chat participants write" ON public.market_messages;
CREATE POLICY "chat participants write" ON public.market_messages FOR INSERT TO authenticated WITH CHECK (
  sender_id = auth.uid() AND (
    (auth.uid() = office_id AND (public.office_can_receive(auth.uid(), request_id) OR EXISTS (SELECT 1 FROM public.market_offers f WHERE f.request_id = market_messages.request_id AND f.office_id = auth.uid())))
    OR (EXISTS (SELECT 1 FROM public.market_requests r WHERE r.id = market_messages.request_id AND r.client_id = auth.uid())
        AND (EXISTS (SELECT 1 FROM public.market_offers f WHERE f.request_id = market_messages.request_id AND f.office_id = market_messages.office_id)
             OR EXISTS (SELECT 1 FROM public.market_messages m WHERE m.request_id = market_messages.request_id AND m.office_id = market_messages.office_id AND m.sender_id = market_messages.office_id)))
  )
);

CREATE OR REPLACE FUNCTION public.trg_request_notify()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
begin
  insert into notifications(user_id, kind, title, body, link)
  select p.user_id, 'request', 'طلب جديد في نطاقك', new.city || ' • ' || new.type, '/office/requests/' || new.id
  from office_profiles p where p.user_id <> new.client_id and office_can_receive(p.user_id, new.id);
  return new;
end $function$;