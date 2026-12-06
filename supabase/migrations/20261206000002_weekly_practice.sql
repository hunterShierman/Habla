alter table public.profiles add column time_zone text;

create function public.initialize_practice_time_zone(p_time_zone text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  saved_zone text;
begin
  if not exists (select 1 from pg_catalog.pg_timezone_names where name = p_time_zone) then
    return null;
  end if;

  update public.profiles set time_zone = p_time_zone
  where id = (select auth.uid()) and time_zone is null
  returning time_zone into saved_zone;

  if not found then
    select time_zone into saved_zone from public.profiles where id = (select auth.uid());
  end if;
  return saved_zone;
end;
$$;

create index sessions_weekly_practice_idx on public.sessions (user_id, ended_at)
  where status = 'completed' and scenario_id is not null and ended_at is not null;

create function public.read_weekly_practice()
returns jsonb language sql stable security invoker set search_path = '' as $$
  with settings as (
    select coalesce(
      (select time_zone from public.profiles where id = (select auth.uid())), 'UTC'
    ) as zone
  ), bounds as (
    select zone, (now() at time zone zone)::date as today,
      date_trunc('week', now() at time zone zone)::date as monday
    from settings
  ), practice_days as (
    select (session.ended_at at time zone bounds.zone)::date as day,
      count(*) as scenario_count, sum(coalesce(session.duration_seconds, 0)) as practice_seconds,
      bool_or(session.xp_earned > 0) as streak_day
    from public.sessions as session
    cross join bounds
    where session.user_id = (select auth.uid()) and session.status = 'completed'
      and session.scenario_id is not null and session.ended_at is not null
      and session.ended_at <= now()
      and (session.xp_earned > 0 or session.ended_at >= ((bounds.monday - 7)::timestamp at time zone bounds.zone))
    group by 1
  ), streak_runs as (
    select count(*) as days, max(day) as last_day
    from (
      select day, day - (row_number() over (order by day))::integer as run
      from practice_days where streak_day
    ) as streak_days
    group by run
  )
  select jsonb_build_object(
    'today', bounds.today,
    'time_zone', bounds.zone,
    'goal_seconds', 1800,
    'days', (
      select jsonb_agg(jsonb_build_object(
        'date', bounds.monday + slot.day_offset,
        'scenario_count', coalesce(practice_days.scenario_count, 0),
        'practice_seconds', coalesce(practice_days.practice_seconds, 0)
      ) order by slot.day_offset)
      from generate_series(0, 6) as slot(day_offset)
      left join practice_days on practice_days.day = bounds.monday + slot.day_offset
    ),
    'this_week_seconds', coalesce((
      select sum(practice_seconds) from practice_days where day >= bounds.monday
    ), 0),
    'last_week_seconds', coalesce((
      select sum(practice_seconds) from practice_days where day >= bounds.monday - 7 and day < bounds.monday
    ), 0),
    'current_streak', coalesce((select max(days) from streak_runs where last_day >= bounds.today - 1), 0),
    'best_streak', coalesce((select max(days) from streak_runs), 0)
  ) from bounds;
$$;

revoke all on function public.initialize_practice_time_zone(text) from public, anon;
revoke all on function public.read_weekly_practice() from public, anon;
grant execute on function public.initialize_practice_time_zone(text) to authenticated;
grant execute on function public.read_weekly_practice() to authenticated;
