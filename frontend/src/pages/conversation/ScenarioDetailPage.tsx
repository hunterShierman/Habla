import { scenarioTitle } from '@/lib/scenarioTitle'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button, buttonVariants } from '@/components/ui/button'
import { MOCK_MODE, supabase } from '@/lib/supabase'
import { MOCK_SCENARIOS } from '@/lib/mockData'
import { CAFE_SCENARIO_ID } from '@/lib/liveSessions'
import type { Scenario } from '@/types'
import './ScenarioDetailPage.css'

interface Attempt {
  id: string
  status: string
  started_at: string
  duration_seconds: number | null
  session_feedback: { result: { overall_score: number | null } | null } | null
}

/** Present a scenario and the current learner's past sessions before starting audio. */
export function ScenarioDetailPage() {
  const { id } = useParams()
  const [scenario, setScenario] = useState<Scenario>()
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
          supabase.from('scenarios').select('*').eq('id', id!).eq('is_active', true)
            .abortSignal(controller.signal).maybeSingle(),
          supabase.from('sessions')
            .select('id,status,started_at,duration_seconds,session_feedback(result)')
            .eq('scenario_id', id!).eq('user_id', auth.session.user.id)
            .not('ended_at', 'is', null)
            .order('started_at', { ascending: false }).order('id', { ascending: false })
            .limit(limit + 1).abortSignal(controller.signal),
        ])
        if (scene.error || history.error) throw new Error('Could not load this scenario and its history. Try again.')
        if (controller.signal.aborted) return
        setScenario(scene.data ?? undefined)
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

  const cafe = id === CAFE_SCENARIO_ID
  const available = MOCK_MODE || cafe
  const completed = attempts.some(attempt => attempt.status === 'completed')

  return <div className="scenario-detail">
    <Link to="/dashboard" className="scenario-detail-back">Back to practice</Link>
    {loading && <p role="status">Loading scenario…</p>}
    {error && <div role="alert"><p>{error}</p><Button onClick={() => setRetry(value => value + 1)}>Try again</Button></div>}
    {!loading && !error && !scenario && <h1>Scenario unavailable</h1>}
    {scenario && !error && <>
      <section className="scenario-detail-intro">
        {cafe && <img src={`${import.meta.env.BASE_URL}scenario%20backgrounds/cafe%20background.jpg`} alt="The neighborhood café where your conversation takes place" />}
        <div className="scenario-detail-brief">
          <p className="scenario-detail-meta">{cafe ? 'Madrid, Spain · B1 · About 5 minutes' : `${scenario.difficulty} · About 5 minutes`}</p>
          <h1>{scenarioTitle(scenario.title)}</h1>
          <p>{cafe ? 'Step into a neighborhood café and chat with a friendly waiter. Order something you like and let the conversation unfold.' : scenario.setting}</p>
          {available
            ? <Link className={buttonVariants({ size: 'lg' })} to={`/scenarios/${id}/live`}>{completed ? 'Practice again' : 'Start conversation'}</Link>
            : <p>Live practice for this scenario is coming soon.</p>}
        </div>
      </section>
      <section className="scenario-detail-history" aria-labelledby="attempts-heading">
        <h2 id="attempts-heading">Previous attempts</h2>
        {attempts.length === 0 && !loading && <p>Your conversations and feedback will appear here after you practice.</p>}
        <ul>
          {attempts.map(attempt => {
            const result = attempt.session_feedback?.result
            return <li key={attempt.id}>
              <div>
                <time dateTime={attempt.started_at}>{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(attempt.started_at))}</time>
                <p>{attempt.status === 'completed' ? 'Completed' : 'Ended early'}{attempt.duration_seconds !== null && ` · ${Math.floor(attempt.duration_seconds / 60)}m ${attempt.duration_seconds % 60}s`}</p>
              </div>
              <span>{result ? result.overall_score === null ? 'Not enough evidence for a score' : `${result.overall_score} / 100` : 'Feedback not generated yet'}</span>
              <Link className={buttonVariants({ variant: 'outline' })} to={`/sessions/${attempt.id}`}>View feedback</Link>
            </li>
          })}
        </ul>
        {hasMore && <Button variant="outline" disabled={loading} onClick={() => setLimit(value => value + 20)}>Show older attempts</Button>}
      </section>
    </>}
  </div>
}
