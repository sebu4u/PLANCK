-- Serialize simultaneous finishes from multiple tabs, including the ELO RPC.
create or replace function public.enforce_daily_path_lesson()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  day_ro date := (now() at time zone 'Europe/Bucharest')::date;
begin
  if auth.uid() is null then return new; end if;
  if tg_op = 'UPDATE' then
    if old.lesson_id <> new.lesson_id or old.user_id <> new.user_id then
      raise exception 'Lesson progress identity cannot change';
    end if;
  end if;
  new.completed_at := now();

  if exists (
    select 1 from public.learning_path_lessons l
    join public.learning_path_chapters c on c.id = l.chapter_id
    where l.id = new.lesson_id and c.slug = 'onboarding-personalizat'
  ) or exists (
    select 1 from auth.users u left join public.profiles p on p.user_id = u.id
    where u.id = new.user_id and (
      p.is_admin or p.is_dev or p.plus_months_remaining > 0
      or u.raw_app_meta_data->>'role' = 'admin'
      or lower(coalesce(nullif(trim(p.plan::text), ''), u.raw_app_meta_data->>'plan',
        u.raw_app_meta_data->>'plan_tier', u.raw_app_meta_data->>'planTier',
        u.raw_app_meta_data->>'subscription_plan', 'free')) in ('plus','plus+','plus_plus','premium','pro')
    )
  ) then return new; end if;

  perform pg_advisory_xact_lock(hashtextextended(new.user_id::text, 12019));
  if exists (
    select 1 from public.user_learning_path_lesson_progress lp
    join public.learning_path_lessons l on l.id = lp.lesson_id
    join public.learning_path_chapters c on c.id = l.chapter_id
    where lp.user_id = new.user_id and lp.lesson_id <> new.lesson_id
      and c.slug is distinct from 'onboarding-personalizat'
      and lp.completed_at >= (day_ro::timestamp at time zone 'Europe/Bucharest')
      and lp.completed_at < ((day_ro + 1)::timestamp at time zone 'Europe/Bucharest')
  ) then
    raise exception 'daily_lesson_limit' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

revoke all on function public.enforce_daily_path_lesson() from public;
drop trigger if exists enforce_daily_path_lesson on public.user_learning_path_lesson_progress;
create trigger enforce_daily_path_lesson before insert or update
on public.user_learning_path_lesson_progress for each row
execute function public.enforce_daily_path_lesson();
