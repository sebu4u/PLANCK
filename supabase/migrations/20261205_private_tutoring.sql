begin;
create table public.tutor_students (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users,
 name text not null, email text not null check (email=lower(trim(email))), group_name text,
 account_id uuid references auth.users, unique(owner_id,email)
);
create table public.tutor_entries (
 id uuid primary key default gen_random_uuid(), owner_id uuid not null references auth.users,
 students uuid[] not null check (cardinality(students)>0),
 kind text not null check(kind in ('session','homework','material','exam','estimate')),
 title text not null, details text not null default '', link text, attachment text,
 day date not null, hour time, grade numeric check(grade between 1 and 10),
 created_at timestamptz not null default now()
);
create index tutor_entries_owner_day on public.tutor_entries(owner_id,day);
create index tutor_entries_recipients on public.tutor_entries using gin(students);
create table public.tutor_responses (
 entry_id uuid references public.tutor_entries on delete cascade,
 student_id uuid references public.tutor_students on delete cascade,
 status text not null, message text not null default '', attachment text, feedback text,
 primary key(entry_id,student_id)
);
create function public.tutor_reset_attendance() returns trigger
language plpgsql set search_path = '' as $$
begin
  delete from public.tutor_responses where entry_id = new.id;
  return new;
end;
$$;
create trigger tutor_session_moved after update of day,hour on public.tutor_entries
for each row when (new.kind='session' and (old.day is distinct from new.day or old.hour is distinct from new.hour))
execute function public.tutor_reset_attendance();

alter table public.tutor_students enable row level security;
alter table public.tutor_entries enable row level security;
alter table public.tutor_responses enable row level security;
revoke all on public.tutor_students, public.tutor_entries, public.tutor_responses from public, anon, authenticated;
grant all on public.tutor_students, public.tutor_entries, public.tutor_responses to service_role;
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('private-tutoring','private-tutoring',false,4194304,array['application/pdf','image/jpeg','image/png','image/webp']);
commit;
