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
    pins: [{
      scenarioId: '4d36fd9b-e352-4507-ad75-7f3930cb40e1',
      coordinates: [-99.162, 19.419],
    }],
  },
  {
    slug: 'buenos-aires', name: 'Buenos Aires', country: 'Argentina', image: 'buenos aires postcard.jpg',
    accent: '#375d82',
    bounds: [[-58.54, -34.71], [-58.31, -34.51]],
    pins: [],
  },
  {
    slug: 'medellin', name: 'Medellín', country: 'Colombia', image: 'medellin postcard.jpg',
    accent: '#416950',
    bounds: [[-75.67, 6.13], [-75.49, 6.36]],
    pins: [{ scenarioId: '9b844aed-1282-4b62-8891-05c391979864', coordinates: [-75.57, 6.209] }],
  },
  {
    slug: 'barcelona', name: 'Barcelona', country: 'Spain', image: 'barcelona post card.png',
    accent: '#8e5430',
    bounds: [[2.06, 41.31], [2.24, 41.49]],
    pins: [{ scenarioId: 'scenario-2', coordinates: [2.157, 41.402] }],
  },
]
