alter table public.sessions
  add column xp_earned integer not null default 0 check (xp_earned >= 0);

create function public.finish_live_session(
  p_session_id uuid, p_status text, p_duration_seconds integer
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  learner_id uuid := auth.uid();
  award integer;
begin
  if p_status is null or p_status not in ('completed', 'abandoned')
      or p_duration_seconds is null or p_duration_seconds < 0 then
    raise exception 'Invalid session outcome' using errcode = '22023';
  end if;

  update public.sessions as session
  set status = p_status,
      ended_at = now(),
      duration_seconds = p_duration_seconds,
      xp_earned = case
        when p_status = 'completed' and session.status = 'active' and (
          select count(*)
          from public.session_messages as turn
          where turn.session_id = session.id and turn.role = 'user'
            and not turn.partial and btrim(turn.content) <> ''
        ) >= 2 then 50
        else 0
      end
  where session.id = p_session_id and session.user_id = learner_id
    and session.ended_at is null
  returning session.xp_earned into award;

  if award > 0 then
    update public.profiles set total_xp = total_xp + award where id = learner_id;
    if not found then
      raise exception 'Practice profile is unavailable';
    end if;
  end if;
end;
$$;

create function public.abandon_stale_live_sessions(p_scenario_id uuid, p_cutoff timestamptz)
returns void language sql security definer set search_path = '' as $$
  update public.sessions
  set status = 'abandoned', ended_at = now()
  where user_id = auth.uid() and scenario_id = p_scenario_id
    and status = 'active' and ended_at is null
    and started_at < least(p_cutoff, now() - interval '60 seconds');
$$;

revoke all on function public.finish_live_session(uuid, text, integer) from public, anon;
revoke all on function public.abandon_stale_live_sessions(uuid, timestamptz) from public, anon;
grant execute on function public.finish_live_session(uuid, text, integer) to authenticated;
grant execute on function public.abandon_stale_live_sessions(uuid, timestamptz) to authenticated;
revoke update (ended_at) on public.sessions from authenticated;
