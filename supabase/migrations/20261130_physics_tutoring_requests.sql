create table if not exists public.physics_tutoring_requests (
  user_id uuid default auth.uid() primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) between 2 and 100),
  grade text not null check (grade in ('IX', 'X', 'XI', 'XII')),
  phone text not null check (phone ~ '^[+]?[0-9]{9,15}$'),
  created_at timestamptz not null default now()
);

alter table public.physics_tutoring_requests enable row level security;
revoke all on table public.physics_tutoring_requests from public, anon, authenticated;
grant insert (full_name, grade, phone) on table public.physics_tutoring_requests to authenticated;
grant all on table public.physics_tutoring_requests to service_role;

drop policy if exists "physics_tutoring_requests_insert_own" on public.physics_tutoring_requests;
create policy "physics_tutoring_requests_insert_own"
  on public.physics_tutoring_requests for insert
  to authenticated
  with check ((select auth.uid()) = user_id);
