-- Only server-verified Stripe payments can issue a gift.
create table public.christmas_gifts (
  token uuid primary key default gen_random_uuid(),
  subscription_id text not null unique,
  invoice_id text not null unique,
  buyer_id uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  recipient_id uuid references auth.users(id) on delete set null,
  expires_at timestamptz,
  settled_at timestamptz,
  check (buyer_id <> recipient_id)
);
alter table public.christmas_gifts enable row level security;
revoke all on public.christmas_gifts from public, anon, authenticated;
grant select, insert, update on public.christmas_gifts to service_role;
create index christmas_buyer on public.christmas_gifts(buyer_id);
create index christmas_recipient on public.christmas_gifts(recipient_id);
create index christmas_due on public.christmas_gifts(expires_at) where settled_at is null;

create function public.claim_christmas_gift(p_token uuid, p_user uuid)
returns text language plpgsql set search_path = '' set timezone = 'Europe/Bucharest' as $$
declare
  gift public.christmas_gifts;
  account public.profiles;
begin
  select * into gift from public.christmas_gifts where token=p_token for update;
  if not found then return 'invalid'; end if;
  if gift.buyer_id=p_user then return 'own'; end if;
  if gift.expires_at is not null then
    if gift.recipient_id=p_user and gift.expires_at>now() then return gift.expires_at::text; end if;
    return 'used';
  end if;
  select * into account from public.profiles where user_id=p_user for update;
  if not found or account.user_type='parinte' then return 'profile'; end if;
  if coalesce(account.plan,'free') <> 'free' or account.plus_months_remaining>0
    or account.stripe_subscription_status in ('active','trialing','past_due')
    or exists(select from public.parent_child_subscriptions where child_id=p_user
      and stripe_subscription_status in ('active','trialing','past_due'))
  then return 'paid'; end if;
  update public.christmas_gifts set recipient_id=p_user, expires_at=now()+interval '1 month'
    where token=p_token returning expires_at into gift.expires_at;
  update public.profiles set plan='premium' where user_id=p_user;
  return gift.expires_at::text;
end $$;
revoke all on function public.claim_christmas_gift(uuid,uuid) from public,anon,authenticated;
grant execute on function public.claim_christmas_gift(uuid,uuid) to service_role;

-- A delayed Stripe cancellation must not erase a still-active gift.
create function public.keep_christmas_premium() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if exists(select from public.christmas_gifts where recipient_id=old.user_id and expires_at>now())
  then new.plan := 'premium'; end if;
  return new;
end $$;
revoke all on function public.keep_christmas_premium() from public,anon,authenticated;
create trigger keep_christmas_premium before update of plan on public.profiles
  for each row when (old.plan='premium' and new.plan is distinct from 'premium')
  execute function public.keep_christmas_premium();

create extension if not exists pg_cron;
create function public.expire_christmas_gifts() returns void
language plpgsql set search_path = '' as $$
begin
  -- The scheduled job runs without a JWT. Scope this to the cron transaction.
  perform set_config('request.jwt.claim.role','service_role',true);
  with due as (
    update public.christmas_gifts set settled_at=now()
    where expires_at<=now() and settled_at is null returning recipient_id
  )
  update public.profiles p set plan=case when p.plus_months_remaining>0 then 'plus' else 'free' end
  where p.user_id in (select recipient_id from due) and p.plan='premium'
    and coalesce(p.stripe_subscription_status,'') not in ('active','trialing','past_due')
    and not exists(select from public.parent_child_subscriptions where child_id=p.user_id
      and stripe_subscription_status in ('active','trialing','past_due'));
end $$;
revoke all on function public.expire_christmas_gifts() from public,anon,authenticated,service_role;
select cron.schedule('planck-expire-christmas-gifts','* * * * *','select public.expire_christmas_gifts()');
