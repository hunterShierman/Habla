type Coordinates = [longitude: number, latitude: number]

export interface City {
  slug: string
  name: string
  country: string
  image: string
  accent: string
  bounds: [southwest: Coordinates, northeast: Coordinates]
  pins: { scenarioId: string; coordinates: Coordinates }[]
}

export const cities: City[] = [
  {
    slug: 'mexico-city', name: 'Mexico City', country: 'Mexico', image: 'mexico city postcard.png',
    accent: '#a34536',
    bounds: [[-99.28, 19.29], [-99.02, 19.57]],
    pins: [
      { scenarioId: '4d36fd9b-e352-4507-ad75-7f3930cb40e1', coordinates: [-99.162, 19.419] },
      { scenarioId: 'e4a36353-b967-4072-83e1-ea2965412234', coordinates: [-99.153, 19.414] },
      { scenarioId: '2ff13b40-b26c-4682-b3bf-13c7976e8fd8', coordinates: [-99.139, 19.436] },
      { scenarioId: 'a9689b6c-5e85-4622-8099-1fe6f21d3a25', coordinates: [-99.176, 19.408] },
    ],
  },
  {
    slug: 'buenos-aires', name: 'Buenos Aires', country: 'Argentina', image: 'buenos aires postcard.jpg',
    accent: '#375d82',
    bounds: [[-58.54, -34.71], [-58.31, -34.51]],
    pins: [
      { scenarioId: '3c3e98e8-74a6-4ba1-a977-000ab837eb64', coordinates: [-58.371, -34.621] },
      { scenarioId: 'cccc02aa-d048-4550-91c9-c84bfbac8208', coordinates: [-58.432, -34.588] },
    ],
  },
  {
    slug: 'medellin', name: 'Medellín', country: 'Colombia', image: 'medellin postcard.jpg',
    accent: '#416950',
    bounds: [[-75.67, 6.13], [-75.49, 6.36]],
    pins: [
      { scenarioId: '9b844aed-1282-4b62-8891-05c391979864', coordinates: [-75.57, 6.209] },
      { scenarioId: '9a14c8ba-1ebe-4ef6-b690-628a24e4a956', coordinates: [-75.589, 6.244] },
      { scenarioId: '04ec162f-654f-4f66-9fb3-d588e221ddd6', coordinates: [-75.568, 6.214] },
      { scenarioId: '5147fd2e-e4af-4a3c-8b43-a2be7c60e48f', coordinates: [-75.573, 6.229] },
    ],
  },
  {
    slug: 'barcelona', name: 'Barcelona', country: 'Spain', image: 'barcelona post card.png',
    accent: '#8e5430',
    bounds: [[2.06, 41.31], [2.24, 41.49]],
    pins: [
      { scenarioId: 'scenario-2', coordinates: [2.157, 41.402] },
      { scenarioId: '4587a72c-5858-4941-8648-7726fae1997b', coordinates: [2.164, 41.396] },
      { scenarioId: 'b8f727ea-f9eb-4995-9acd-8e0233c87179', coordinates: [2.174, 41.381] },
      { scenarioId: 'f700664e-f480-4dc7-97b0-d367664a19a4', coordinates: [2.151, 41.401] },
      { scenarioId: '8723cc31-29ea-42a5-8f55-fc93dcdd6db1', coordinates: [2.168, 41.387] },
    ],
  },
]
