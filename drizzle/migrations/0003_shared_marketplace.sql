create or replace function public.is_staff(_uid uuid) returns boolean language sql stable security definer set search_path = public as $$
  select public.has_role(_uid, 'admin') or public.has_role(_uid, 'super_admin')
$$;

-- Offices
create table public.office_profiles (
  user_id uuid primary key,
  name text not null default '',
  city text not null default '',
  cr text not null default '',
  fal text not null default '',
  phone text not null default '',
  coverage jsonb not null default '[]'::jsonb,
  types text[] not null default '{}',
  purposes text[] not null default '{}',
  docs jsonb not null default '{}'::jsonb,
  status text not null default 'pending',
  approved_at timestamptz,
  admin_note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.office_profiles to authenticated;
grant all on public.office_profiles to service_role;
alter table public.office_profiles enable row level security;
create policy "office reads own" on public.office_profiles for select to authenticated using (user_id = auth.uid() or public.is_staff(auth.uid()));
create policy "office inserts own" on public.office_profiles for insert to authenticated with check (user_id = auth.uid());
create policy "office or staff updates" on public.office_profiles for update to authenticated using (user_id = auth.uid() or public.is_staff(auth.uid())) with check (user_id = auth.uid() or public.is_staff(auth.uid()));

create or replace function public.office_profiles_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if public.is_staff(auth.uid()) then
    if new.status = 'approved' and new.approved_at is null then new.approved_at := now(); end if;
    return new;
  end if;
  if tg_op = 'INSERT' then
    new.status := 'pending'; new.approved_at := null; new.admin_note := null;
  else
    new.approved_at := old.approved_at; new.admin_note := old.admin_note;
    if not (old.status = 'needs_info' and new.status = 'pending') then new.status := old.status; end if;
  end if;
  return new;
end $$;
create trigger office_profiles_guard before insert or update on public.office_profiles for each row execute function public.office_profiles_guard();

create or replace function public.office_entitlement(_uid uuid) returns text language sql stable security definer set search_path = public as $$
  select case
    when exists (select 1 from public.subscriptions s where s.office_user_id = _uid and s.starts_at <= now() and s.ends_at > now()) then 'active'
    when exists (select 1 from public.office_profiles o where o.user_id = _uid and o.approved_at is not null and o.approved_at + interval '14 days' > now()) then 'trial_active'
    else 'expired' end
$$;

create or replace function public.office_names(_ids uuid[]) returns table(user_id uuid, name text, city text, approved boolean) language sql stable security definer set search_path = public as $$
  select o.user_id, o.name, o.city, o.status = 'approved' from public.office_profiles o where o.user_id = any(_ids)
$$;

-- Requests
create table public.market_requests (
  id text primary key,
  client_id uuid not null default auth.uid(),
  data jsonb not null,
  city text not null,
  type text not null,
  purpose text not null,
  districts text[] not null default '{}',
  status text not null default 'active',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update, delete on public.market_requests to authenticated;
grant all on public.market_requests to service_role;
alter table public.market_requests enable row level security;

create or replace function public.office_can_receive(_office uuid, _req text) returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.office_profiles o join public.market_requests r on r.id = _req
    where o.user_id = _office and r.status = 'active' and o.status = 'approved'
      and public.office_entitlement(o.user_id) <> 'expired'
      and r.type = any(o.types) and r.purpose = any(o.purposes)
      and exists (
        select 1 from jsonb_array_elements(o.coverage) c
        where c->>'city' = r.city and (
          c->'districts' = '"all"'::jsonb or 'كل الأحياء' = any(r.districts)
          or exists (select 1 from jsonb_array_elements_text(case when jsonb_typeof(c->'districts') = 'array' then c->'districts' else '[]'::jsonb end) d where d = any(r.districts))
        )
      )
  )
$$;

-- Offers
create table public.market_offers (
  id text primary key,
  request_id text not null references public.market_requests(id) on delete cascade,
  office_id uuid not null default auth.uid(),
  client_id uuid,
  data jsonb not null,
  status text not null default 'sent',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
grant select, insert, update on public.market_offers to authenticated;
grant all on public.market_offers to service_role;
alter table public.market_offers enable row level security;

create policy "requests visible to owner, matching offices, offering offices, staff" on public.market_requests for select to authenticated using (
  client_id = auth.uid() or public.is_staff(auth.uid()) or public.office_can_receive(auth.uid(), id)
  or exists (select 1 from public.market_offers f where f.request_id = id and f.office_id = auth.uid())
);
create policy "client inserts own request" on public.market_requests for insert to authenticated with check (client_id = auth.uid());
create policy "client updates own request" on public.market_requests for update to authenticated using (client_id = auth.uid()) with check (client_id = auth.uid());
create policy "client deletes own request" on public.market_requests for delete to authenticated using (client_id = auth.uid());

create policy "offers visible to both sides and staff" on public.market_offers for select to authenticated using (office_id = auth.uid() or client_id = auth.uid() or public.is_staff(auth.uid()));
create policy "matching office sends offer" on public.market_offers for insert to authenticated with check (office_id = auth.uid() and public.office_can_receive(auth.uid(), request_id));
create policy "both sides update offer" on public.market_offers for update to authenticated using (office_id = auth.uid() or client_id = auth.uid()) with check (office_id = auth.uid() or client_id = auth.uid());

create or replace function public.market_offers_guard() returns trigger language plpgsql security definer set search_path = public as $$
begin
  new.updated_at := now();
  if tg_op = 'INSERT' then
    select client_id into new.client_id from public.market_requests where id = new.request_id;
    return new;
  end if;
  new.request_id := old.request_id; new.office_id := old.office_id; new.client_id := old.client_id;
  if auth.uid() is distinct from old.office_id then
    new.data := old.data;
    if new.status not in ('viewed', 'chosen', 'sent') then new.status := old.status; end if;
  end if;
  return new;
end $$;
create trigger market_offers_guard before insert or update on public.market_offers for each row execute function public.market_offers_guard();

-- Messages
create table public.market_messages (
  id uuid primary key default gen_random_uuid(),
  request_id text not null references public.market_requests(id) on delete cascade,
  office_id uuid not null,
  client_id uuid,
  sender_id uuid not null default auth.uid(),
  body text not null default '',
  offer_id text,
  created_at timestamptz not null default now()
);
grant select, insert on public.market_messages to authenticated;
grant all on public.market_messages to service_role;
alter table public.market_messages enable row level security;
create policy "chat participants read" on public.market_messages for select to authenticated using (office_id = auth.uid() or client_id = auth.uid() or public.is_staff(auth.uid()));
create policy "chat participants write" on public.market_messages for insert to authenticated with check (
  sender_id = auth.uid() and (
    (auth.uid() = office_id and (public.office_can_receive(auth.uid(), request_id) or exists (select 1 from public.market_offers f where f.request_id = market_messages.request_id and f.office_id = auth.uid())))
    or (exists (select 1 from public.market_requests r where r.id = market_messages.request_id and r.client_id = auth.uid())
        and exists (select 1 from public.market_offers f where f.request_id = market_messages.request_id and f.office_id = market_messages.office_id))
  )
);
create or replace function public.market_messages_fill() returns trigger language plpgsql security definer set search_path = public as $$
begin
  select client_id into new.client_id from public.market_requests where id = new.request_id;
  new.created_at := now();
  return new;
end $$;
create trigger market_messages_fill before insert on public.market_messages for each row execute function public.market_messages_fill();

create index on public.market_requests (city, status);
create index on public.market_offers (request_id);
create index on public.market_messages (request_id, office_id, created_at);

alter publication supabase_realtime add table public.market_requests;
alter publication supabase_realtime add table public.market_offers;
alter publication supabase_realtime add table public.market_messages;