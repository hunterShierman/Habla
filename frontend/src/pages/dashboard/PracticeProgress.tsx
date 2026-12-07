import { Link } from 'react-router-dom'
import { scenarioAsset } from '@/lib/liveSessions'
import type { LiveScenario } from '@/lib/liveSessions'
import { scenarioTitle } from '@/lib/scenarioTitle'
import { getPracticeLevel } from '@/lib/practiceLevel'
import type { Profile } from '@/types'

const panelTitle = 'text-[29px] leading-[1.2]'
const practiceRoute = 'M56 150 C130 150, 150 52, 235 58 S335 150, 405 140 S470 70, 504 64'

export function LevelProgress({ profile }: { profile: Profile }) {
  const xp = Math.max(0, profile.total_xp)
  const { level, progress, threshold } = getPracticeLevel(xp)
  const routeProgress = (progress / threshold) * 100
  return (
    <section className="dash-panel dash-level" aria-labelledby="level-heading">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <h2 className={panelTitle} id="level-heading">Practice Level</h2>
        <span className="text-[11px] whitespace-nowrap text-(--dash-muted)">{xp} total XP</span>
      </div>
      <div className="dash-level-map">
        <svg className="dash-level-route" viewBox="0 0 560 220" preserveAspectRatio="none" aria-hidden="true">
          {routeProgress > 0 && (
            <path d={practiceRoute} pathLength={100} strokeWidth={6} strokeDasharray={`${routeProgress} 100`} />
          )}
          <circle cx={56} cy={150} r={7} fill="currentColor" />
          {routeProgress > 0 && (
            <>
              <path d={practiceRoute} pathLength={100} stroke="white" strokeWidth={19} strokeDasharray={`0 ${routeProgress} 0 100`} />
              <path d={practiceRoute} pathLength={100} strokeWidth={13} strokeDasharray={`0 ${routeProgress} 0 100`} />
            </>
          )}
          <g transform="translate(504 64)">
            <path className="dash-level-destination" d="M0 0C-5-8-15-14-15-23a15 12 0 0 1 30 0C15-14 5-8 0 0Z" stroke="white" strokeWidth={2} />
            <circle cy={-23} r={4} fill="white" />
          </g>
        </svg>
        <strong className="dash-level-marker">Level {level}</strong>
        <strong className="dash-level-marker">Level {level + 1}</strong>
      </div>
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <strong className="font-heading text-[23px] leading-tight">{threshold - progress} XP to level {level + 1}</strong>
        <span className="text-[11px] text-(--dash-muted)">{progress} / {threshold} XP</span>
      </div>
      <progress className="dash-level-progress block h-[7px] w-full overflow-hidden rounded-full border-0" value={progress} max={threshold} aria-label="XP toward next level" />
    </section>
  )
}

export function TodaysStop({ scenario }: { scenario: LiveScenario }) {
  return (
    <section className="dash-panel dash-featured" aria-labelledby="todays-stop-heading">
      <img className="dash-featured-image" src={scenarioAsset(scenario.card_image)} alt="" width="1024" height="512" />
      <div className="dash-featured-copy">
        <h2 className="dash-featured-label" id="todays-stop-heading">Today’s Stop</h2>
        <h3 className="text-[clamp(23px,2.5vw,30px)] leading-[1.1]">{scenarioTitle(scenario.title)}</h3>
        <p className="text-[13px] leading-[1.55] text-(--dash-muted)">{scenario.description}</p>
        <p className="dash-featured-meta"><span>{scenario.cefr_level}</span><span>{scenario.estimated_minutes} minutes</span></p>
        <Link className="dash-btn dash-featured-action" to={`/scenarios/${scenario.id}`}>Start conversation</Link>
      </div>
    </section>
  )
}
