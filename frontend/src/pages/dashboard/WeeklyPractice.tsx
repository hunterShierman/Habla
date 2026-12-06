import { useEffect, useState } from 'react'
import type { CSSProperties } from 'react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { MOCK_MODE } from '@/lib/supabase'
import { requestWeeklyPractice } from '@/lib/weeklyPractice'
import type { WeeklyPracticeSummary } from '@/lib/weeklyPractice'
import { useAuthStore } from '@/store/authStore'

const DAY_MS = 86_400_000
const weekday = new Intl.DateTimeFormat(undefined, { weekday: 'short', timeZone: 'UTC' })
const fullDate = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric', timeZone: 'UTC' })
const dateRange = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' })
const minuteCount = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 })

function WeeklyGoal({ this_week_seconds: seconds, last_week_seconds: previousSeconds, goal_seconds: goalSeconds }: WeeklyPracticeSummary) {
  const minutes = seconds / 60
  const goalMinutes = goalSeconds / 60
  const remaining = Math.ceil(goalMinutes - minutes)
  const change = Math.round((seconds - previousSeconds) / 6) / 10
  const pct = Math.min(seconds / goalSeconds, 1) * 100
  const message = remaining <= 0 ? 'You reached your weekly goal.'
    : remaining <= 5 ? 'So close. One quick chat could get you to your goal.'
    : `${remaining} min to reach your weekly goal.`

  return <div className="dash-week-goal">
    <div className="dash-week-ring" style={{ '--week-progress': `${pct}%` } as CSSProperties}
      role="img" aria-label={`${minuteCount.format(minutes)} of ${goalMinutes} practice minutes`}>
      <strong>{minuteCount.format(minutes)}</strong>
      <span>of {goalMinutes} min</span>
    </div>
    <div className="dash-week-goal-copy">
      <h3>{message}</h3>
      {change !== 0 && <p data-positive={change > 0}>{change > 0 ? '+' : '−'}{minuteCount.format(Math.abs(change))} min vs last week</p>}
    </div>
  </div>
}

function WeeklyChart({ days, today, current_streak: current, best_streak: best }: WeeklyPracticeSummary) {
  const maxSeconds = Math.max(60, ...days.map(day => day.practice_seconds))
  const yesterday = Date.parse(today) - DAY_MS

  return <div className="dash-week-chart">
    <div className="dash-week-streak">
      {best > 0 && <span>Best: {best} {best === 1 ? 'day' : 'days'}</span>}
      <strong>{current > 0 ? `${current}-day streak` : 'No active streak'}</strong>
    </div>
    <ul className="dash-week-days" aria-label="Practice activity by day">
      {days.map(({ date, scenario_count: count, practice_seconds: seconds }) => {
        const isToday = date === today
        const state = count > 0 ? 'practiced' : date > today ? 'future' : 'empty'
        const detail = count > 0 ? `${minuteCount.format(seconds / 60)} min${count > 1 ? ` · ${count} chats` : ''}`
          : state === 'future' ? 'Up next' : isToday ? 'No practice yet' : 'Rest day'
        const timestamp = Date.parse(date)
        return <li key={date} aria-current={isToday ? 'date' : undefined}>
          <div className="dash-week-track" aria-hidden="true">
            <div className="dash-week-bar" data-state={state} data-recent={timestamp >= yesterday}
              style={{ '--day-height': `${(seconds / maxSeconds) * 100}%` } as CSSProperties} />
          </div>
          <span className="dash-week-day-label" aria-hidden="true">{isToday ? 'Today' : weekday.format(timestamp)}</span>
          <span className="sr-only">{fullDate.format(timestamp)}: </span>
          <span className="dash-week-day-detail">{detail}</span>
        </li>
      })}
    </ul>
  </div>
}

export function WeeklyPractice() {
  const [summary, setSummary] = useState<WeeklyPracticeSummary>()
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    if (MOCK_MODE) return
    const controller = new AbortController()
    const profile = useAuthStore.getState().profile
    requestWeeklyPractice(!profile?.time_zone, controller.signal).then(result => {
      if (controller.signal.aborted) return
      const { profile: current, setProfile } = useAuthStore.getState()
      if (current && current.id === profile?.id && !current.time_zone) {
        setProfile({ ...current, time_zone: result.time_zone })
      }
      setSummary(result)
    }).catch(() => {
      if (!controller.signal.aborted) setFailed(true)
    })
    return () => controller.abort()
  }, [attempt])

  return <section className="dash-activity dash-week" aria-labelledby="activity-heading">
    <div className="dash-panel-heading">
      <h2 id="activity-heading">This Week</h2>
      {summary && <span>{dateRange.formatRange(Date.parse(summary.days[0].date), Date.parse(summary.days[6].date))}</span>}
    </div>
    {summary ? <div className="dash-week-overview">
      <WeeklyGoal {...summary} />
      <WeeklyChart {...summary} />
    </div> : <div className="dash-week-overview">
      {MOCK_MODE ? <p className="dash-panel-caption">Sign in to see your practice history.</p>
        : failed ? <>
          <p role="alert">Could not load your weekly practice.</p>
          <Button variant="outline" onClick={() => { setFailed(false); setAttempt(value => value + 1) }}>Try again</Button>
        </> : <div role="status"><span className="sr-only">Loading weekly practice</span><Skeleton className="h-24 w-full" /></div>}
    </div>}
  </section>
}
