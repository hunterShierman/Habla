import { Link } from 'react-router-dom'
import { scenarioAsset } from '@/lib/liveSessions'
import type { LiveScenario } from '@/lib/liveSessions'
import { scenarioTitle } from '@/lib/scenarioTitle'
import { getPracticeLevel } from '@/lib/practiceLevel'
import type { Profile } from '@/types'

const panel = 'min-w-0 rounded-[18px] border border-border bg-white p-6'
const panelTitle = 'text-[29px] leading-[1.2]'

export function LevelProgress({ profile }: { profile: Profile }) {
  const xp = Math.max(0, profile.total_xp)
  const { level, progress, threshold } = getPracticeLevel(xp)
  return (
    <section className={`${panel} flex w-full flex-col`} aria-labelledby="level-heading">
      <div className="flex items-baseline justify-between gap-4 border-b border-border pb-2.5 [@media(max-width:700px)]:flex-wrap [@media(max-width:700px)]:gap-[5px]">
        <h2 className={panelTitle} id="level-heading">Practice level</h2>
        <span className="text-[11px] whitespace-nowrap text-(--dash-muted)">{xp} total XP</span>
      </div>
      <div className="mt-5 mb-4 flex items-baseline gap-4">
        <strong className="text-[48px] leading-none font-semibold tracking-[-2px] text-(--atlas-petrol)">{profile.cefr_level}</strong>
        <span className="text-[13px] text-(--dash-muted)">Current Spanish level</span>
      </div>
      <div className="mb-6 flex gap-1.5" aria-label="CEFR levels">
        {(['A1', 'A2', 'B1', 'B2', 'C1', 'C2'] as const).map(cefr => <span
          key={cefr} aria-current={profile.cefr_level === cefr ? 'step' : undefined}
          className="flex-1 rounded-lg bg-accent px-1 py-[9px] text-center text-[12px] text-(--dash-muted) aria-[current=step]:bg-(--atlas-petrol) aria-[current=step]:font-semibold aria-[current=step]:text-white"
        >{cefr}</span>)}
      </div>

      <div className="mt-auto flex items-baseline justify-between gap-4">
        <strong className="text-[14px]">Level {level}</strong>
        <span className="text-[11px] text-(--dash-muted)">{progress} / {threshold} XP</span>
      </div>
      <progress className="dash-level-progress my-2.5 block h-[7px] w-full overflow-hidden rounded-full border-0 bg-accent accent-(--atlas-petrol)" value={progress} max={threshold} aria-label="XP toward next level" />
      <span className="text-[11px] text-(--dash-muted)">{threshold - progress} XP to level {level + 1}</span>
    </section>
  )
}

export function TodaysStop({ scenario }: { scenario: LiveScenario }) {
  return (
    <section className={panel} aria-labelledby="todays-stop-heading">
      <h2 className={panelTitle} id="todays-stop-heading">Today’s Stop</h2>
      <div className="mt-5 grid grid-cols-1 gap-[22px] [@media(450px<width<=700px)]:grid-cols-[minmax(0,.8fr)_minmax(0,1.2fr)] [@media(width>1000px)]:grid-cols-[minmax(0,.9fr)_minmax(0,1.1fr)]">
        <img
          className="h-full min-h-0 w-full rounded-xl object-cover [@media(max-width:450px)]:h-[160px] [@media(700px<width<=1000px)]:h-[150px] [@media(width>1000px)]:min-h-[250px]"
          src={scenarioAsset(scenario.card_image)} alt="" width="1024" height="512"
        />
        <div className="min-w-0">
          <h3 className="mb-1.5 text-[30px] leading-[1.1]">{scenarioTitle(scenario.title)}</h3>
          <p className="mt-3.5 text-[12px] leading-[1.6] text-(--dash-muted)">{scenario.description}</p>
          <p className="my-3.5 text-[12px] leading-[1.6] text-(--dash-muted) capitalize">{scenario.cefr_level} &middot; {scenario.estimated_minutes} minutes</p>
          <Link className="dash-btn inline-flex items-center justify-center rounded-full bg-(--atlas-petrol) px-[18px] py-3 text-[12px] leading-none font-semibold text-white no-underline" to={`/scenarios/${scenario.id}`}>Start conversation</Link>
        </div>
      </div>
    </section>
  )
}
