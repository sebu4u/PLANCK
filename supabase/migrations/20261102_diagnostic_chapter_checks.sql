-- Testele de capitol generate după planul diagnosticului.
-- Răspunsurile corecte stau în items. Elevul le poate citi doar după ce a promovat.

create table if not exists public.diagnostic_chapter_checks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  attempt_id uuid not null references public.diagnostic_attempts(id) on delete cascade,
  step_id text not null,
  items jsonb not null,
  score_correct integer,
  score_total integer,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  constraint diagnostic_chapter_checks_step_id_check
    check (char_length(step_id) between 1 and 300),
  constraint diagnostic_chapter_checks_scores_check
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

create unique index if not exists diagnostic_chapter_checks_one_per_step
  on public.diagnostic_chapter_checks (attempt_id, step_id);

create index if not exists idx_diagnostic_chapter_checks_user
  on public.diagnostic_chapter_checks (user_id, submitted_at desc);

alter table if exists public.diagnostic_chapter_checks enable row level security;

drop policy if exists "diagnostic_chapter_checks_select_passed" on public.diagnostic_chapter_checks;
create policy "diagnostic_chapter_checks_select_passed"
  on public.diagnostic_chapter_checks
  for select
  to authenticated
  using ((select auth.uid()) = user_id and submitted_at is not null);

grant select on public.diagnostic_chapter_checks to authenticated;
