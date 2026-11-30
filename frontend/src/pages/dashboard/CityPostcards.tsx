import './CityPostcards.css'

const cities = [
  { city: 'Mexico City', country: 'Mexico', image: 'mexico city postcard.png' },
  { city: 'Buenos Aires', country: 'Argentina', image: 'buenos aires postcard.jpg' },
  { city: 'Medellín', country: 'Colombia', image: 'medellin postcard.jpg' },
  { city: 'Barcelona', country: 'Spain', image: 'barcelona post card.png' },
]

export function CityPostcards() {
  return (
    <section aria-labelledby="city-postcards-heading">
      <h2 id="city-postcards-heading" className="dash-section-title">Explore cities</h2>
      <ul className="city-postcards">
        {cities.map(({ city, country, image }) => (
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
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
