create table public.owner_phones (phone text primary key);
grant all on public.owner_phones to service_role;
alter table public.owner_phones enable row level security;

create or replace function public.assign_owner_role() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.phone_confirmed_at is not null and exists (select 1 from public.owner_phones where phone = regexp_replace(coalesce(new.phone,''), '\D', '', 'g')) then
    insert into public.user_roles (user_id, role) values (new.id, 'super_admin') on conflict do nothing;
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;
  return new;
end $$;
create trigger on_auth_phone_confirmed after insert or update of phone_confirmed_at on auth.users for each row execute function public.assign_owner_role();

create policy "admins read roles" on public.user_roles for select to authenticated using (public.has_role(auth.uid(), 'admin'));

create table public.contract_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  company text not null, contact_name text not null, phone text not null, email text, city text not null, notes text,
  status text not null default 'new', created_at timestamptz not null default now()
);
grant select, insert, update on public.contract_requests to authenticated; grant insert on public.contract_requests to anon; grant all on public.contract_requests to service_role;
alter table public.contract_requests enable row level security;
create policy "anyone submits" on public.contract_requests for insert to anon, authenticated with check (status = 'new' and (user_id is null or user_id = auth.uid()));
create policy "own or admin read" on public.contract_requests for select to authenticated using (user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "admin update" on public.contract_requests for update to authenticated using (public.has_role(auth.uid(), 'admin'));

create table public.plans (
  id uuid primary key default gen_random_uuid(),
  name text not null, period text not null default 'monthly', price_sar numeric, active boolean not null default true, created_at timestamptz not null default now()
);
grant select on public.plans to anon, authenticated; grant insert, update, delete on public.plans to authenticated; grant all on public.plans to service_role;
alter table public.plans enable row level security;
create policy "active plans public" on public.plans for select to anon, authenticated using (active or public.has_role(auth.uid(), 'admin'));
create policy "super admin manage plans" on public.plans for all to authenticated using (public.has_role(auth.uid(), 'super_admin')) with check (public.has_role(auth.uid(), 'super_admin'));

create table public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  office_user_id uuid not null, office_name text not null, plan_id uuid references public.plans(id),
  source text not null default 'contract', starts_at timestamptz not null default now(), ends_at timestamptz not null,
  created_by uuid, created_at timestamptz not null default now()
);
grant select, insert, update, delete on public.subscriptions to authenticated; grant all on public.subscriptions to service_role;
alter table public.subscriptions enable row level security;
create policy "own or admin read subs" on public.subscriptions for select to authenticated using (office_user_id = auth.uid() or public.has_role(auth.uid(), 'admin'));
create policy "admin manage subs" on public.subscriptions for all to authenticated using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));

create table public.audit_log (id uuid primary key default gen_random_uuid(), actor uuid, action text not null, detail jsonb, at timestamptz not null default now());
grant select, insert on public.audit_log to authenticated; grant all on public.audit_log to service_role;
alter table public.audit_log enable row level security;
create policy "admin read audit" on public.audit_log for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create policy "admin write audit" on public.audit_log for insert to authenticated with check (public.has_role(auth.uid(), 'admin') and actor = auth.uid());