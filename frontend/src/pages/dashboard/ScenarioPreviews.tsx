import { scenarioTitle } from '@/lib/scenarioTitle'
import { useRef, useState, useSyncExternalStore } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { scenarioAsset } from '@/lib/liveSessions'
import type { LiveScenario } from '@/lib/liveSessions'
import { MOCK_MODE } from '@/lib/supabase'
import { GUEST_MODE } from '@/lib/guest'
import { useTrialBalance } from '@/lib/useTrialBalance'
import { cn } from '@/lib/utils'

const cafePreview = {
  title: 'Un Café, por Favor', description: 'Order your morning coffee, choose a pastry, and ask for the bill.',
  level: 'A1', duration: '5 min', category: 'Food & drink',
}

type Preview = typeof cafePreview

const allLevels = 'All levels'
const allTopics = 'All topics'
const levelOptions = [allLevels, 'A1', 'A2', 'B1', 'B2', 'C1', 'C2']
  .map(level => ({ label: level, value: level }))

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
  const [category, setCategory] = useState(allTopics)
  const [level, setLevel] = useState(allLevels)
  const [selectedPage, setSelectedPage] = useState(1)
  const topicTrigger = useRef<HTMLButtonElement>(null)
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
    ...(MOCK_MODE && !GUEST_MODE ? [{ id: undefined, image: 'images/scenario-1.png', scenario: cafePreview }] : []),
    ...liveCards.filter(card => !card.featured),
  ]
  const topicOptions = [allTopics, ...new Set(cards.map(card => card.scenario.category))]
    .map(topic => ({ label: topic, value: topic }))
  const hasFilters = category !== allTopics || level !== allLevels
  const visible = cards.filter(({ scenario }) =>
    (category === allTopics || scenario.category === category) &&
    (level === allLevels || scenario.level === level),
  )
  const pageSize = columns * 2
  const pageCount = Math.ceil(visible.length / pageSize)
  const page = Math.min(selectedPage, Math.max(1, pageCount))
  const start = (page - 1) * pageSize
  return <section aria-labelledby="scenario-preview-title">
    <div className="mb-3 flex flex-col gap-3.5 min-[720px]:flex-row min-[720px]:items-end min-[720px]:justify-between">
      <div><h2 id="scenario-preview-title" className="dash-section-heading">Where Will Spanish Take You?</h2>
        <p className="mt-[3px] text-[13.5px] text-(--dash-muted)">Everyday places. Real conversations. Pick a scene and step inside.</p></div>
      {trial.label && <p className="text-[13px] font-semibold text-(--dash-ink)" role="status">{trial.label}</p>}
    </div>
    <div className="mb-5 flex flex-wrap items-end gap-x-4 gap-y-3 border-y border-border py-3.5" role="group" aria-label="Scenario filters">
      <div className="grid min-w-0 flex-[1_1_8rem] gap-1.5 sm:flex-none sm:w-44">
        <label htmlFor="scenario-topic" className="text-xs font-semibold">Topic</label>
        <Select items={topicOptions} value={category} onValueChange={value => {
          setCategory(value ?? allTopics)
          setSelectedPage(1)
        }}>
          <SelectTrigger id="scenario-topic" ref={topicTrigger} className="w-full bg-card data-[size=default]:h-10">
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            <SelectGroup>
              {topicOptions.map(({ label, value }) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
      <div className="grid min-w-0 flex-[1_1_8rem] gap-1.5 sm:flex-none sm:w-36">
        <label htmlFor="scenario-level" className="text-xs font-semibold">CEFR level</label>
        <Select items={levelOptions} value={level} onValueChange={value => {
          setLevel(value ?? allLevels)
          setSelectedPage(1)
        }}>
          <SelectTrigger id="scenario-level" className="w-full bg-card data-[size=default]:h-10">
            <SelectValue />
          </SelectTrigger>
          <SelectContent alignItemWithTrigger={false}>
            <SelectGroup>
              {levelOptions.map(({ label, value }) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
            </SelectGroup>
          </SelectContent>
        </Select>
      </div>
      <div className="flex min-h-10 w-full flex-wrap items-center justify-between gap-x-4 gap-y-1 sm:w-auto sm:flex-1">
        <span className="text-sm tabular-nums text-(--dash-muted) sm:order-last sm:ml-auto" role="status">
          {visible.length} {visible.length === 1 ? 'scenario' : 'scenarios'}
        </span>
        {hasFilters && <Button type="button" variant="ghost" size="sm" onClick={() => {
          setCategory(allTopics)
          setLevel(allLevels)
          setSelectedPage(1)
          topicTrigger.current?.focus()
        }}>Clear filters</Button>}
      </div>
    </div>
    {visible.length === 0 && <p className="text-sm text-(--dash-muted)">No scenarios match these filters.</p>}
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
