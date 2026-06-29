-- Forge — initial schema (docs/spec.md §6)
-- Tables: profiles, projects, runs, run_events, assets.
-- uuid PKs via gen_random_uuid(); RLS owner-only (owner = auth.uid())
-- plus a public SELECT on published projects for the live /s/[id] route.

-- gen_random_uuid() lives in pgcrypto (available by default on Supabase).
create extension if not exists pgcrypto;

-- ---------------------------------------------------------------------------
-- profiles (1:1 with auth.users)
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text,
  created_at  timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- projects
-- ---------------------------------------------------------------------------
create table if not exists public.projects (
  id          uuid primary key default gen_random_uuid(),
  owner       uuid not null references auth.users (id) on delete cascade,
  brief       text not null,
  name        text,
  status      text not null default 'draft',
  site_doc    jsonb,
  published   boolean not null default false,
  created_at  timestamptz not null default now()
);
create index if not exists projects_owner_idx on public.projects (owner);

-- ---------------------------------------------------------------------------
-- runs
-- ---------------------------------------------------------------------------
create table if not exists public.runs (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid not null references public.projects (id) on delete cascade,
  status        text not null default 'running',
  total_calls   integer not null default 0,
  total_tokens  integer not null default 0,
  started_at    timestamptz not null default now(),
  ended_at      timestamptz
);
create index if not exists runs_project_id_idx on public.runs (project_id);

-- ---------------------------------------------------------------------------
-- run_events (drives the live feed + replay)
-- ---------------------------------------------------------------------------
create table if not exists public.run_events (
  id        uuid primary key default gen_random_uuid(),
  run_id    uuid not null references public.runs (id) on delete cascade,
  agent     text,
  phase     text,
  status    text,
  tokens    integer,
  ms        integer,
  ts        timestamptz not null default now()
);
create index if not exists run_events_run_id_idx on public.run_events (run_id);

-- ---------------------------------------------------------------------------
-- assets (logo / brand / social)
-- ---------------------------------------------------------------------------
create table if not exists public.assets (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid not null references public.projects (id) on delete cascade,
  kind        text not null,
  data        jsonb,
  created_at  timestamptz not null default now()
);
create index if not exists assets_project_id_idx on public.assets (project_id);

-- ---------------------------------------------------------------------------
-- profiles row auto-created on auth.users insert
-- ---------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table public.profiles   enable row level security;
alter table public.projects   enable row level security;
alter table public.runs       enable row level security;
alter table public.run_events enable row level security;
alter table public.assets     enable row level security;

-- profiles: owner-only (id = auth.uid())
create policy "profiles_select_own" on public.profiles
  for select using (id = auth.uid());
create policy "profiles_insert_own" on public.profiles
  for insert with check (id = auth.uid());
create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());
create policy "profiles_delete_own" on public.profiles
  for delete using (id = auth.uid());

-- projects: owner-only CRUD ...
create policy "projects_select_own" on public.projects
  for select using (owner = auth.uid());
create policy "projects_insert_own" on public.projects
  for insert with check (owner = auth.uid());
create policy "projects_update_own" on public.projects
  for update using (owner = auth.uid()) with check (owner = auth.uid());
create policy "projects_delete_own" on public.projects
  for delete using (owner = auth.uid());
-- ... plus public read of published projects (drives /s/[id])
create policy "projects_select_published" on public.projects
  for select using (published = true);

-- runs: owner-only, ownership resolved through the parent project
create policy "runs_select_own" on public.runs
  for select using (exists (
    select 1 from public.projects p
    where p.id = runs.project_id and p.owner = auth.uid()
  ));
create policy "runs_insert_own" on public.runs
  for insert with check (exists (
    select 1 from public.projects p
    where p.id = runs.project_id and p.owner = auth.uid()
  ));
create policy "runs_update_own" on public.runs
  for update using (exists (
    select 1 from public.projects p
    where p.id = runs.project_id and p.owner = auth.uid()
  ));
create policy "runs_delete_own" on public.runs
  for delete using (exists (
    select 1 from public.projects p
    where p.id = runs.project_id and p.owner = auth.uid()
  ));

-- run_events: owner-only, ownership resolved through run -> project
create policy "run_events_select_own" on public.run_events
  for select using (exists (
    select 1 from public.runs r
    join public.projects p on p.id = r.project_id
    where r.id = run_events.run_id and p.owner = auth.uid()
  ));
create policy "run_events_insert_own" on public.run_events
  for insert with check (exists (
    select 1 from public.runs r
    join public.projects p on p.id = r.project_id
    where r.id = run_events.run_id and p.owner = auth.uid()
  ));
create policy "run_events_update_own" on public.run_events
  for update using (exists (
    select 1 from public.runs r
    join public.projects p on p.id = r.project_id
    where r.id = run_events.run_id and p.owner = auth.uid()
  ));
create policy "run_events_delete_own" on public.run_events
  for delete using (exists (
    select 1 from public.runs r
    join public.projects p on p.id = r.project_id
    where r.id = run_events.run_id and p.owner = auth.uid()
  ));

-- assets: owner-only, ownership resolved through the parent project
create policy "assets_select_own" on public.assets
  for select using (exists (
    select 1 from public.projects p
    where p.id = assets.project_id and p.owner = auth.uid()
  ));
create policy "assets_insert_own" on public.assets
  for insert with check (exists (
    select 1 from public.projects p
    where p.id = assets.project_id and p.owner = auth.uid()
  ));
create policy "assets_update_own" on public.assets
  for update using (exists (
    select 1 from public.projects p
    where p.id = assets.project_id and p.owner = auth.uid()
  ));
create policy "assets_delete_own" on public.assets
  for delete using (exists (
    select 1 from public.projects p
    where p.id = assets.project_id and p.owner = auth.uid()
  ));
-- assets of published projects are publicly readable (brand kit / social on live site)
create policy "assets_select_published" on public.assets
  for select using (exists (
    select 1 from public.projects p
    where p.id = assets.project_id and p.published = true
  ));
