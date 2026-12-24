-- Milestone (Plan for 2027) — Supabase Postgres Schema & Row Level Security
-- Paste & run this once in Supabase Dashboard -> SQL Editor

create table if not exists public.planner_states (
  user_id uuid primary key references auth.users (id) on delete cascade,
  state jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.planner_states enable row level security;

drop policy if exists "Users can read own planner state" on public.planner_states;
create policy "Users can read own planner state"
  on public.planner_states
  for select
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own planner state" on public.planner_states;
create policy "Users can insert own planner state"
  on public.planner_states
  for insert
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own planner state" on public.planner_states;
create policy "Users can update own planner state"
  on public.planner_states
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own planner state" on public.planner_states;
create policy "Users can delete own planner state"
  on public.planner_states
  for delete
  using (auth.uid() = user_id);

-- Mandatory for Google Play: allows an authenticated user to permanently delete
-- both their planner data and their auth account in one atomic call.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = public, auth
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'Not authenticated';
  end if;

  delete from public.planner_states where user_id = uid;
  delete from auth.users where id = uid;
end;
$$;

revoke all on function public.delete_my_account() from public;
grant execute on function public.delete_my_account() to authenticated;
