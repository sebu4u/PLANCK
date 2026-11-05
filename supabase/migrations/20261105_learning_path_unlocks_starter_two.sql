-- Cont nou: două chei de start (una pentru primul traseu, una liberă).
-- Rulează în SQL editor dacă 20261105_learning_path_unlocks.sql a fost aplicat deja cu formula de 1 cheie.
-- Adding this file does not apply it to the live project.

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
