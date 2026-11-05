-- Coloane folosite la crearea temelor. Lipsa lor produce PGRST204 la insert.
alter table if exists public.assignments
  add column if not exists status text not null default 'published',
  add column if not exists kind text not null default 'homework',
  add column if not exists late_policy text not null default 'accept',
  add column if not exists window_start timestamptz,
  add column if not exists window_end timestamptz,
  add column if not exists time_limit_minutes integer,
  add column if not exists shuffle_options boolean not null default false,
  add column if not exists allow_catalog_sync boolean not null default true,
  add column if not exists source_assignment_id uuid;
