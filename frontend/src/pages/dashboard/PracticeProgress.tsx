import { Link } from 'react-router-dom'
import { scenarioAsset } from '@/lib/liveSessions'
import type { LiveScenario } from '@/lib/liveSessions'
import { scenarioTitle } from '@/lib/scenarioTitle'
import { getPracticeLevel } from '@/lib/practiceLevel'
import type { Profile } from '@/types'

export function LevelProgress({ profile }: { profile: Profile }) {
  const xp = Math.max(0, profile.total_xp)
  const { level, progress, threshold } = getPracticeLevel(xp)
  return (
    <section className="dash-level" aria-labelledby="level-heading">
      <div className="dash-panel-heading"><h2 id="level-heading">Practice level</h2><span>{xp} total XP</span></div>
      <div className="dash-cefr-level"><strong>{profile.cefr_level}</strong><span>Current Spanish level</span></div>
      <div className="dash-cefr-scale" aria-label="CEFR levels">
        {(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const).map(cefr => <span key={cefr} aria-current={profile.cefr_level === cefr ? 'step' : undefined}>{cefr}</span>)}
      </div>

      <div className="dash-level-label"><strong>Level {level}</strong><span>{progress} / {threshold} XP</span></div>
      <progress value={progress} max={threshold} aria-label="XP toward next level" />
      <span>{threshold - progress} XP to level {level + 1}</span>
    </section>
  )
}

export function TodaysStop({ scenario }: { scenario: LiveScenario }) {
  return (
    <section className="dash-daily-quest" aria-labelledby="todays-stop-heading">
      <div className="dash-panel-heading">
        <h2 id="todays-stop-heading">Today’s Stop</h2>
      </div>
      <div className="dash-daily-content">
        <img src={scenarioAsset(scenario.card_image)} alt="" width="1024" height="512" />
        <div className="dash-daily-details">
          <h3>{scenarioTitle(scenario.title)}</h3>
          <div className="dash-daily-objective">
            <span>{scenario.description}</span>
          </div>
          <p className="dash-daily-meta">{scenario.cefr_level} &middot; {scenario.estimated_minutes} minutes</p>
          <Link className="dash-btn" to={`/scenarios/${scenario.id}`}>Start conversation</Link>
        </div>
      </div>
    </section>
  )
}
