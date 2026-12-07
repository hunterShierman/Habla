import { scenarioTitle } from '@/lib/scenarioTitle'
import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button, buttonVariants } from '@/components/ui/button'
import { MOCK_MODE, supabase } from '@/lib/supabase'
import { MOCK_SCENARIOS } from '@/lib/mockData'
import { listLiveScenarios, scenarioAsset } from '@/lib/liveSessions'
import type { LiveScenario } from '@/lib/liveSessions'
import type { Scenario } from '@/types'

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

  return <div className="mx-auto grid max-w-[1040px] gap-7">
    <Link to="/dashboard" className="w-fit text-(--atlas-petrol) underline">Back to practice</Link>
    {loading && <p role="status">Loading scenario…</p>}
    {error && <div role="alert"><p>{error}</p><Button onClick={() => setRetry(value => value + 1)}>Try again</Button></div>}
    {!loading && !error && !scenario && <h1>Scenario unavailable</h1>}
    {scenario && !error && <>
      <section className="grid grid-cols-2 items-center gap-[clamp(24px,4vw,48px)] [@media(max-width:680px)]:grid-cols-1">
        {live && <img className="h-[350px] w-full rounded-[20px] object-cover [@media(max-width:680px)]:h-[220px]" src={scenarioAsset(live.background || live.card_image)} alt="" />}
        <div className="flex flex-col items-start gap-[18px] leading-[1.65]">
          <p className="text-[0.875rem] text-(--atlas-petrol)">{live
            ? `${live.city} · ${live.cefr_level} · ${live.estimated_minutes} min`
            : 'difficulty' in scenario ? `${scenario.difficulty} · About 5 minutes` : null}</p>
          <h1 className="text-[clamp(1.75rem,4vw,2.5rem)] leading-[1.15]">{scenarioTitle(scenario.title)}</h1>
          <p>{'introduction' in scenario ? scenario.introduction : scenario.setting}</p>
          <Link className={buttonVariants({ size: 'lg' })} to={`/scenarios/${id}/live`}>{completed ? 'Practice again' : 'Start conversation'}</Link>
        </div>
      </section>
      <section className="border-t border-(--atlas-paper-edge) pt-7" aria-labelledby="attempts-heading">
        <h2 id="attempts-heading" className="mb-4 text-[1.5rem]">Previous attempts</h2>
        {attempts.length === 0 && !loading && <p>Your conversations and feedback will appear here after you practice.</p>}
        <ul>
          {attempts.map(attempt => {
            const endedEarly = attempt.status === 'abandoned'
            const result = attempt.session_feedback?.result
            return <li className="flex flex-wrap items-center gap-4 border-b border-(--atlas-paper-edge) py-5" key={attempt.id}>
              <div className="min-w-[200px] flex-1">
                <time className="font-semibold" dateTime={attempt.started_at}>{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(attempt.started_at))}</time>
                <p className="text-[0.875rem]">{attempt.status === 'completed' ? 'Completed' : 'Ended early'}{attempt.duration_seconds !== null && ` · ${Math.floor(attempt.duration_seconds / 60)}m ${attempt.duration_seconds % 60}s`}</p>
              </div>
              {endedEarly ? <span className="text-[0.875rem]">Feedback unavailable</span> : <>
                <span className="text-[0.875rem]">{result ? result.overall_score === null ? 'Not enough evidence for a score' : `${result.overall_score} / 100` : 'Feedback not generated yet'}</span>
                <Link className={buttonVariants({ variant: 'outline' })} to={`/sessions/${attempt.id}`}>View feedback</Link>
              </>}
            </li>
          })}
        </ul>
        {hasMore && <Button className="mt-5" variant="outline" disabled={loading} onClick={() => setLimit(value => value + 20)}>Show older attempts</Button>}
      </section>
    </>}
  </div>
}
