
create table public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null,
  kind text not null,
  title text not null,
  body text not null default '',
  link text,
  read_at timestamptz,
  created_at timestamptz not null default now()
);
grant select, update on public.notifications to authenticated;
grant all on public.notifications to service_role;
alter table public.notifications enable row level security;
create policy "own notifications read" on public.notifications for select to authenticated using (user_id = auth.uid());
create policy "own notifications mark read" on public.notifications for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create index notifications_user_idx on public.notifications(user_id, created_at desc);
alter publication supabase_realtime add table public.notifications;

create table public.app_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid,
  session_id text not null,
  kind text not null,
  path text not null default '',
  created_at timestamptz not null default now()
);
grant insert on public.app_events to anon, authenticated;
grant select on public.app_events to authenticated;
grant all on public.app_events to service_role;
alter table public.app_events enable row level security;
create policy "anyone logs own events" on public.app_events for insert to anon, authenticated
  with check ((user_id is null or user_id = auth.uid()) and kind in ('open','view','close') and length(path) < 200 and length(session_id) < 80);
create policy "admins read events" on public.app_events for select to authenticated using (public.has_role(auth.uid(), 'admin'));
create index app_events_time_idx on public.app_events(created_at desc);

create or replace function public.notify(_uid uuid, _kind text, _title text, _body text, _link text)
returns void language sql security definer set search_path = public as $$
  insert into public.notifications(user_id, kind, title, body, link) select _uid, _kind, _title, coalesce(_body,''), _link where _uid is not null;
$$;
revoke execute on function public.notify(uuid,text,text,text,text) from public, anon, authenticated;

create or replace function public.notify_admins(_kind text, _title text, _body text, _link text)
returns void language sql security definer set search_path = public as $$
  insert into public.notifications(user_id, kind, title, body, link)
  select distinct user_id, _kind, _title, coalesce(_body,''), _link from public.user_roles where role in ('admin','super_admin');
$$;
revoke execute on function public.notify_admins(text,text,text,text) from public, anon, authenticated;

create or replace function public.trg_offer_notify() returns trigger language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  select client_id into cid from market_requests where id = new.request_id;
  if tg_op = 'INSERT' then
    perform notify(cid, 'offer', 'عرض جديد على طلبك ' || new.request_id, 'وصلك عرض من مكتب عقاري', '/offers/' || new.id);
  elsif new.status is distinct from old.status then
    if auth.uid() = new.office_id then
      perform notify(cid, 'offer_status', 'تحديث على عرض لطلبك ' || new.request_id, 'حالة العرض: ' || new.status, '/offers/' || new.id);
    else
      perform notify(new.office_id, 'offer_status', 'العميل حدّث حالة عرضك', 'الطلب ' || new.request_id || ' • ' || new.status, '/office/offers');
    end if;
  end if;
  return new;
end $$;
create trigger offer_notify after insert or update on public.market_offers for each row execute function public.trg_offer_notify();

create or replace function public.trg_message_notify() returns trigger language plpgsql security definer set search_path = public as $$
declare cid uuid;
begin
  select client_id into cid from market_requests where id = new.request_id;
  if new.sender_id = new.office_id then
    perform notify(cid, 'message', 'رسالة جديدة من مكتب', left(new.body, 80), '/messages');
  else
    perform notify(new.office_id, 'message', 'رسالة جديدة من عميل', left(new.body, 80), '/messages');
  end if;
  return new;
end $$;
create trigger message_notify after insert on public.market_messages for each row execute function public.trg_message_notify();

create or replace function public.trg_office_notify() returns trigger language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'INSERT' then
    perform notify_admins('office_pending', 'مكتب جديد ينتظر الاعتماد', new.name, '/admin/office-accounts');
  elsif new.status is distinct from old.status then
    perform notify(new.user_id, 'office_status', 'تحديث حالة مكتبك', 'الحالة الآن: ' || new.status, '/office/verification');
    if new.status = 'pending' then perform notify_admins('office_pending', 'مكتب ينتظر الاعتماد', new.name, '/admin/office-accounts'); end if;
  end if;
  return new;
