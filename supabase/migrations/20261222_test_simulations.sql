-- Publish a session by inserting a title and starts_at (with timezone).
-- Optionally link a published practice test for the start of the session.
create table if not exists public.test_simulations (
  id uuid primary key default gen_random_uuid(),
  title text not null check (length(trim(title)) > 0),
  starts_at timestamptz not null,
  duration_minutes integer not null default 180 check (duration_minutes between 1 and 1440),
  test_id uuid references public.practice_tests(id) on delete set null,
  published boolean not null default true
);
create index if not exists test_simulations_start on public.test_simulations(starts_at);
create table if not exists public.test_simulation_registrations (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  simulation_id uuid not null references public.test_simulations(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(user_id, simulation_id)
);
alter table public.test_simulations enable row level security;
alter table public.test_simulation_registrations enable row level security;
revoke all on public.test_simulations, public.test_simulation_registrations from anon, authenticated;
grant select on public.test_simulations to anon, authenticated;
grant select, insert(simulation_id) on public.test_simulation_registrations to authenticated;

drop policy if exists published_sessions on public.test_simulations;
create policy published_sessions on public.test_simulations for select to anon, authenticated
  using (published);
drop policy if exists own_registrations on public.test_simulation_registrations;
create policy own_registrations on public.test_simulation_registrations for select to authenticated
  using (user_id = (select auth.uid()));
drop policy if exists premium_enrollment on public.test_simulation_registrations;
create policy premium_enrollment on public.test_simulation_registrations for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.profiles p where p.user_id = (select auth.uid())
                and lower(trim(p.plan::text)) in ('premium','pro'))
    and exists (select 1 from public.test_simulations s where s.id = simulation_id
                and s.published and s.starts_at > now())
  );
