import { Link } from 'react-router-dom'
import type { Profile, Scenario, Session } from '@/types'

const XP_PER_LEVEL = 200
const WEEKLY_GOAL_MINUTES = 30

export function LevelProgress({ profile }: { profile: Profile }) {
  const xp = Math.max(0, profile.total_xp)
  const level = Math.floor(xp / XP_PER_LEVEL) + 1
  const progress = xp % XP_PER_LEVEL
  return (
    <section className="dash-level" aria-labelledby="level-heading">
      <div className="dash-panel-heading"><h2 id="level-heading">Your Learning Level</h2><span>{xp} total XP</span></div>
      <div className="dash-cefr-level"><strong>{profile.cefr_level}</strong><span>Current Spanish level</span></div>
      <div className="dash-cefr-scale" aria-label="CEFR levels">
        {(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const).map(cefr => <span key={cefr} aria-current={profile.cefr_level === cefr ? 'step' : undefined}>{cefr}</span>)}
      </div>

      <div className="dash-level-label"><strong>Level {level}</strong><span>{progress} / {XP_PER_LEVEL} XP</span></div>
      <progress value={progress} max={XP_PER_LEVEL} aria-label="XP toward next level" />
      <span>{XP_PER_LEVEL - progress} XP to level {level + 1}</span>
    </section>
  )
}

export function PracticeActivity({ sessions, loading, failed }: { sessions: Session[]; loading: boolean; failed: boolean }) {
  const now = new Date()
  const weekStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  weekStart.setDate(weekStart.getDate() - (weekStart.getDay() + 6) % 7)
  const days = Array.from({ length: 7 }, (_, index) => {
    const start = new Date(weekStart)
    start.setDate(start.getDate() + index)
    const end = new Date(start)
    end.setDate(end.getDate() + 1)
    const seconds = sessions.reduce((total, session) => {
      const date = new Date(session.started_at)
      return date >= start && date < end && session.status !== 'active'
        ? total + Math.max(0, session.duration_seconds ?? 0) : total
    }, 0)
    return { date: start, minutes: seconds / 60 }
  })
  const minutes = days.reduce((total, day) => total + day.minutes, 0)
  const scale = Math.max(10, ...days.map(day => day.minutes))
  return (
    <section className="dash-activity" aria-labelledby="activity-heading" aria-busy={loading}>
      <div className="dash-panel-heading"><h2 id="activity-heading">Practice Activity</h2><span>This week</span></div>
      {failed ? <p role="status">Practice Activity could not be loaded. Refresh to try again.</p> : loading ? <p role="status">Loading your activity...</p> : <>
        <p className="dash-activity-total"><strong>{Math.round(minutes * 10) / 10}</strong> / {WEEKLY_GOAL_MINUTES} min weekly goal</p>
        <div className="dash-activity-chart" aria-label="Daily practice minutes">
          {days.map(day => {
            const label = day.date.toLocaleDateString(undefined, { weekday: 'short' })
            const value = Math.round(day.minutes * 10) / 10
            return <div className="dash-activity-day" key={label}>
              <span className="dash-activity-value">{value}</span>
              <div className="dash-activity-track"><div className={day.date.toDateString() === now.toDateString() ? 'dash-activity-bar is-today' : 'dash-activity-bar'} style={{ height: `${day.minutes / scale * 100}%` }} /></div>
              <span>{label}</span>
            </div>
          })}
        </div>
        <progress value={Math.min(minutes, WEEKLY_GOAL_MINUTES)} max={WEEKLY_GOAL_MINUTES} aria-label="Weekly practice goal" />
        <p className="dash-panel-caption">{minutes >= WEEKLY_GOAL_MINUTES ? 'Weekly goal reached. Keep the conversation going!' : minutes === 0 ? 'Your first conversation starts this week\'s progress.' : `${Math.ceil(WEEKLY_GOAL_MINUTES - minutes)} more minutes to your weekly goal.`}</p>
      </>}
    </section>
  )
}

export function ActiveQuest({ scenarios, completedIds, loading, failed }: { scenarios: Scenario[]; completedIds: Set<string>; loading: boolean; failed: boolean }) {
  const stops = [...scenarios].sort((a, b) => a.title.localeCompare(b.title)).slice(0, 3)
  const completed = stops.filter(stop => completedIds.has(stop.id)).length
  const next = stops.find(stop => !completedIds.has(stop.id))
  return <section className="dash-quest" aria-labelledby="quest-heading" aria-busy={loading}>
    <div className="dash-panel-heading"><h2 id="quest-heading">Your Conversation Quest</h2><span>{completed} / {stops.length} complete</span></div>
    <p>Build your everyday Spanish, one conversation at a time.</p>
    {loading ? <p role="status">Loading your quest...</p> : failed ? <p role="status">Quest progress could not be loaded. Refresh to try again.</p> : stops.length === 0 ? <p>New conversation quests will appear when scenarios are available.</p> : <>
      <progress value={completed} max={stops.length} aria-label="Quest conversations completed" />
      <ol className="dash-quest-stops">{stops.map((stop, index) => <li key={stop.id} className={completedIds.has(stop.id) ? 'is-complete' : ''}><span aria-label={completedIds.has(stop.id) ? 'Completed' : `Step ${index + 1}`}>{completedIds.has(stop.id) ? '\u2713' : index + 1}</span>{stop.title}</li>)}</ol>
      {next ? <div><p className="dash-panel-caption">Next conversation: {next.title}</p><Link className="dash-btn" to={`/scenarios/${next.id}`}>Continue quest</Link></div> : <p className="dash-quest-success">Quest complete! You practiced every conversation.</p>}
    </>}
  </section>
}


// Temporary static preview while the daily quest design is being refined.
export function DailyQuest() {
  return (
    <section className="dash-daily-quest" aria-labelledby="daily-quest-heading">
      <div className="dash-panel-heading">
        <h2 id="daily-quest-heading">Daily Quest</h2>
        <span className="dash-daily-reward">100 XP reward</span>
      </div>
      <div className="dash-daily-content">
        <img src="/images/scenario-1.png" alt="A barista serving coffee in a sunny Spanish cafe" width="1024" height="512" />
        <div className="dash-daily-details">
          <span className="dash-daily-status">Your conversation for today</span>
          <h3>Un Café, por Favor</h3>
          <p>Step into a neighborhood café. Order breakfast, ask about the menu, and chat with your barista.</p>
          <div className="dash-daily-objective">
            <strong>Your objective</strong>
            <span>Order your breakfast and ask two follow-up questions in Spanish.</span>
          </div>
          <p className="dash-daily-meta">B2 &middot; About 5 minutes</p>
          <button type="button" className="dash-btn" disabled title="Available when daily quests launch">Start Daily Quest</button>
        </div>
      </div>
    </section>
  )
}
