import type { CSSProperties } from 'react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { MOCK_MODE } from '@/lib/supabase'
import type { WeeklyPracticeSummary } from '@/lib/weeklyPractice'

const DAY_MS = 86_400_000
const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: 'UTC' })
const fullDate = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' })
const dateRange = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })
const minuteCount = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 })
const overview = 'dash-week-content'

function WeeklyGoal({ this_week_seconds: seconds, last_week_seconds: previousSeconds, goal_seconds: goalSeconds }: WeeklyPracticeSummary) {
  const minutes = seconds / 60
  const goalMinutes = goalSeconds / 60
  const remaining = Math.ceil(goalMinutes - minutes)
  const change = Math.round((seconds - previousSeconds) / 6) / 10
  const pct = Math.min(seconds / goalSeconds, 1) * 100
  const message = remaining <= 0 ? 'You reached your weekly goal.'
    : remaining <= 5 ? 'So close. One quick chat could get you to your goal.'
    : `${remaining} min to reach your weekly goal.`

  return <div className="flex items-center gap-[clamp(12px,2vw,24px)]">
    <div className="dash-week-ring relative isolate grid aspect-square w-[clamp(78px,9vw,104px)] shrink-0 content-center justify-items-center rounded-full" style={{ '--week-progress': `${pct}%` } as CSSProperties}
      role="img" aria-label={`${minuteCount.format(minutes)} of ${goalMinutes} practice minutes`}>
      <strong className="font-heading text-[clamp(30px,3.4vw,40px)] leading-none font-[650] tabular-nums">{minuteCount.format(minutes)}</strong>
      <span className="text-[13px] text-(--dash-muted)">of {goalMinutes} min</span>
    </div>
    <div className="grid justify-items-start gap-2">
      <h3 className="text-[clamp(19px,2vw,23px)] leading-[1.25] font-bold">{message}</h3>
      {change !== 0 && <p className="text-[14px] text-(--dash-muted)" data-positive={change > 0}>{change > 0 ? '+' : '−'}{minuteCount.format(Math.abs(change))} min vs last week</p>}
    </div>
  </div>
}

function WeeklyChart({ days, today, current_streak: current, best_streak: best }: WeeklyPracticeSummary) {
  const maxSeconds = Math.max(60, ...days.map(day => day.practice_seconds))
  const yesterday = Date.parse(today) - DAY_MS

  return <div className="dash-week-chart">
    <div className="mb-2 flex flex-wrap items-center justify-end gap-x-2.5 gap-y-1.5">
      {best > 0 && <span className="text-[.72rem] text-(--dash-muted)">Best: {best} {best === 1 ? 'day' : 'days'}</span>}
      <strong className="rounded-full bg-(--dash-chip) px-3 py-1 text-[12px]">{current > 0 ? `${current}-day streak` : 'No active streak'}</strong>
    </div>
    <ul className="dash-week-days grid grid-cols-7 gap-[clamp(3px,.85vw,10px)]" aria-label="Practice activity by day">
      {days.map(({ date, scenario_count: count, practice_seconds: seconds }) => {
        const isToday = date === today
        const state = count > 0 ? 'practiced' : date > today ? 'future' : 'empty'
        const detail = count > 0 ? `${minuteCount.format(seconds / 60)} min`
          : state === 'future' ? 'Up next' : isToday ? 'No practice yet' : 'Rest day'
        const timestamp = Date.parse(date)
        return <li className="group min-w-0 text-center" key={date} aria-current={isToday ? 'date' : undefined}>
          <div className="mb-1.5 flex h-[52px] items-end" aria-hidden="true">
            <div className="dash-week-bar h-2 w-full rounded-[10px] bg-(--week-paper-edge) group-aria-[current=date]:outline-2 group-aria-[current=date]:outline-offset-1 group-aria-[current=date]:outline-(--dash-orange-edge)" data-state={state} data-recent={timestamp >= yesterday}
              style={{ '--day-height': `${(seconds / maxSeconds) * 100}%` } as CSSProperties} />
          </div>
          <span className="block text-[clamp(.67rem,1.4vw,.94rem)] font-bold wrap-anywhere" aria-hidden="true">{isToday ? 'Today' : weekday.format(timestamp)}</span>
          <span className="sr-only">{fullDate.format(timestamp)}: </span>
          <span className="block text-[clamp(.62rem,1.2vw,.8rem)] wrap-anywhere text-(--dash-muted)">{detail}</span>
        </li>
      })}
    </ul>
  </div>
}

export function WeeklyPractice({ summary, failed, retry }: {
  summary?: WeeklyPracticeSummary
  failed: boolean
  retry: () => void
}) {
  return <section className="dash-week dash-panel" aria-labelledby="activity-heading">
    <div className="flex items-baseline justify-between gap-4 [@media(max-width:700px)]:flex-wrap [@media(max-width:700px)]:gap-[5px]">
      <h2 className="text-[25px] leading-tight" id="activity-heading">This Week</h2>
      {summary && <span className="text-[12px] whitespace-nowrap text-(--dash-muted)">{dateRange.formatRange(Date.parse(summary.days[0].date), Date.parse(summary.days[6].date))}</span>}
    </div>
    {summary ? <div className={overview}>
      <WeeklyGoal {...summary} />
      <WeeklyChart {...summary} />
    </div> : <div className={overview}>
      {MOCK_MODE ? <p className="text-[12px] leading-[1.6] text-(--dash-muted)">Sign in to see your practice history.</p>
        : failed ? <>
          <p role="alert">Could not load your weekly practice.</p>
          <Button variant="outline" onClick={retry}>Try again</Button>
        </> : <div role="status"><span className="sr-only">Loading weekly practice</span><Skeleton className="h-24 w-full" /></div>}
    </div>}
  </section>
}
