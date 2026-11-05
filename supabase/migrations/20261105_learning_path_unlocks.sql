-- Chei pentru trasee: un rând deblochează un traseu oficial, un grant apare o singură dată la 100%.
-- Apply this file in the Supabase SQL editor. Adding it to the repo does not apply it to the live project.

create table if not exists public.user_learning_path_unlocks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  chapter_id uuid not null references public.learning_path_chapters(id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  unique (user_id, chapter_id)
);

create index if not exists user_learning_path_unlocks_user_id_idx
  on public.user_learning_path_unlocks (user_id);

create table if not exists public.user_learning_path_key_grants (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  chapter_id uuid not null references public.learning_path_chapters(id) on delete cascade,
  granted_at timestamptz not null default now(),
  unique (user_id, chapter_id)
);

create index if not exists user_learning_path_key_grants_user_id_idx
  on public.user_learning_path_key_grants (user_id);

alter table if exists public.user_learning_path_unlocks enable row level security;
alter table if exists public.user_learning_path_key_grants enable row level security;

drop policy if exists "user_learning_path_unlocks_select_own" on public.user_learning_path_unlocks;
create policy "user_learning_path_unlocks_select_own"
  on public.user_learning_path_unlocks
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "user_learning_path_key_grants_select_own" on public.user_learning_path_key_grants;
create policy "user_learning_path_key_grants_select_own"
  on public.user_learning_path_key_grants
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

revoke insert, update, delete on public.user_learning_path_unlocks from anon, authenticated;
revoke insert, update, delete on public.user_learning_path_key_grants from anon, authenticated;
grant select on public.user_learning_path_unlocks to authenticated;
grant select on public.user_learning_path_key_grants to authenticated;

create or replace function public.grant_learning_path_key_on_completion()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_chapter_id uuid;
  v_official boolean;
  v_total int;
  v_done int;
