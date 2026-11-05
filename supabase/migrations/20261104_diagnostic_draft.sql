-- Draft pentru testul inițial: același rând, fără submitted_at, până la trimitere.

alter table if exists public.diagnostic_attempts
  add column if not exists resume_index integer not null default 0;

alter table if exists public.diagnostic_attempts
  add column if not exists item_count integer;

alter table if exists public.diagnostic_attempts
  drop constraint if exists diagnostic_attempts_resume_index_check;

alter table if exists public.diagnostic_attempts
  add constraint diagnostic_attempts_resume_index_check
  check (resume_index >= 0);

alter table if exists public.diagnostic_attempts
  drop constraint if exists diagnostic_attempts_item_count_check;

alter table if exists public.diagnostic_attempts
  add constraint diagnostic_attempts_item_count_check
  check (item_count is null or item_count > 0);

create unique index if not exists diagnostic_attempts_one_draft_per_user
  on public.diagnostic_attempts (user_id)
  where submitted_at is null;
