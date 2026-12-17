begin;
alter table public.tutor_students
  add column if not exists meet_url text,
  add column if not exists study_plan jsonb not null default '{}'::jsonb;
alter table public.tutor_entries
  add column if not exists session_id uuid references public.tutor_entries(id) on delete set null,
  add column if not exists chapter text,
  add column if not exists material_type text;
create table if not exists public.tutor_mistakes (
  id uuid primary key default gen_random_uuid(),
  account_id uuid not null references auth.users on delete cascade,
  problem text not null,
  notes text not null,
  resolved boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists tutor_mistakes_account on public.tutor_mistakes(account_id,created_at desc);
alter table public.tutor_mistakes enable row level security;
revoke all on public.tutor_mistakes from public, anon, authenticated;
grant all on public.tutor_mistakes to service_role;
commit;
