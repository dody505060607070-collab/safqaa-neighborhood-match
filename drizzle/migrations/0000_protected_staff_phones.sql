ALTER TABLE public.owner_phones ADD COLUMN IF NOT EXISTS locked boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION public.owner_phones_lock_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF old.locked THEN RAISE EXCEPTION 'protected staff phone'; END IF;
    RETURN old;
  END IF;
  IF old.locked AND (NOT new.locked OR new.phone <> old.phone) THEN
    RAISE EXCEPTION 'protected staff phone';
  END IF;
  RETURN new;
END $$;

DROP TRIGGER IF EXISTS owner_phones_lock_guard ON public.owner_phones;
CREATE TRIGGER owner_phones_lock_guard BEFORE UPDATE OR DELETE ON public.owner_phones
FOR EACH ROW EXECUTE FUNCTION public.owner_phones_lock_guard();

CREATE OR REPLACE FUNCTION public.user_roles_lock_guard()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF old.role = 'admin'
     AND auth.uid() IS NOT NULL AND auth.uid() <> old.user_id
     AND EXISTS (
       SELECT 1 FROM auth.users u JOIN public.owner_phones p
         ON p.phone = regexp_replace(coalesce(u.phone,''), '\D', '', 'g')
       WHERE u.id = old.user_id AND u.phone_confirmed_at IS NOT NULL AND p.locked
     ) THEN
    RAISE EXCEPTION 'protected staff phone';
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN old; END IF;
  RETURN new;
END $$;

DROP TRIGGER IF EXISTS user_roles_lock_guard ON public.user_roles;
CREATE TRIGGER user_roles_lock_guard BEFORE UPDATE OR DELETE ON public.user_roles
FOR EACH ROW EXECUTE FUNCTION public.user_roles_lock_guard();

REVOKE EXECUTE ON FUNCTION public.owner_phones_lock_guard() FROM public, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.user_roles_lock_guard() FROM public, anon, authenticated;

DROP FUNCTION IF EXISTS public.staff_phones_list();
CREATE FUNCTION public.staff_phones_list()
RETURNS TABLE(phone text, role app_role, added_at timestamptz, user_id uuid, name text, last_sign_in_at timestamptz, locked boolean)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
begin
  if not public.has_role(auth.uid(), 'super_admin') then raise exception 'not allowed'; end if;
  return query select p.phone, p.role, p.added_at, u.id, coalesce(u.raw_user_meta_data->>'full_name','')::text, u.last_sign_in_at, p.locked
    from public.owner_phones p left join auth.users u on u.phone_confirmed_at is not null and regexp_replace(coalesce(u.phone,''), '\D', '', 'g') = p.phone
    order by p.added_at;
end $$;
REVOKE EXECUTE ON FUNCTION public.staff_phones_list() FROM public, anon;
GRANT EXECUTE ON FUNCTION public.staff_phones_list() TO authenticated, service_role;