begin
  select l.chapter_id
    into v_chapter_id
  from public.learning_path_lesson_items i
  join public.learning_path_lessons l on l.id = i.lesson_id
  where i.id = new.item_id;

  if v_chapter_id is null then
    return new;
  end if;

  select coalesce(c.is_personalized, false) = false
     and lower(coalesce(c.slug, '')) <> 'onboarding-personalizat'
    into v_official
  from public.learning_path_chapters c
  where c.id = v_chapter_id;

  if not coalesce(v_official, false) then
    return new;
  end if;

  select count(*)::int
    into v_total
  from public.learning_path_lesson_items i
  join public.learning_path_lessons l on l.id = i.lesson_id
  where l.chapter_id = v_chapter_id
    and i.is_active = true
    and l.is_active = true;

  if coalesce(v_total, 0) = 0 then
    return new;
  end if;

  select count(*)::int
    into v_done
  from public.learning_path_lesson_items i
  join public.learning_path_lessons l on l.id = i.lesson_id
  join public.user_learning_path_item_progress p
    on p.item_id = i.id
   and p.user_id = new.user_id
  where l.chapter_id = v_chapter_id
    and i.is_active = true
    and l.is_active = true;

  if v_done >= v_total then
    insert into public.user_learning_path_key_grants (user_id, chapter_id)
    values (new.user_id, v_chapter_id)
    on conflict (user_id, chapter_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists user_lp_item_progress_grant_key on public.user_learning_path_item_progress;
create trigger user_lp_item_progress_grant_key
  after insert or update on public.user_learning_path_item_progress
  for each row
  execute function public.grant_learning_path_key_on_completion();

revoke all on function public.grant_learning_path_key_on_completion() from public, anon, authenticated;

create or replace function public.unlock_learning_path_chapter(
  p_user_id uuid,
  p_chapter_id uuid,
  p_unlimited boolean
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_official boolean;
  v_grants int;
  v_unlocks int;
  v_spare int;
begin
  select coalesce(c.is_personalized, false) = false
     and lower(coalesce(c.slug, '')) <> 'onboarding-personalizat'
     and c.is_active = true
    into v_official
  from public.learning_path_chapters c
  where c.id = p_chapter_id;

  if not coalesce(v_official, false) then
    return jsonb_build_object('ok', false, 'error', 'not_unlockable');
  end if;

  if exists (
    select 1
    from public.user_learning_path_unlocks
    where user_id = p_user_id
      and chapter_id = p_chapter_id
  ) then
    select count(*)::int into v_grants
    from public.user_learning_path_key_grants
    where user_id = p_user_id;
    select count(*)::int into v_unlocks
    from public.user_learning_path_unlocks
    where user_id = p_user_id;
    v_spare := greatest(0, 2 + coalesce(v_grants, 0) - coalesce(v_unlocks, 0));
    return jsonb_build_object('ok', true, 'already', true, 'spare_keys', v_spare);
  end if;

  if not coalesce(p_unlimited, false) then
    select count(*)::int into v_grants
    from public.user_learning_path_key_grants
    where user_id = p_user_id;
    select count(*)::int into v_unlocks
    from public.user_learning_path_unlocks
    where user_id = p_user_id;
    v_spare := greatest(0, 2 + coalesce(v_grants, 0) - coalesce(v_unlocks, 0));
    if v_spare <= 0 then
      return jsonb_build_object('ok', false, 'error', 'no_keys', 'spare_keys', 0);
    end if;
  end if;

  insert into public.user_learning_path_unlocks (user_id, chapter_id)
  values (p_user_id, p_chapter_id);

  select count(*)::int into v_grants
  from public.user_learning_path_key_grants
  where user_id = p_user_id;
  select count(*)::int into v_unlocks
  from public.user_learning_path_unlocks
  where user_id = p_user_id;
  v_spare := greatest(0, 2 + coalesce(v_grants, 0) - coalesce(v_unlocks, 0));

  return jsonb_build_object('ok', true, 'already', false, 'spare_keys', v_spare);
end;
$$;

revoke all on function public.unlock_learning_path_chapter(uuid, uuid, boolean) from public, anon, authenticated;
grant execute on function public.unlock_learning_path_chapter(uuid, uuid, boolean) to service_role;

-- Existing progress: a started official path stays unlocked. A path already at 100% also grants its key.
insert into public.user_learning_path_unlocks (user_id, chapter_id)
select distinct p.user_id, l.chapter_id
from public.user_learning_path_item_progress p
join public.learning_path_lesson_items i on i.id = p.item_id
join public.learning_path_lessons l on l.id = i.lesson_id
join public.learning_path_chapters c on c.id = l.chapter_id
where coalesce(c.is_personalized, false) = false
  and lower(coalesce(c.slug, '')) <> 'onboarding-personalizat'
on conflict (user_id, chapter_id) do nothing;

with chapter_totals as (
  select l.chapter_id, count(*)::int as total
  from public.learning_path_lesson_items i
  join public.learning_path_lessons l on l.id = i.lesson_id
  join public.learning_path_chapters c on c.id = l.chapter_id
  where i.is_active = true
    and l.is_active = true
    and coalesce(c.is_personalized, false) = false
    and lower(coalesce(c.slug, '')) <> 'onboarding-personalizat'
  group by l.chapter_id
),
user_done as (
  select p.user_id, l.chapter_id, count(distinct p.item_id)::int as done
  from public.user_learning_path_item_progress p
  join public.learning_path_lesson_items i on i.id = p.item_id and i.is_active = true
  join public.learning_path_lessons l on l.id = i.lesson_id and l.is_active = true
  group by p.user_id, l.chapter_id
)
insert into public.user_learning_path_key_grants (user_id, chapter_id)
select d.user_id, d.chapter_id
from user_done d
join chapter_totals t on t.chapter_id = d.chapter_id
where t.total > 0
  and d.done >= t.total
on conflict (user_id, chapter_id) do nothing;