end $$;
create trigger office_notify after insert or update on public.office_profiles for each row execute function public.trg_office_notify();

create or replace function public.trg_contract_notify() returns trigger language plpgsql security definer set search_path = public as $$
begin perform notify_admins('contract', 'طلب تعاقد جديد', new.company || ' • ' || new.city, '/admin/contracts'); return new; end $$;
create trigger contract_notify after insert on public.contract_requests for each row execute function public.trg_contract_notify();

create or replace function public.trg_request_notify() returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into notifications(user_id, kind, title, body, link)
  select p.user_id, 'request', 'طلب جديد في نطاقك', new.city || ' • ' || new.type, '/office/requests'
  from office_profiles p where p.user_id <> new.client_id and office_can_receive(p.user_id, new.id);
  return new;
end $$;
create trigger request_notify after insert on public.market_requests for each row execute function public.trg_request_notify();

create or replace function public.admin_metrics()
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare r jsonb;
begin
  if not has_role(auth.uid(), 'admin') then raise exception 'forbidden'; end if;
  select jsonb_build_object(
    'users_total', (select count(*) from auth.users),
    'users_today', (select count(*) from auth.users where created_at > now() - interval '1 day'),
    'users_yesterday', (select count(*) from auth.users where created_at between now() - interval '2 day' and now() - interval '1 day'),
    'requests_today', (select count(*) from market_requests where created_at > now() - interval '1 day'),
    'requests_yesterday', (select count(*) from market_requests where created_at between now() - interval '2 day' and now() - interval '1 day'),
    'requests_week', (select count(*) from market_requests where created_at > now() - interval '7 day'),
    'offers_today', (select count(*) from market_offers where created_at > now() - interval '1 day'),
    'offers_week', (select count(*) from market_offers where created_at > now() - interval '7 day'),
    'requests_with_offer_pct', (select coalesce(round(100.0 * count(*) filter (where exists (select 1 from market_offers f where f.request_id = q.id)) / nullif(count(*),0)), 0) from market_requests q),
    'requests_no_offer_24h', (select count(*) from market_requests q where status='active' and created_at < now() - interval '1 day' and not exists (select 1 from market_offers f where f.request_id = q.id)),
    'offices_pending', (select count(*) from office_profiles where status = 'pending'),
    'offices_approved', (select count(*) from office_profiles where status = 'approved'),
    'subs_ending_7d', (select count(*) from subscriptions where ends_at between now() and now() + interval '7 day'),
    'subs_expired', (select count(*) from subscriptions where ends_at < now()),
    'contracts_new', (select count(*) from contract_requests where status = 'new'),
    'opens_today', (select count(distinct session_id) from app_events where kind='open' and created_at > now() - interval '1 day'),
    'active_15m', (select count(distinct session_id) from app_events where created_at > now() - interval '15 minutes'),
    'top_cities', (select coalesce(jsonb_agg(x), '[]') from (select city, count(*) n from market_requests group by city order by n desc limit 5) x),
    'top_exit_pages', (select coalesce(jsonb_agg(x), '[]') from (select path, count(*) n from (select distinct on (session_id) session_id, path from app_events where created_at > now() - interval '7 day' order by session_id, created_at desc) l group by path order by n desc limit 6) x),
    'top_pages', (select coalesce(jsonb_agg(x), '[]') from (select path, count(*) n from app_events where kind='view' and created_at > now() - interval '7 day' group by path order by n desc limit 6) x),
    'daily', (select coalesce(jsonb_agg(x order by d), '[]') from (select d::date d,
        (select count(*) from market_requests where created_at::date = d::date) requests,
        (select count(*) from market_offers where created_at::date = d::date) offers,
        (select count(distinct session_id) from app_events where kind='open' and created_at::date = d::date) opens
      from generate_series(now() - interval '13 day', now(), interval '1 day') d) x)
  ) into r;
  return r;
end $$;
revoke execute on function public.admin_metrics() from public, anon;
grant execute on function public.admin_metrics() to authenticated;
