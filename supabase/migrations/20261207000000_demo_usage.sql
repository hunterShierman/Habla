create schema if not exists habla_private;

create table habla_private.demo_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  operation text not null check (operation in ('voice', 'feedback')),
  attempted_at timestamptz not null,
  expires_at timestamptz,
  spent boolean not null default false
);

create index demo_usage_account on habla_private.demo_usage (user_id, operation, attempted_at);
create index demo_usage_site on habla_private.demo_usage (operation, attempted_at);
alter table habla_private.demo_usage enable row level security;

create function public.demo_voice_balance(p_user_id uuid)
returns integer language sql stable security definer set search_path = '' as $$
  select greatest(0, 5 - count(*)::integer)
  from habla_private.demo_usage
  where user_id = p_user_id and operation = 'voice' and spent;
$$;

create function public.reserve_demo_usage(p_user_id uuid, p_operation text, p_daily_voice_cap integer)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  current_time_utc timestamptz;
  window_start timestamptz;
  oldest timestamptz;
  attempts integer;
  spent_credits integer;
  reservation uuid;
begin
  if p_user_id is null or p_operation is null or p_operation not in ('voice', 'feedback')
     or p_daily_voice_cap is null or p_daily_voice_cap < 1 then
    raise exception 'Invalid quota request' using errcode = '22023';
  end if;

  -- Serialize voice reservations across accounts for the shared daily cap.
  -- Feedback only needs to serialize requests for the same account.
  perform pg_advisory_xact_lock(hashtextextended(
    case when p_operation = 'voice' then 'habla.demo.voice'
         else 'habla.demo.feedback:' || p_user_id::text end, 0));
  current_time_utc := clock_timestamp();
  window_start := current_time_utc - interval '1 minute';

  if p_operation = 'voice' then
    select count(*), count(*) filter (where spent) into attempts, spent_credits
    from habla_private.demo_usage
    where user_id = p_user_id and operation = 'voice' and (spent or expires_at > current_time_utc);
    if spent_credits >= 5 then
      return jsonb_build_object('status', 'trial_used');
    end if;
    if attempts >= 5 then
      return jsonb_build_object('status', 'pending', 'retry_after', 75);
    end if;
  end if;

  select count(*), min(attempted_at) into attempts, oldest
  from habla_private.demo_usage
  where user_id = p_user_id and operation = p_operation and attempted_at > window_start;
  if attempts >= (case when p_operation = 'voice' then 3 else 2 end) then
    return jsonb_build_object('status', 'slow_down', 'retry_after',
      greatest(1, ceil(extract(epoch from oldest - window_start))::integer));
  end if;

  window_start := current_time_utc - interval '24 hours';
  if p_operation = 'voice' then
    select count(*), min(attempted_at) into attempts, oldest
    from habla_private.demo_usage
    where operation = 'voice' and attempted_at > window_start;
    if attempts >= p_daily_voice_cap then
      return jsonb_build_object('status', 'site_limit', 'retry_after',
        greatest(1, ceil(extract(epoch from oldest - window_start))::integer));
    end if;
  else
    select count(*), min(attempted_at) into attempts, oldest
    from habla_private.demo_usage
    where user_id = p_user_id and operation = 'feedback' and attempted_at > window_start;
    if attempts >= 10 then
      return jsonb_build_object('status', 'slow_down', 'retry_after',
        greatest(1, ceil(extract(epoch from oldest - window_start))::integer));
    end if;
  end if;

  -- Retain spent credits even if a learner deletes their session history.
  delete from habla_private.demo_usage
  where operation = p_operation and attempted_at <= window_start and not spent
    and (p_operation = 'voice' or user_id = p_user_id);
  insert into habla_private.demo_usage (user_id, operation, attempted_at, expires_at)
  values (p_user_id, p_operation, current_time_utc,
    case when p_operation = 'voice' then current_time_utc + interval '75 seconds' end)
  returning id into reservation;
  return jsonb_build_object('status', 'allowed', 'id', reservation);
end;
$$;

create function public.create_demo_session(p_user_id uuid, p_reservation uuid, p_scenario_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  perform pg_advisory_xact_lock(hashtextextended('habla.demo.voice', 0));
  update habla_private.demo_usage set spent = true, expires_at = null
  where id = p_reservation and user_id = p_user_id and operation = 'voice'
    and expires_at > clock_timestamp() and not spent;
  if not found then
    raise exception 'Voice reservation expired';
  end if;
  insert into public.sessions (id, user_id, scenario_id, status)
  values (p_reservation, p_user_id, p_scenario_id, 'abandoned');
end;
$$;

create function public.release_demo_voice(p_user_id uuid, p_reservation uuid)
returns void language sql security definer set search_path = '' as $$
  update habla_private.demo_usage set expires_at = null
  where id = p_reservation and user_id = p_user_id and operation = 'voice' and not spent;
$$;

revoke all on function public.demo_voice_balance(uuid),
  public.reserve_demo_usage(uuid, text, integer), public.create_demo_session(uuid, uuid, uuid),
  public.release_demo_voice(uuid, uuid)
  from public, anon, authenticated;
grant execute on function public.demo_voice_balance(uuid),
  public.reserve_demo_usage(uuid, text, integer), public.create_demo_session(uuid, uuid, uuid),
  public.release_demo_voice(uuid, uuid)
  to service_role;
