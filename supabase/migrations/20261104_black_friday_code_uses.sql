-- Folosiri ale codului ERIK15 la checkout, legate de oferta Black Friday.

create table if not exists public.black_friday_code_uses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  code text not null,
  stripe_checkout_session_id text,
  created_at timestamptz not null default now()
);

create unique index if not exists black_friday_code_uses_user_code
  on public.black_friday_code_uses (user_id, code);

alter table if exists public.black_friday_code_uses enable row level security;

drop policy if exists "black_friday_code_uses_select_own" on public.black_friday_code_uses;
create policy "black_friday_code_uses_select_own"
  on public.black_friday_code_uses for select
  to authenticated
  using ((select auth.uid()) = user_id);
