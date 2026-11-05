-- Test inițial de fizică: ținta de învățare și încercările corectate pe server.

alter table if exists public.profiles
  add column if not exists learning_goal text;

alter table if exists public.profiles
  drop constraint if exists profiles_learning_goal_check;

alter table if exists public.profiles
  add constraint profiles_learning_goal_check
  check (learning_goal is null or learning_goal in ('clasa', 'bac'));

create table if not exists public.diagnostic_attempts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  test_key text not null,
  answers jsonb not null default '{}'::jsonb,
  score_correct integer,
  score_total integer,
  grade numeric(3, 1),
  chapter_results jsonb not null default '[]'::jsonb,
  study_plan jsonb not null default '[]'::jsonb,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint diagnostic_attempts_test_key_check
    check (test_key in (
      'fizica-clasa-9',
      'fizica-clasa-10',
      'fizica-clasa-11',
      'fizica-clasa-12',
      'fizica-bac'
    )),
  constraint diagnostic_attempts_grade_check
    check (grade is null or (grade >= 4 and grade <= 10)),
  constraint diagnostic_attempts_scores_check
    check (
      (score_correct is null and score_total is null)
      or (
        score_correct is not null
        and score_total is not null
        and score_correct >= 0
        and score_total > 0
        and score_correct <= score_total
      )
    )
);

create index if not exists idx_diagnostic_attempts_user_submitted
  on public.diagnostic_attempts (user_id, submitted_at desc nulls last);

create unique index if not exists diagnostic_attempts_one_submitted_per_user
  on public.diagnostic_attempts (user_id)
  where submitted_at is not null;

alter table if exists public.diagnostic_attempts enable row level security;

drop policy if exists "diagnostic_attempts_select_own" on public.diagnostic_attempts;
create policy "diagnostic_attempts_select_own"
  on public.diagnostic_attempts
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

grant select on public.diagnostic_attempts to authenticated;
