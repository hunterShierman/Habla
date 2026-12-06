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
      <h2 id="city-postcards-heading" className="text-[29px] leading-[1.2] tracking-[-.3px] text-(--atlas-ink-soft)">Explore cities</h2>
      <ul className="city-postcards mt-[18px] grid grid-cols-1 items-start gap-x-[clamp(20px,4vw,56px)] gap-y-[clamp(24px,4vw,52px)] p-[clamp(20px,3.5vw,48px)] [@media(560px<width<=800px)]:grid-cols-2 [@media(width>800px)]:grid-cols-3">
        {cities.map(({ city, country, image }) => (
          <li className="city-postcard min-w-0" key={city}>
            <div className="city-postcard-artwork">
              <img
                className="block h-auto w-full"
                src={`/images/${encodeURIComponent(image)}`}
                alt=""
                loading="lazy"
              />
            </div>
            <div className="px-0.5 pt-4">
              <h3 className="text-[24px] leading-[1.1] text-(--board-caption-ink)">{city}</h3>
              <p className="mt-[3px] text-[13px] leading-[1.45] font-semibold text-(--board-caption-muted)">{country}</p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
