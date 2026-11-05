-- Coloane folosite la crearea și listarea claselor. Lipsa lor produce PGRST204 la insert.
alter table if exists public.classrooms
  add column if not exists subject text,
  add column if not exists grade_level text,
  add column if not exists section text,
  add column if not exists school_year text,
  add column if not exists archived_at timestamptz,
  add column if not exists join_locked boolean not null default false,
  add column if not exists school_id uuid;
