alter table public.sessions
  add column xp_total_after integer check (xp_total_after >= xp_earned);

create or replace function public.finish_live_session(
  p_session_id uuid, p_status text, p_duration_seconds integer
)
returns void language plpgsql security definer set search_path = '' as $$
declare
  learner_id uuid := auth.uid();
  award integer;
  new_total integer;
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
    update public.profiles set total_xp = total_xp + award where id = learner_id
    returning total_xp into new_total;
    if not found then
      raise exception 'Practice profile is unavailable';
    end if;

    update public.sessions set xp_total_after = new_total where id = p_session_id;
  end if;
end;
$$;
