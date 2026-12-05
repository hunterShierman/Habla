import { scenarioTitle } from '@/lib/scenarioTitle'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button'
import { scenarioAsset } from '@/lib/liveSessions'
import type { LiveScenario } from '@/lib/liveSessions'
import { MOCK_MODE } from '@/lib/supabase'

const cafePreview = {
  title: 'Un Café, por Favor', description: 'Order your morning coffee, choose a pastry, and ask for the bill.',
  level: 'Beginner', duration: '5 min', category: 'Food & drink', color: 'peach',
}

type Preview = typeof cafePreview

function ScenarioCard({ scenario, image, id }: { scenario: Preview; image: string; id?: string }) {
  const content = <>
    <img src={scenarioAsset(image)} alt="" className="scenario-preview-image" width="1024" height="512" />
    <div className="scenario-preview-body">
      <h3>{scenarioTitle(scenario.title)}</h3>
      <p className="scenario-preview-description">{scenario.description}</p>
      <div className="scenario-preview-meta"><span>{scenario.level}</span><span>{scenario.duration}</span></div>
      {id && <span className={buttonVariants({ variant: 'outline' })}>Open scenario</span>}
    </div>
  </>
  const className = `scenario-preview-card scenario-preview-${scenario.color}`
  return id
    ? <Link className={className} to={`/scenarios/${id}`}>{content}</Link>
    : <article className={className}>{content}</article>
}

export function ScenarioPreviews({ scenarios }: { scenarios: LiveScenario[] }) {
  const [category, setCategory] = useState('All scenarios')
  const liveCards = scenarios.map(scene => ({
    id: scene.id, image: scene.card_image,
    featured: scene.featured,
    scenario: {
      title: scene.title, description: scene.description, level: scene.cefr_level,
      duration: `${scene.estimated_minutes} min`,
      category: scene.category, color: 'peach',
    },
  }))
  const cards = [
    ...liveCards.filter(card => card.featured),
    ...(MOCK_MODE ? [{ id: undefined, image: 'images/scenario-1.png', scenario: cafePreview }] : []),
    ...liveCards.filter(card => !card.featured),
  ]
  const categories = ['All scenarios', ...new Set(cards.map(card => card.scenario.category))]
  const visible = cards.filter(card => category === 'All scenarios' || card.scenario.category === category)
  return <section aria-labelledby="scenario-preview-title" className="scenario-previews">
    <div className="dash-browser-header">
      <div><h2 id="scenario-preview-title" className="dash-section-title">Where Will Spanish Take You?</h2>
        <p className="dash-section-sub">Everyday places. Real conversations. Pick a scene and step inside.</p></div>
      <span className="scenario-preview-note">{visible.length} scenarios to explore</span>
    </div>
    <div className="figma-topic-filters" role="group" aria-label="Scenario topics">
      {categories.map(topic => <button type="button" key={topic} aria-pressed={category === topic} onClick={() => setCategory(topic)}>{topic}</button>)}
    </div>
    <div className="scenario-preview-grid">{visible.map(card => <ScenarioCard key={card.id ?? card.scenario.title} {...card} />)}</div>
  </section>
}
