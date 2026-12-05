insert into public.scenarios (id, title, description, setting, difficulty)
values
  (
    '4e24249e-b74c-415f-bb9f-ec55691b74ba',
    'A Gift That Has to Fit',
    'Compare handmade gifts at an Oaxaca market and find one that fits in your carry-on.',
    'At a craft stall in Oaxaca',
    'beginner'
  ),
  (
    '9b844aed-1282-4b62-8891-05c391979864',
    'The Keys Are Inside',
    'Call your host after getting locked out and work out how to get back into your rental.',
    'At a rental building in Medellín',
    'intermediate'
  )
on conflict (id) do nothing;
