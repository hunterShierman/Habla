create table public.session_feedback (
  session_id uuid primary key references public.sessions(id) on delete cascade,
  result jsonb,
  claim_id uuid,
  lease_until timestamptz
);

alter table public.session_feedback enable row level security;
create policy "Owners can read session feedback"
on public.session_feedback for select to authenticated
using (exists (select 1 from public.sessions s
  where s.id = session_id and s.user_id = (select auth.uid())));
grant select on public.session_feedback to authenticated;

create function public.claim_session_feedback(p_session_id uuid, p_claim_id uuid)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from public.sessions where id = p_session_id
    and user_id = auth.uid() and ended_at is not null) then
    raise exception 'Closed session not found';
  end if;
  insert into public.session_feedback(session_id, claim_id, lease_until)
  values (p_session_id, p_claim_id, now() + interval '2 minutes')
  on conflict (session_id) do update
    set claim_id = excluded.claim_id, lease_until = excluded.lease_until
    where session_feedback.result is null and
      (session_feedback.lease_until is null or session_feedback.lease_until < now());
  return found;
end;
$$;

create function public.finish_session_feedback(p_session_id uuid, p_claim_id uuid, p_result jsonb)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  update public.session_feedback f
    set result = p_result, claim_id = null, lease_until = null
    where f.session_id = p_session_id and f.claim_id = p_claim_id
      and f.result is null and exists (select 1 from public.sessions s
        where s.id = f.session_id and s.user_id = auth.uid());
  return found;
end;
$$;

revoke all on function public.claim_session_feedback(uuid, uuid) from public, anon;
revoke all on function public.finish_session_feedback(uuid, uuid, jsonb) from public, anon;
grant execute on function public.claim_session_feedback(uuid, uuid) to authenticated;
grant execute on function public.finish_session_feedback(uuid, uuid, jsonb) to authenticated;
