alter table public.sessions
  add column xp_score_bonus integer check (xp_score_bonus in (0, 5, 10, 15, 20));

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
        ) >= 2 then 30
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

    update public.sessions
    set xp_total_after = new_total, xp_score_bonus = 0
    where id = p_session_id;
  end if;
end;
$$;

drop function public.finish_session_feedback(uuid, uuid, jsonb);

create function public.finish_session_feedback(
  p_session_id uuid, p_claim_id uuid, p_result jsonb, p_user_id uuid
)
returns boolean language plpgsql security definer set search_path = '' as $$
declare
  score integer := (p_result ->> 'overall_score')::integer;
  eligible_for_bonus boolean;
  bonus integer;
  new_total integer;
begin
  select xp_score_bonus = 0 and xp_earned = 30
  into eligible_for_bonus
  from public.sessions
  where id = p_session_id and user_id = p_user_id
    and status = 'completed' and ended_at is not null
  for update;
  if not found then
    return false;
  end if;

  update public.session_feedback as feedback
  set result = p_result, claim_id = null, lease_until = null
  where feedback.session_id = p_session_id and feedback.claim_id = p_claim_id
    and feedback.result is null;
  if not found then
    return false;
  end if;

  bonus := case
    when score >= 90 then 20
    when score >= 80 then 15
    when score >= 70 then 10
    when score >= 50 then 5
    else 0
  end;

  if bonus > 0 and eligible_for_bonus then
    update public.profiles set total_xp = total_xp + bonus where id = p_user_id
    returning total_xp into new_total;
    if not found then
      raise exception 'Practice profile is unavailable';
    end if;

    update public.sessions
    set xp_earned = xp_earned + bonus, xp_score_bonus = bonus, xp_total_after = new_total
    where id = p_session_id;
  end if;
  return true;
end;
$$;

revoke all on function public.finish_session_feedback(uuid, uuid, jsonb, uuid) from public, anon, authenticated;
grant execute on function public.finish_session_feedback(uuid, uuid, jsonb, uuid) to service_role;
