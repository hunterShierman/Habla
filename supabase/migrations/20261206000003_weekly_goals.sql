alter table public.profiles
  add column weekly_goal_minutes integer not null default 30
  check (weekly_goal_minutes between 1 and 1440);

grant update (weekly_goal_minutes) on public.profiles to authenticated;

create function public.set_weekly_practice_goal(p_minutes integer)
returns integer language sql security invoker set search_path = '' as $$
  update public.profiles
  set weekly_goal_minutes = p_minutes
  where id = (select auth.uid())
  returning weekly_goal_minutes;
$$;

revoke all on function public.set_weekly_practice_goal(integer) from public, anon;
grant execute on function public.set_weekly_practice_goal(integer) to authenticated;

create or replace function public.read_weekly_practice()
returns jsonb language sql stable security invoker set search_path = '' as $$
  with settings as (
    select coalesce(profile.time_zone, 'UTC') as zone,
      coalesce(profile.weekly_goal_minutes, 30) * 60 as goal_seconds
    from (select auth.uid() as id) as account
    left join public.profiles as profile on profile.id = account.id
  ), bounds as (
    select zone, goal_seconds, (now() at time zone zone)::date as today,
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
    'goal_seconds', bounds.goal_seconds,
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
