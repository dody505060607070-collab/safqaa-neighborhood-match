ALTER TABLE public.owner_phones ADD COLUMN IF NOT EXISTS role public.app_role NOT NULL DEFAULT 'super_admin';
ALTER TABLE public.owner_phones ADD COLUMN IF NOT EXISTS added_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE public.owner_phones ADD CONSTRAINT owner_phones_staff_role CHECK (role in ('admin','super_admin'));

CREATE OR REPLACE FUNCTION public.assign_owner_role() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare r public.app_role;
begin
  if new.phone_confirmed_at is not null then
    select role into r from public.owner_phones where phone = regexp_replace(coalesce(new.phone,''), '\D', '', 'g');
    if r is not null then
      insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
      if r = 'super_admin' then insert into public.user_roles (user_id, role) values (new.id, 'super_admin') on conflict do nothing; end if;
    end if;
  end if;
  return new;
end $$;

CREATE OR REPLACE FUNCTION public.staff_phones_list() RETURNS TABLE(phone text, role public.app_role, added_at timestamptz, user_id uuid, name text, last_sign_in_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
begin
  if not public.has_role(auth.uid(), 'super_admin') then raise exception 'not allowed'; end if;
  return query select p.phone, p.role, p.added_at, u.id, coalesce(u.raw_user_meta_data->>'full_name','')::text, u.last_sign_in_at
    from public.owner_phones p left join auth.users u on u.phone_confirmed_at is not null and regexp_replace(coalesce(u.phone,''), '\D', '', 'g') = p.phone
    order by p.added_at;
end $$;

CREATE OR REPLACE FUNCTION public.staff_phone_set(_phone text, _role public.app_role) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare d text := regexp_replace(coalesce(_phone,''), '\D', '', 'g'); me text;
begin
  if not public.has_role(auth.uid(), 'super_admin') then raise exception 'not allowed'; end if;
  if _role not in ('admin','super_admin') then raise exception 'invalid role'; end if;
  if d !~ '^[1-9][0-9]{7,14}$' then raise exception 'invalid phone'; end if;
  select regexp_replace(coalesce(phone,''), '\D', '', 'g') into me from auth.users where id = auth.uid();
  if d = me and _role <> 'super_admin' then raise exception 'cannot demote yourself'; end if;
  insert into public.owner_phones(phone, role) values (d, _role) on conflict (phone) do update set role = excluded.role;
  insert into public.user_roles(user_id, role) select u.id, 'admin' from auth.users u
    where u.phone_confirmed_at is not null and regexp_replace(coalesce(u.phone,''), '\D', '', 'g') = d on conflict do nothing;
  if _role = 'super_admin' then
    insert into public.user_roles(user_id, role) select u.id, 'super_admin' from auth.users u
      where u.phone_confirmed_at is not null and regexp_replace(coalesce(u.phone,''), '\D', '', 'g') = d on conflict do nothing;
  else
    delete from public.user_roles ur using auth.users u where ur.user_id = u.id and ur.role = 'super_admin'
      and regexp_replace(coalesce(u.phone,''), '\D', '', 'g') = d
      and not exists (select 1 from public.owner_emails e where e.email = lower(coalesce(u.email,'')));
  end if;
  insert into public.audit_log(actor, action, detail) values (auth.uid(), 'staff_phone_set', jsonb_build_object('phone', d, 'role', _role));
end $$;

CREATE OR REPLACE FUNCTION public.staff_phone_remove(_phone text) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
declare d text := regexp_replace(coalesce(_phone,''), '\D', '', 'g'); me text;
begin
  if not public.has_role(auth.uid(), 'super_admin') then raise exception 'not allowed'; end if;
  select regexp_replace(coalesce(phone,''), '\D', '', 'g') into me from auth.users where id = auth.uid();
  if d = me then raise exception 'cannot remove yourself'; end if;
  if (select count(*) from public.owner_phones where role = 'super_admin' and phone <> d) = 0 then raise exception 'last super admin'; end if;
  delete from public.owner_phones where phone = d;
  delete from public.user_roles ur using auth.users u where ur.user_id = u.id and ur.role in ('admin','super_admin')
    and regexp_replace(coalesce(u.phone,''), '\D', '', 'g') = d
    and not exists (select 1 from public.owner_emails e where e.email = lower(coalesce(u.email,'')));
  insert into public.audit_log(actor, action, detail) values (auth.uid(), 'staff_phone_remove', jsonb_build_object('phone', d));
end $$;

REVOKE EXECUTE ON FUNCTION public.staff_phones_list() FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.staff_phone_set(text, public.app_role) FROM public, anon;
REVOKE EXECUTE ON FUNCTION public.staff_phone_remove(text) FROM public, anon;
GRANT EXECUTE ON FUNCTION public.staff_phones_list() TO authenticated;
GRANT EXECUTE ON FUNCTION public.staff_phone_set(text, public.app_role) TO authenticated;
GRANT EXECUTE ON FUNCTION public.staff_phone_remove(text) TO authenticated;

CREATE TABLE public.support_tickets (
  id uuid primary key default gen_random_uuid(),
  ref text not null default ('TK-' || to_char(now(), 'YYMMDD') || '-' || substr(md5(random()::text), 1, 4)),
  user_id uuid not null default auth.uid(),
  name text not null default '',
  category text not null,
  subject text not null check (char_length(subject) between 2 and 200),
  body text not null check (char_length(body) between 10 and 2000),
  status text not null default 'open' check (status in ('open','in_progress','closed')),
  reply text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
GRANT SELECT, INSERT, UPDATE ON public.support_tickets TO authenticated;
GRANT ALL ON public.support_tickets TO service_role;
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
CREATE POLICY "own tickets read" ON public.support_tickets FOR SELECT TO authenticated USING (user_id = auth.uid() OR public.is_staff(auth.uid()));
CREATE POLICY "own tickets create" ON public.support_tickets FOR INSERT TO authenticated WITH CHECK (user_id = auth.uid() AND status = 'open' AND reply IS NULL);
CREATE POLICY "staff update tickets" ON public.support_tickets FOR UPDATE TO authenticated USING (public.is_staff(auth.uid())) WITH CHECK (public.is_staff(auth.uid()));

CREATE OR REPLACE FUNCTION public.trg_ticket_notify() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
begin
  if tg_op = 'INSERT' then
    perform notify_admins('ticket', 'شكوى/تذكرة جديدة', new.category || ' • ' || new.subject, '/admin/support');
  elsif new.reply is distinct from old.reply or new.status is distinct from old.status then
    new.updated_at := now();
    perform notify(new.user_id, 'ticket', 'تحديث على تذكرتك ' || new.ref, coalesce(new.reply, 'تم تحديث الحالة'), '/support');
  end if;
  return new;
end $$;
REVOKE EXECUTE ON FUNCTION public.trg_ticket_notify() FROM public, anon, authenticated;
CREATE TRIGGER support_ticket_insert AFTER INSERT ON public.support_tickets FOR EACH ROW EXECUTE FUNCTION public.trg_ticket_notify();
CREATE TRIGGER support_ticket_update BEFORE UPDATE ON public.support_tickets FOR EACH ROW EXECUTE FUNCTION public.trg_ticket_notify();
ALTER PUBLICATION supabase_realtime ADD TABLE public.support_tickets;