import './CityPostcards.css'

const cities = [
  { city: 'Mexico City', country: 'Mexico', image: 'mexico city postcard.png', description: 'Order breakfast and find your way around Centro Histórico.' },
  { city: 'Buenos Aires', country: 'Argentina', image: 'buenos aires postcard.jpg', description: 'Order a coffee and ask what’s good at the bakery.' },
  { city: 'Medellín', country: 'Colombia', image: 'medellin postcard.jpg', description: 'Ask for directions and practice getting around by Metro.' },
  { city: 'Barcelona', country: 'Spain', image: 'barcelona post card.png', description: 'Browse a market and ask a vendor what’s in season.' },
]

export function CityPostcards() {
  return (
    <section aria-labelledby="city-postcards-heading">
      <h2 id="city-postcards-heading" className="dash-section-title">Explore cities</h2>
      <ul className="city-postcards">
        {cities.map(({ city, country, image, description }) => (
          <li className="city-postcard" key={city}>
            <div className="city-postcard-artwork">
              <img
                src={`/images/${encodeURIComponent(image)}`}
                alt=""
                loading="lazy"
              />
            </div>
            <div className="city-postcard-caption">
              <h3>{city}</h3>
              <p className="city-postcard-country">{country}</p>
              <p>{description}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
