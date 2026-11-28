create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text,
  total_xp integer not null default 0 check (total_xp >= 0),
  level integer not null default 1 check (level >= 1),
  conversations_used integer not null default 0 check (conversations_used >= 0),
  cefr_level text not null default 'A1'
    check (cefr_level in ('A1', 'A2', 'B1', 'B2', 'C1', 'C2')),
  dialect_preference text,
  coaching_mode text not null default 'balanced'
    check (coaching_mode in ('balanced', 'gentle', 'correction-focused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.scenarios (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text not null,
  setting text not null,
  difficulty text not null default 'beginner'
    check (difficulty in ('beginner', 'intermediate', 'advanced')),
  xp_reward integer not null default 0 check (xp_reward >= 0),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  scenario_id uuid references public.scenarios (id) on delete set null,
  status text not null default 'active'
    check (status in ('active', 'completed', 'abandoned')),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  duration_seconds integer check (duration_seconds is null or duration_seconds >= 0)
);

create table public.session_messages (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.sessions (id) on delete cascade,
  role text not null check (role in ('user', 'assistant')),
  content text not null check (length(content) > 0),
  created_at timestamptz not null default now()
);

create table public.saved_phrases (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  session_id uuid references public.sessions (id) on delete set null,
  spanish text not null check (length(spanish) > 0),
  english text,
  example text,
  created_at timestamptz not null default now()
);

create index sessions_user_started_at_idx
  on public.sessions (user_id, started_at desc);
create index session_messages_session_created_at_idx
  on public.session_messages (session_id, created_at);
create index saved_phrases_user_created_at_idx
  on public.saved_phrases (user_id, created_at desc);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username)
  values (new.id, nullif(new.raw_user_meta_data ->> 'username', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
alter table public.scenarios enable row level security;
alter table public.sessions enable row level security;
alter table public.session_messages enable row level security;
alter table public.saved_phrases enable row level security;

create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using ((select auth.uid()) = id);
create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

create policy "Anyone can read active scenarios"
  on public.scenarios for select to anon, authenticated
  using (is_active);

create policy "Users can read their own sessions"
  on public.sessions for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can create their own sessions"
  on public.sessions for insert to authenticated
  with check ((select auth.uid()) = user_id);
create policy "Users can update their own sessions"
  on public.sessions for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
create policy "Users can delete their own sessions"
  on public.sessions for delete to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can read messages in their own sessions"
  on public.session_messages for select to authenticated
  using (exists (
    select 1 from public.sessions
    where sessions.id = session_messages.session_id
      and sessions.user_id = (select auth.uid())
  ));
create policy "Users can add messages to their own sessions"
  on public.session_messages for insert to authenticated
  with check (exists (
    select 1 from public.sessions
    where sessions.id = session_messages.session_id
      and sessions.user_id = (select auth.uid())
  ));
create policy "Users can update messages in their own sessions"
  on public.session_messages for update to authenticated
  using (exists (
    select 1 from public.sessions
    where sessions.id = session_messages.session_id
      and sessions.user_id = (select auth.uid())
  ))
  with check (exists (
    select 1 from public.sessions
    where sessions.id = session_messages.session_id
      and sessions.user_id = (select auth.uid())
  ));
create policy "Users can delete messages in their own sessions"
  on public.session_messages for delete to authenticated
  using (exists (
    select 1 from public.sessions
    where sessions.id = session_messages.session_id
      and sessions.user_id = (select auth.uid())
  ));

create policy "Users can read their own saved phrases"
  on public.saved_phrases for select to authenticated
  using ((select auth.uid()) = user_id);
create policy "Users can create their own saved phrases"
  on public.saved_phrases for insert to authenticated
  with check (
    (select auth.uid()) = user_id
    and (
      session_id is null
      or exists (
        select 1 from public.sessions
        where sessions.id = saved_phrases.session_id
          and sessions.user_id = (select auth.uid())
      )
    )
  );
create policy "Users can update their own saved phrases"
  on public.saved_phrases for update to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and (
      session_id is null
      or exists (
        select 1 from public.sessions
        where sessions.id = saved_phrases.session_id
          and sessions.user_id = (select auth.uid())
      )
    )
  );
create policy "Users can delete their own saved phrases"
  on public.saved_phrases for delete to authenticated
  using ((select auth.uid()) = user_id);

revoke all on public.profiles, public.scenarios, public.sessions,
  public.session_messages, public.saved_phrases from anon, authenticated;

grant select on public.profiles to authenticated;
grant update (username, cefr_level, dialect_preference, coaching_mode)
  on public.profiles to authenticated;
grant select on public.scenarios to anon, authenticated;
grant select, delete on public.sessions to authenticated;
grant insert (scenario_id, status) on public.sessions to authenticated;
grant update (scenario_id, status, ended_at, duration_seconds)
  on public.sessions to authenticated;
grant select, delete on public.session_messages to authenticated;
grant insert (session_id, role, content) on public.session_messages to authenticated;
grant update (role, content) on public.session_messages to authenticated;
grant select, delete on public.saved_phrases to authenticated;
grant insert (session_id, spanish, english, example)
  on public.saved_phrases to authenticated;
grant update (session_id, spanish, english, example)
  on public.saved_phrases to authenticated;
