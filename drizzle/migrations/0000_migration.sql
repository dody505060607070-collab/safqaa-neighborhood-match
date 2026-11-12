create type public.app_role as enum ('admin','office','client');
create table public.user_roles (id uuid primary key default gen_random_uuid(), user_id uuid not null references auth.users(id) on delete cascade, role public.app_role not null, unique(user_id, role));
grant select on public.user_roles to authenticated; grant all on public.user_roles to service_role;
alter table public.user_roles enable row level security;
create policy "own roles readable" on public.user_roles for select to authenticated using (user_id = auth.uid());
create or replace function public.has_role(_user_id uuid, _role public.app_role) returns boolean language sql stable security definer set search_path = public as $$ select exists (select 1 from public.user_roles where user_id = _user_id and role = _role) $$;

create table public.user_state (user_id uuid primary key, data jsonb not null default '{}'::jsonb, updated_at timestamptz not null default now());
grant select, insert, update, delete on public.user_state to authenticated; grant all on public.user_state to service_role;
alter table public.user_state enable row level security;
create policy "own state select" on public.user_state for select to authenticated using (user_id = auth.uid());
create policy "own state insert" on public.user_state for insert to authenticated with check (user_id = auth.uid());
create policy "own state update" on public.user_state for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own state delete" on public.user_state for delete to authenticated using (user_id = auth.uid());

create policy "own files read" on storage.objects for select to authenticated using (bucket_id = 'attachments' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own files write" on storage.objects for insert to authenticated with check (bucket_id = 'attachments' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "own files delete" on storage.objects for delete to authenticated using (bucket_id = 'attachments' and (storage.foldername(name))[1] = auth.uid()::text);