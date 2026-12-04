import { scenarioTitle } from '@/lib/scenarioTitle'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { buttonVariants } from '@/components/ui/button'
import { MOCK_MODE } from '@/lib/supabase'
import { CAFE_SCENARIO_ID } from '@/lib/liveSessions'

const previews = [
  { title: 'Un Café, por Favor', description: 'Order your morning coffee, choose a pastry, and ask for the bill.', level: 'Beginner', duration: '5 min', setting: 'At the café', category: 'Food & drink', color: 'peach' },
  { title: 'A Morning at the Market', description: 'Meet a local vendor, ask about fresh produce, and find out the price.', level: 'Beginner', duration: '6 min', setting: 'At the market', category: 'Out & about', color: 'mint' },
  { title: 'Your Room Is Ready', description: 'Check in, confirm your reservation, and ask for a local recommendation.', level: 'Intermediate', duration: '8 min', setting: 'At the hotel', category: 'Travel', color: 'mist' },
  { title: 'Which Way to Madrid?', description: 'Find your platform, check departure times, and get the right ticket.', level: 'Beginner', duration: '5 min', setting: 'At the station', category: 'Travel', color: 'blue' },
]

type Preview = typeof previews[number]

function ScenarioCard({ scenario }: { scenario: Preview }) {
  const index = previews.indexOf(scenario)
  const live = index === 0 && !MOCK_MODE
  const content = <>
    <img src={`/images/scenario-${index + 1}.png`} alt={scenario.setting} className="scenario-preview-image" width="1024" height="512" />
    <div className="scenario-preview-body">
      <h3>{live ? 'Order Lunch at a Café' : scenarioTitle(scenario.title)}</h3>
      <p className="scenario-preview-description">{live
        ? 'Chat with a friendly waiter at a neighborhood caf? in Madrid.'
        : scenario.description}</p>
      <div className="scenario-preview-meta"><span>{live ? 'B1' : scenario.level}</span><span>{scenario.duration}</span></div>
      {live && <span className={buttonVariants({ variant: 'outline' })}>Open scenario</span>}
    </div>
  </>
  const className = `scenario-preview-card scenario-preview-${scenario.color}`
  return live
    ? <Link className={className} to={`/scenarios/${CAFE_SCENARIO_ID}`}>{content}</Link>
    : <article className={className}>{content}</article>
}

export function ScenarioPreviews() {
  const [category, setCategory] = useState('All scenarios')
  const visible = previews.filter(scenario => category === 'All scenarios' || scenario.category === category)
  return <section aria-labelledby="scenario-preview-title" className="scenario-previews">
    <div className="dash-browser-header">
      <div><h2 id="scenario-preview-title" className="dash-section-title">Where Will Spanish Take You?</h2>
        <p className="dash-section-sub">Everyday places. Real conversations. Pick a scene and step inside.</p></div>
      <span className="scenario-preview-note">{visible.length} scenarios to explore</span>
    </div>
    <div className="figma-topic-filters" role="group" aria-label="Scenario topics">
      {['All scenarios', 'Food & drink', 'Out & about', 'Travel'].map(topic => <button type="button" key={topic} aria-pressed={category === topic} onClick={() => setCategory(topic)}>{topic}</button>)}
      <span>Visual previews ? more conversations coming soon</span>
    </div>
    <div className="scenario-preview-grid">{visible.slice(0, 4).map(scenario => <ScenarioCard key={scenarioTitle(scenario.title)} scenario={scenario} />)}</div>
  </section>
}
