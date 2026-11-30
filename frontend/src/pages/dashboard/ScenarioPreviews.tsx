import { useState, type ReactNode } from 'react'

const previews = [
  { title: 'Un Café, por Favor', description: 'Order your morning coffee, choose a pastry, and ask for the bill.', level: 'Beginner', duration: '5 min', setting: 'At the café', category: 'Food & drink', color: 'peach' },
  { title: 'A Morning at the Market', description: 'Meet a local vendor, ask about fresh produce, and find out the price.', level: 'Beginner', duration: '6 min', setting: 'At the market', category: 'Out & about', color: 'mint' },
  { title: 'Your Room Is Ready', description: 'Check in, confirm your reservation, and ask for a local recommendation.', level: 'Intermediate', duration: '8 min', setting: 'At the hotel', category: 'Travel', color: 'lavender' },
  { title: 'Which Way to Madrid?', description: 'Find your platform, check departure times, and get the right ticket.', level: 'Beginner', duration: '5 min', setting: 'At the station', category: 'Travel', color: 'blue' },
  { title: 'One More Tapa', description: 'Join friends for dinner, share stories, and keep the conversation going.', level: 'Intermediate', duration: '10 min', setting: 'Dinner with friends', category: 'Food & drink', color: 'yellow' },
]

type Preview = typeof previews[number]

function ScenarioCard({ scenario }: { scenario: Preview }) {
  const index = previews.indexOf(scenario)
  return <article className={`scenario-preview-card scenario-preview-${scenario.color}`}>
    <img src={`/images/scenario-${index + 1}.png`} alt={scenario.setting} className="scenario-preview-image" width="1024" height="512" />
    <div className="scenario-preview-body">
      <h3>{scenario.title}</h3>
      <p className="scenario-preview-description">{scenario.description}</p>
      <div className="scenario-preview-meta"><span>{scenario.level}</span><span>{scenario.duration}</span></div>
    </div>
  </article>
}

export function ScenarioPreviews({ quest, practiceLoop }: { quest: ReactNode; practiceLoop: ReactNode }) {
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
    <div className="scenario-preview-grid">{visible.slice(0, 4).map(scenario => <ScenarioCard key={scenario.title} scenario={scenario} />)}</div>
    <div className="dash-quest-section">{quest}</div>
    <div className={`figma-bottom-grid ${visible.length < 5 ? 'dash-bottom-single' : 'figma-bottom-two'}`}>
      {visible.slice(4).map(scenario => <ScenarioCard key={scenario.title} scenario={scenario} />)}
      {practiceLoop}
    </div>
  </section>
}
