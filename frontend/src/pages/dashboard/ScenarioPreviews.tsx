import { scenarioTitle } from '@/lib/scenarioTitle'
import { useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { scenarioAsset } from '@/lib/liveSessions'
import type { LiveScenario } from '@/lib/liveSessions'
import { MOCK_MODE } from '@/lib/supabase'
import { useTrialBalance } from '@/lib/useTrialBalance'
import { cn } from '@/lib/utils'

const cafePreview = {
  title: 'Un Café, por Favor', description: 'Order your morning coffee, choose a pastry, and ask for the bill.',
  level: 'Beginner', duration: '5 min', category: 'Food & drink',
}

type Preview = typeof cafePreview

const tabletGrid = '(width > 600px)'
const desktopGrid = '(width > 1000px)'

function subscribeToGridWidth(onChange: () => void) {
  const queries = [window.matchMedia(tabletGrid), window.matchMedia(desktopGrid)]
  queries.forEach(query => query.addEventListener('change', onChange))
  return () => queries.forEach(query => query.removeEventListener('change', onChange))
}

function getColumnCount() {
  if (window.matchMedia(desktopGrid).matches) return 4
  return window.matchMedia(tabletGrid).matches ? 2 : 1
}

function ScenarioCard({ scenario, image, id }: { scenario: Preview; image: string; id?: string }) {
  const content = <>
    <img src={scenarioAsset(image)} alt="" className="dash-scenario-image" width="1024" height="512" />
    <div className="dash-scenario-copy">
      <h3 className="text-[19px] leading-[1.2] tracking-normal">{scenarioTitle(scenario.title)}</h3>
      <p className="mb-auto text-[13px] leading-[1.55] text-(--dash-muted)">{scenario.description}</p>
      <div className="mt-3 flex items-center justify-between text-[11px] text-(--dash-muted)"><span>{scenario.level}</span><span>{scenario.duration}</span></div>
    </div>
  </>
  const className = 'dash-scenario-card'
  return id
    ? <Link
        className={cn(
          className,
          'hover:shadow-[0_6px_18px_rgb(36_89_101/12%)]',
          'focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-(--atlas-petrol)',
          'motion-safe:transition-[translate,box-shadow] motion-safe:duration-180 motion-safe:ease-out motion-safe:hover:-translate-y-[3px]',
        )}
        to={`/scenarios/${id}`}
      >{content}</Link>
    : <article className={className}>{content}</article>
}

export function ScenarioPreviews({ scenarios }: { scenarios: LiveScenario[] }) {
  const trial = useTrialBalance()
  const [category, setCategory] = useState('All scenarios')
  const [selectedPage, setSelectedPage] = useState(1)
  const columns = useSyncExternalStore(subscribeToGridWidth, getColumnCount, () => 1)
  const liveCards = scenarios.map(scene => ({
    id: scene.id, image: scene.card_image,
    featured: scene.featured,
    scenario: {
      title: scene.title, description: scene.description, level: scene.cefr_level,
      duration: `${scene.estimated_minutes} min`,
      category: scene.category,
    },
  }))
  const cards = [
    ...liveCards.filter(card => card.featured),
    ...(MOCK_MODE ? [{ id: undefined, image: 'images/scenario-1.png', scenario: cafePreview }] : []),
    ...liveCards.filter(card => !card.featured),
  ]
  const categories = ['All scenarios', ...new Set(cards.map(card => card.scenario.category))]
  const visible = cards.filter(card => category === 'All scenarios' || card.scenario.category === category)
  const pageSize = columns * 2
  const pageCount = Math.ceil(visible.length / pageSize)
  const page = Math.min(selectedPage, Math.max(1, pageCount))
  const start = (page - 1) * pageSize
  return <section aria-labelledby="scenario-preview-title">
    <div className="mb-3 flex flex-col gap-3.5 min-[720px]:flex-row min-[720px]:items-end min-[720px]:justify-between">
      <div><h2 id="scenario-preview-title" className="dash-section-heading">Where Will Spanish Take You?</h2>
        <p className="mt-[3px] text-[13.5px] text-(--dash-muted)">Everyday places. Real conversations. Pick a scene and step inside.</p></div>
      <div className="flex flex-col gap-1 min-[720px]:items-end">
        {trial.label && <p className="text-[13px] font-semibold text-(--dash-ink)" role="status">{trial.label}</p>}
        <span className="text-[12px] text-(--dash-muted)">{visible.length} scenarios to explore</span>
      </div>
    </div>
    <div className="mb-4 flex flex-wrap items-center gap-2" role="group" aria-label="Scenario topics">
      {categories.map(topic => <button
        type="button" key={topic} aria-pressed={category === topic} onClick={() => {
          setCategory(topic)
          setSelectedPage(1)
        }}
        className="dash-filter"
      >{topic}</button>)}
    </div>
    <div className="grid grid-cols-1 gap-4 [@media(600px<width<=1000px)]:grid-cols-2 [@media(width>1000px)]:grid-cols-4">
      {visible.slice(start, start + pageSize).map(card => <ScenarioCard key={card.id ?? card.scenario.title} {...card} />)}
    </div>
    {pageCount > 1 && <nav className="mt-4 flex flex-wrap justify-end gap-2" aria-label="Scenario pages">
      {Array.from({ length: pageCount }, (_, index) => index + 1).map(number => <Button
        key={number}
        type="button"
        size="icon"
        variant={number === page ? 'default' : 'outline'}
        aria-current={number === page ? 'page' : undefined}
        aria-label={`Page ${number}`}
        onClick={() => setSelectedPage(number)}
      >{number}</Button>)}
    </nav>}
  </section>
}
