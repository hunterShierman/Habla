insert into public.scenarios (id, title, description, setting, difficulty)
values
  (
    '4587a72c-5858-4941-8648-7726fae1997b',
    'The Wrong Size',
    'Exchange a jacket or ask for a refund.',
    'You’re returning a jacket at a clothing shop in Barcelona.',
    'beginner'
  ),
  (
    'b8f727ea-f9eb-4995-9acd-8e0233c87179',
    'The Last Two Seats',
    'Compare theater seats and decide when to go.',
    'You’re buying two tickets at a theater in Barcelona.',
    'intermediate'
  ),
  (
    'f700664e-f480-4dc7-97b0-d367664a19a4',
    'Can We Move the Lesson?',
    'Reschedule a class and confirm the new time.',
    'You’re calling your language school in Barcelona to move a class.',
    'beginner'
  ),
  (
    'e4a36353-b967-4072-83e1-ea2965412234',
    'Whose Order Is This?',
    'Explain an order mix-up and check the replacement.',
    'You’re sorting out a mix-up at a taquería in Mexico City.',
    'beginner'
  ),
  (
    '2ff13b40-b26c-4682-b3bf-13c7976e8fd8',
    'The Metro Stop Is Closed',
    'Find another route to the museum.',
    'You’re asking a metro attendant how to get to the museum.',
    'intermediate'
  ),
  (
    'a9689b6c-5e85-4622-8099-1fe6f21d3a25',
    'I Think I Left It in Your Car',
    'Describe a missing bag and arrange to pick it up.',
    'You’re calling your driver from a public pickup spot in Mexico City.',
    'intermediate'
  ),
  (
    '3c3e98e8-74a6-4ba1-a977-000ab837eb64',
    'Can I Join the Class?',
    'Ask about a beginner tango class and book a spot.',
    'You’re visiting a tango studio in San Telmo.',
    'beginner'
  ),
  (
    'cccc02aa-d048-4550-91c9-c84bfbac8208',
    'A Dozen Empanadas',
    'Plan a batch of empanadas for three people.',
    'You’re planning a small batch at a cooking class in Buenos Aires.',
    'intermediate'
  ),
  (
    '9a14c8ba-1ebe-4ef6-b690-628a24e4a956',
    'This Isn’t My Laundry',
    'Report a mix-up and arrange to collect your clothes.',
    'You’re bringing the wrong bag back to a laundry shop in Medellín.',
    'beginner'
  ),
  (
    '04ec162f-654f-4f66-9fb3-d588e221ddd6',
    'Could We Turn It Down a Little?',
    'Ask a neighbor to lower the music and agree on a time.',
    'You’re talking with your neighbor in your apartment hallway in Medellín.',
    'intermediate'
  )
on conflict (id) do nothing;
