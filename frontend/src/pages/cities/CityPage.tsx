import { useCallback, useMemo, useState, type CSSProperties } from 'react'
import { ArrowUpRight } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { scenarioAsset } from '@/lib/liveSessions'
import { MOCK_SCENARIOS } from '@/lib/mockData'
import { scenarioTitle } from '@/lib/scenarioTitle'
import { MOCK_MODE } from '@/lib/supabase'
import { GUEST_MODE } from '@/lib/guest'
import { useLiveScenarios } from '@/lib/useLiveScenarios'
import { cities, type City } from './cities'
import { CityMap } from './CityMap'
import './CityPage.css'

function CityScenarios({ city }: { city: City }) {
  const { scenarios, loading, error, retry } = useLiveScenarios()
  const [mapAttempt, setMapAttempt] = useState(0)
  const [activeScenarioId, setActiveScenarioId] = useState<string>()
  const handlePreviewChange = useCallback((scenarioId: string, open: boolean) => {
    setActiveScenarioId(current => open ? scenarioId : current === scenarioId ? undefined : current)
  }, [])
  const catalog = MOCK_MODE && !GUEST_MODE ? MOCK_SCENARIOS : scenarios
  const pins = useMemo(() => {
    return city.pins.flatMap(pin => {
      const scenario = catalog.find(item => item.id === pin.scenarioId)
      if (!scenario || ('is_active' in scenario && !scenario.is_active)) return []

      const live = 'cefr_level' in scenario ? scenario : undefined
      const artwork = live?.background || live?.card_image || `images/${city.image}`

      return [{
        ...pin,
        title: scenarioTitle(scenario.title),
        level: 'cefr_level' in scenario ? scenario.cefr_level : scenario.difficulty,
        category: live?.category,
        image: scenarioAsset(artwork),
      }]
    })
  }, [city, catalog])

  return <>
    <header>
      <h1 className="dash-greeting">{city.name}</h1>
      <p className="mt-1 text-sm text-(--dash-muted)">{city.country}</p>
    </header>
    <div className="grid items-start gap-5 min-[850px]:grid-cols-[minmax(0,1fr)_minmax(17rem,0.43fr)]"
      style={{ '--city-accent': city.accent } as CSSProperties}>
      <CityMap key={mapAttempt} city={city} pins={pins} onPreviewChange={handlePreviewChange}
        retry={() => setMapAttempt(value => value + 1)} />
      <section className="dash-panel city-itinerary grid gap-4" aria-labelledby="city-scenarios-heading">
        <h2 id="city-scenarios-heading" className="dash-section-heading">Itinerary</h2>
        {loading && <p role="status">Loading scenarios…</p>}
        {error && <div className="flex flex-wrap items-center gap-3" role="alert">
          <p>Couldn’t load scenarios.</p>
          <Button variant="outline" onClick={retry}>Try again</Button>
        </div>}
        {!loading && !error && pins.length === 0 && <p>No scenarios are available in {city.name} yet.</p>}
        {pins.length > 0 && <ul className="grid gap-3">
          {pins.map(pin => <li key={pin.scenarioId}>
            <Link className="city-itinerary-stop" data-active={pin.scenarioId === activeScenarioId}
              to={`/scenarios/${pin.scenarioId}`}>
              <img src={pin.image} alt="" loading="lazy" />
              <div className="min-w-0">
                <h3 className="text-base leading-tight">{pin.title}</h3>
                <p className="mt-1 text-xs leading-relaxed">{pin.level.charAt(0).toUpperCase() + pin.level.slice(1)}{pin.category && ` · ${pin.category}`}</p>
              </div>
              <ArrowUpRight size={17} aria-hidden="true" />
            </Link>
          </li>)}
        </ul>}
      </section>
    </div>
  </>
}

export default function CityPage() {
  const { slug } = useParams()
  const city = cities.find(item => item.slug === slug)

  return <div className="mx-auto grid max-w-[1040px] gap-6">
    <Link to="/dashboard" className="w-fit text-sm font-bold text-(--dash-ink) hover:underline">← Back to practice</Link>
    {city ? <CityScenarios key={city.slug} city={city} /> : <h1>City unavailable</h1>}
  </div>
}
