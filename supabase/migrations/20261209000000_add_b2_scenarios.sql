insert into public.scenarios (id, title, description, setting, difficulty)
values
  (
    '8723cc31-29ea-42a5-8f55-fc93dcdd6db1',
    'Can We Keep the Group Together?',
    'Negotiate a theater booking for six within your budget.',
    'You’re organizing a group outing at a theater box office in Barcelona.',
    'intermediate'
  ),
  (
    '5147fd2e-e4af-4a3c-8b43-a2be7c60e48f',
    'Could We Move to a Quieter Room?',
    'Explain a problem with your hotel room and negotiate a solution.',
    'You’re a hotel guest speaking with the front desk in Medellín.',
    'intermediate'
  )
on conflict (id) do nothing;
