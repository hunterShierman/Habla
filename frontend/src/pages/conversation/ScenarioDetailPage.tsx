import { scenarioTitle } from '@/lib/scenarioTitle'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { ButtonLink } from '@/components/ui/button-link'
import { Skeleton } from '@/components/ui/skeleton'
import { MOCK_MODE, supabase } from '@/lib/supabase'
import { MOCK_SCENARIOS } from '@/lib/mockData'
import { listLiveScenarios, scenarioAsset } from '@/lib/liveSessions'
import type { LiveScenario } from '@/lib/liveSessions'
import { useTrialBalance } from '@/lib/useTrialBalance'
import { GUEST_MODE, guestHistory } from '@/lib/guest'
import type { Scenario } from '@/types'
import './ScenarioDetailPage.css'

const attemptDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

interface Attempt {
  id: string
  status: string
  started_at: string
  duration_seconds: number | null
  session_feedback: { result: { overall_score: number | null } | null } | null
}

/** Present a scenario and the current learner's past sessions before starting audio. */
export function ScenarioDetailPage() {
  const trial = useTrialBalance()
  const { id } = useParams()
  const [scenario, setScenario] = useState<Scenario | LiveScenario>()
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [limit, setLimit] = useState(20)
  const [retry, setRetry] = useState(0)
  const [hasMore, setHasMore] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    async function load() {
      if (GUEST_MODE) {
        try {
          const scenes = await listLiveScenarios(controller.signal)
          if (controller.signal.aborted) return
          setScenario(scenes.find(item => item.id === id))
          setAttempts(guestHistory().filter(item => item.scenario_id === id && item.ended_at)
            .map(item => ({ ...item, session_feedback: item.feedback ? { result: item.feedback } : null })))
        } catch (failure) {
          if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Could not load this scenario.')
        } finally {
          if (!controller.signal.aborted) setLoading(false)
        }
        return
      }
      if (MOCK_MODE) {
        setScenario(MOCK_SCENARIOS.find(item => item.id === id))
        setAttempts([])
        setLoading(false)
        return
      }
      try {
        const { data: auth } = await supabase.auth.getSession()
        if (!auth.session) throw new Error('Sign in again to view this scenario.')
        const [scene, history] = await Promise.all([
          listLiveScenarios(controller.signal),
          supabase.from('sessions')
            .select('id,status,started_at,duration_seconds,session_feedback(result)')
            .eq('scenario_id', id!).eq('user_id', auth.session.user.id)
            .not('ended_at', 'is', null)
            .order('started_at', { ascending: false }).order('id', { ascending: false })
            .limit(limit + 1).abortSignal(controller.signal),
        ])
        if (history.error) throw new Error('Could not load this scenario and its history. Try again.')
        if (controller.signal.aborted) return
        setScenario(scene.find(item => item.id === id))
        // The unique session_id foreign key makes feedback a one-to-one relation.
        const rows = history.data as unknown as Attempt[]
        setAttempts(rows.slice(0, limit))
        setHasMore(rows.length > limit)
      } catch (failure) {
        if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : 'Could not load this scenario.')
      } finally {
        if (!controller.signal.aborted) setLoading(false)
      }
    }
    void load()
    return () => controller.abort()
  }, [id, limit, retry])

  const live = scenario && 'background' in scenario ? scenario : undefined
  const completed = attempts.some(attempt => attempt.status === 'completed')

  const metadata = live
    ? [live.city, live.cefr_level, live.estimated_minutes + ' min']
    : scenario && 'difficulty' in scenario ? [scenarioTitle(scenario.difficulty), 'About 5 min'] : []
  const artwork = live && (live.background || live.card_image)

  return (
    <div className="scenario-detail">
      <Link to="/dashboard" className="scenario-back">← Back to Practice</Link>
      {loading && !scenario && <Skeleton className="h-72 rounded-[24px]" role="status" aria-label="Loading scenario" />}
      {error && (
        <div className="dash-panel scenario-state" role="alert">
          <p>{error}</p>
          <Button variant="outline" onClick={() => setRetry(value => value + 1)}>Try again</Button>
        </div>
      )}
      {!loading && !error && !scenario && <h1 className="dash-greeting">Scenario Unavailable</h1>}
      {scenario && !error && <>
        <section className="dash-panel scenario-hero" data-artwork={Boolean(artwork)} aria-labelledby="scenario-title">
          <div className="scenario-brief">
            <ul className="scenario-meta" aria-label="Scenario details">
              {metadata.map(detail => <li key={detail}>{detail}</li>)}
            </ul>
            <h1 id="scenario-title">{scenarioTitle(scenario.title)}</h1>
            <p>{live?.introduction ?? ('setting' in scenario ? scenario.setting : scenario.description)}</p>
            {!trial.exhausted && <Link className="dash-featured-action scenario-start" to={`/scenarios/${id}/live`}>
              {completed ? 'Practice again' : 'Start conversation'}
            </Link>}
            {trial.label && <p className="scenario-muted" role="status">{trial.label}</p>}
          </div>
          {artwork && <img className="scenario-artwork" src={scenarioAsset(artwork)} alt="" />}
        </section>

        <section className="dash-panel scenario-history" aria-labelledby="attempts-heading" aria-busy={loading}>
          <h2 id="attempts-heading" className="dash-section-heading">Previous Attempts</h2>
          {attempts.length === 0 && !loading && (
            <p className="scenario-muted">Your conversations and feedback will appear here after you practice.</p>
          )}
          {attempts.length > 0 && (
            <ul className="scenario-attempts">
              {attempts.map(attempt => {
                const endedEarly = attempt.status === 'abandoned'
                const result = attempt.session_feedback?.result
                const date = attemptDate.format(new Date(attempt.started_at))
                return (
                  <li className="scenario-attempt" key={attempt.id}>
                    <div className="scenario-attempt-details">
                      <time dateTime={attempt.started_at}>{date}</time>
                      <div>
                        <span className="scenario-status" data-completed={attempt.status === 'completed'}>
                          {attempt.status === 'completed' ? 'Completed' : 'Ended early'}
                        </span>
                        {attempt.duration_seconds !== null && (
                          <span className="scenario-muted">{Math.floor(attempt.duration_seconds / 60)}m {attempt.duration_seconds % 60}s</span>
                        )}
                      </div>
                    </div>
                    <div className="scenario-attempt-feedback">
                      {endedEarly ? <span className="scenario-muted">Feedback unavailable</span> : <>
                        <span className="scenario-muted">
                          {result ? result.overall_score === null ? 'Not enough evidence for a score' : `${result.overall_score} / 100` : 'Feedback not generated yet'}
                        </span>
                        <ButtonLink variant="outline" className="scenario-feedback" to={`/sessions/${attempt.id}`} aria-label={`View feedback for ${date}`}>
                          View feedback
                        </ButtonLink>
                      </>}
                    </div>
                  </li>
                )
              })}
            </ul>
          )}
          {hasMore && (
            <Button className="scenario-feedback" variant="outline" disabled={loading} onClick={() => setLimit(value => value + 20)}>
              {loading ? 'Loading attempts…' : 'Show older attempts'}
            </Button>
          )}
        </section>
      </>}
    </div>
  )
}
