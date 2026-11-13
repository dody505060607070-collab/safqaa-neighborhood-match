create table public.owner_emails (email text primary key);
grant all on public.owner_emails to service_role;
alter table public.owner_emails enable row level security;

create or replace function public.assign_owner_role_email() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.email_confirmed_at is not null and exists (select 1 from public.owner_emails where email = lower(coalesce(new.email,''))) then
    insert into public.user_roles (user_id, role) values (new.id, 'super_admin') on conflict do nothing;
    insert into public.user_roles (user_id, role) values (new.id, 'admin') on conflict do nothing;
  end if;
  return new;
end $$;
create trigger on_auth_email_confirmed after insert or update of email_confirmed_at on auth.users for each row execute function public.assign_owner_role_email();

-- When an owner email is added later, grant existing confirmed users immediately.
create or replace function public.owner_email_added() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.email := lower(trim(new.email));
  insert into public.user_roles (user_id, role) select id, r from auth.users, unnest(array['super_admin','admin']::app_role[]) r
    where lower(email) = new.email and email_confirmed_at is not null on conflict do nothing;
  return new;
end $$;
create trigger owner_email_added before insert on public.owner_emails for each row execute function public.owner_email_added();

create table public.whatsapp_config (
  id int primary key default 1 check (id = 1),
  provider text not null default 'evolution',
  api_url text not null,
  instance text not null,
  api_key text not null,
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.whatsapp_config to authenticated;
grant all on public.whatsapp_config to service_role;
alter table public.whatsapp_config enable row level security;
create policy "admins manage whatsapp" on public.whatsapp_config for all to authenticated
  using (public.has_role(auth.uid(), 'admin')) with check (public.has_role(auth.uid(), 'admin'));