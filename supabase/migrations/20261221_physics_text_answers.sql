-- One current answer per question. Independent of learning paths and their limits.
create table if not exists public.physics_text_answers (
  user_id uuid not null references auth.users(id) on delete cascade,
  lesson_slug text not null check (length(lesson_slug) between 1 and 120),
  question smallint not null check (question between 0 and 2),
  choice smallint not null check (choice between 0 and 3),
  correct boolean not null,
  answered_at timestamptz not null default now(),
  primary key(user_id, lesson_slug, question)
);

alter table public.physics_text_answers enable row level security;
revoke all on public.physics_text_answers from anon, authenticated;
grant select,insert,update on public.physics_text_answers to authenticated;

drop policy if exists "text_read" on public.physics_text_answers;
create policy "text_read" on public.physics_text_answers for select to authenticated
  using ((select auth.uid()) = user_id);
drop policy if exists "text_insert" on public.physics_text_answers;
create policy "text_insert" on public.physics_text_answers for insert to authenticated
  with check ((select auth.uid()) = user_id);
drop policy if exists "text_update" on public.physics_text_answers;
create policy "text_update" on public.physics_text_answers for update to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
