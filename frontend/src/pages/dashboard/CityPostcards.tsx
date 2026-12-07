import { Link } from 'react-router-dom'
import { cities } from '@/pages/cities/cities'
import '@/pages/cities/postcardArtwork.css'
import './CityPostcards.css'

export function CityPostcards() {
  return (
    <section aria-labelledby="city-postcards-heading">
      <h2 id="city-postcards-heading" className="dash-section-heading">Explore Cities</h2>
      <ul className="city-postcards mt-4">
        {cities.map(({ slug, name, country, image }) => (
          <li className="city-postcard min-w-0" key={slug}>
            <Link to={`/cities/${slug}`} className="block rounded-sm focus-visible:outline-2 focus-visible:outline-offset-4">
              <div className="city-postcard-artwork">
                <div className="city-postcard-frame">
                  <div className="postcard-artwork-crop" data-city={slug}>
                    <img src={`/images/${encodeURIComponent(image)}`} alt="" loading="lazy" />
                  </div>
                </div>
              </div>
              <div className="px-0.5 pt-4">
                <h3 className="text-[21px] leading-[1.1] text-(--board-caption-ink)">{name}</h3>
                <p className="mt-[3px] text-[13px] leading-[1.45] font-semibold text-(--board-caption-muted)">{country}</p>
              </div>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}
