alter table public.session_messages
  add column sequence integer check (sequence >= 0),
  add column partial boolean not null default false;

grant insert (id, sequence, partial) on public.session_messages to authenticated;

insert into public.scenarios (id, title, description, setting, difficulty, xp_reward)
values (
  '4e29a1fd-b295-4a96-a742-7f871ba103f8',
  'Order lunch at a café',
  'Ask for a recommendation, check an ingredient, and place your order.',
  'At a café',
  'intermediate',
  0
);
