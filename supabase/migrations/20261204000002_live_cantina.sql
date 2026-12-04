insert into public.scenarios (id, title, description, setting, difficulty)
values (
  '4d36fd9b-e352-4507-ad75-7f3930cb40e1',
  'One More Round?',
  'Celebrate Dani’s new job and catch up over drinks in Mexico City.',
  'At a neighborhood cantina in Mexico City',
  'intermediate'
)
on conflict (id) do nothing;
