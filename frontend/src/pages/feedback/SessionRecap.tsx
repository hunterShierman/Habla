import { scenarioTitle } from '@/lib/scenarioTitle'
import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom'
import { Button, buttonVariants } from '@/components/ui/button'
import { liveRequest } from '@/lib/liveSessions'
import { dimensionLabels, FeedbackRequestError, requestFeedback, requestRecap } from '@/lib/feedback'
import type { CoachingItem, RecapSession, SessionFeedback } from '@/lib/feedback'
import { recapActions, recapHeader, recapLayout, recapPanel } from './recapStyles'
import { ScoringRubric } from './ScoringRubric'
import { PracticeXpReward } from './PracticeXpReward'

const noteComparison = 'grid grid-cols-2 gap-4 [@media(max-width:640px)]:grid-cols-1'
const recapState = recapPanel + ' [&_button]:mt-3'

function Wording({ label, value, tone }: {
  label: string
  value: string
  tone: 'original' | 'practice' | 'positive'
}) {
  const surface = {
    original: 'border-(--dash-edge) bg-(--dash-cloud)',
    practice: 'border-(--dash-edge) bg-(--dash-chip)',
    positive: 'border-[#bee0d0] bg-[#e4f3ec]',
  }[tone]

  return <div className={`rounded-[10px] border px-4 py-3 ${surface}`}>
    <span className="block text-[1rem] font-semibold">{label}</span>
    <p className="text-[clamp(1.2rem,2.5vw,1.5rem)] leading-[1.45] font-medium" lang={tone === 'positive' ? undefined : 'es'}>{value}</p>
  </div>
}

interface Transcript extends RecapSession {
  turns: { id: string; role: 'user' | 'assistant'; content: string; partial: boolean }[]
}

export function SessionRecap({ reward = false }: { reward?: boolean }) {
  const { sessionId } = useParams()
  return sessionId ? <SessionRecapContent key={`${sessionId}:${reward}`} sessionId={sessionId} reward={reward} /> : null
}

function SessionRecapContent({ sessionId, reward }: { sessionId: string; reward: boolean }) {
  const { pathname, state } = useLocation()
  const navigate = useNavigate()
  const [recap, setRecap] = useState<Awaited<ReturnType<typeof requestRecap>>>()
  const [feedback, setFeedback] = useState<SessionFeedback>()
  const [sessionError, setSessionError] = useState('')
  const [feedbackError, setFeedbackError] = useState('')
  const [recapAttempt, setRecapAttempt] = useState(0)
  const [generationAttempt, setGenerationAttempt] = useState(reward || state?.generateFeedback === true ? 1 : 0)
  const [playXpReward] = useState(reward && state?.generateFeedback === true)
  const [transcriptAttempt, setTranscriptAttempt] = useState(0)
  const [turns, setTurns] = useState<Transcript['turns']>()
  const [transcriptError, setTranscriptError] = useState('')

  useEffect(() => {
    if (state?.generateFeedback === true) navigate(pathname, { replace: true, state: null })
  }, [navigate, pathname, state])

  useEffect(() => {
    const controller = new AbortController()
    requestRecap(sessionId, controller.signal).then(result => {
      if (!controller.signal.aborted) setRecap(result)
    }).catch(() => {
      if (!controller.signal.aborted) setSessionError('Could not load this session. Try again.')
    })
    return () => controller.abort()
  }, [sessionId, recapAttempt])

  const savedFeedback = feedback ?? recap?.feedback ?? undefined
  const canGenerate = recap?.can_generate_feedback === true && !savedFeedback
  useEffect(() => {
    if (!canGenerate || generationAttempt === 0) return
    const controller = new AbortController()
    let poll: ReturnType<typeof setTimeout> | undefined
    const started = Date.now()

    async function generate() {
      try {
        const result = await requestFeedback(sessionId, controller.signal)
        if (!controller.signal.aborted) {
          setFeedback(result)
          setRecapAttempt(value => value + 1)
        }
      } catch (error) {
        if (controller.signal.aborted) return
        if (error instanceof FeedbackRequestError && error.status === 409 && Date.now() - started < 120_000) {
          poll = setTimeout(() => void generate(), error.retryAfter * 1000)
          return
        }
        setFeedbackError(error instanceof Error ? error.message : 'Could not generate feedback. Try again.')
      }
    }

    void generate()
    return () => { controller.abort(); clearTimeout(poll) }
  }, [sessionId, canGenerate, generationAttempt])

  useEffect(() => {
    if (transcriptAttempt === 0) return
    const controller = new AbortController()
    liveRequest<Transcript>('/' + sessionId, { signal: controller.signal }).then(result => {
      if (!controller.signal.aborted) setTurns(result.turns)
    }).catch(() => {
      if (!controller.signal.aborted) setTranscriptError('Could not load the transcript. Try again.')
    })
    return () => controller.abort()
  }, [sessionId, transcriptAttempt])

  const generating = canGenerate && generationAttempt > 0 && !feedbackError
  const retryRecap = () => { setSessionError(''); setRecapAttempt(value => value + 1) }
  const onGenerate = canGenerate ? () => { setFeedbackError(''); setGenerationAttempt(value => value + 1) } : undefined
  if (reward) return <XpRewardView
    session={recap}
    feedbackPath={`/sessions/${sessionId}`}
    playXpReward={Boolean(recap?.feedback && (playXpReward || feedback))}
    sessionError={sessionError}
    onRetrySession={retryRecap}
    feedbackError={feedbackError}
    onRetryFeedback={onGenerate}
    generating={!sessionError && (!recap || generating || Boolean(feedback && !recap.feedback))}
  />

  return <RecapView
    session={recap}
    rewardPath={`/sessions/${sessionId}/xp`}
    feedback={savedFeedback}
    sessionError={sessionError}
    feedbackError={feedbackError}
    generating={generating}
    onRetrySession={retryRecap}
    onGenerate={onGenerate}
    turns={turns}
    transcriptError={transcriptError}
    onLoadTranscript={() => { setTranscriptError(''); setTranscriptAttempt(value => value + 1) }}
    transcriptLoading={transcriptAttempt > 0 && !turns && !transcriptError}
  />
}

export function XpRewardView({
  session, feedbackPath, practicePath, playXpReward, generating, sessionError, onRetrySession,
  feedbackError, onRetryFeedback,
}: {
  session?: RecapSession
  feedbackPath: string
  practicePath?: string
  playXpReward?: boolean
  generating?: boolean
  sessionError?: string
  onRetrySession?: () => void
  feedbackError?: string
  onRetryFeedback?: () => void
}) {
  const award = session?.xp_earned ?? 0
  const scoreBonus = session?.xp_score_bonus
  const total = session?.xp_total_after
  const nextPractice = practicePath ?? (session?.scenario_id ? `/scenarios/${session.scenario_id}/live` : undefined)

  return <div className={`${recapLayout} practice-xp-page max-w-[720px]`}>
    <header className={recapHeader}>
      {session?.status === 'completed' && <p className="text-sm font-semibold text-(--atlas-ink-soft)">Conversation complete</p>}
      <h1>{scenarioTitle(session?.scenario_title ?? 'Practice XP')}</h1>
    </header>
    {sessionError && <div className={recapState} role="alert">
      <p>{sessionError}</p>
      <Button onClick={onRetrySession}>Try again</Button>
    </div>}
    {generating ? <div className="grid min-h-[280px] place-content-center justify-items-center gap-3 text-center" role="status">
      <span className="size-8 rounded-full border-[3px] border-(--atlas-paper-edge) border-t-(--xp-highlight) motion-safe:animate-[spin_800ms_linear_infinite]" aria-hidden="true" />
      <p>Calculating your score…</p>
    </div> : <>
      {award > 0 && total != null && total >= award && !feedbackError && !sessionError
        ? <PracticeXpReward
          award={award}
          total={total}
          scoreBonus={scoreBonus}
          animate={Boolean(playXpReward)}
        />
        : award > 0 && <p className="practice-xp-gain">+{award} XP</p>}
      {session && award === 0 && <p>No XP earned for this session.</p>}
      {feedbackError && <p role="alert">{feedbackError}</p>}
      <nav className={recapActions} aria-label="After your session">
        {feedbackError && onRetryFeedback
          ? <Button size="lg" className="practice-xp-primary" onClick={onRetryFeedback}>Retry feedback</Button>
          : <Link to={feedbackPath} className={buttonVariants({ size: 'lg', className: 'practice-xp-primary' })}>
            View feedback
          </Link>}
        {nextPractice && <Link to={nextPractice} className={buttonVariants({ size: 'lg', variant: 'outline' })}>
          Practice again
        </Link>}
      </nav>
    </>}
  </div>
}

interface RecapViewProps {
  session?: RecapSession
  rewardPath?: string
  feedback?: SessionFeedback
  sessionError?: string
  feedbackError?: string
  generating?: boolean
  onRetrySession?: () => void
  onGenerate?: () => void
  turns?: Transcript['turns']
  transcriptError?: string
  transcriptLoading?: boolean
  onLoadTranscript?: () => void
}

function RecapView({
  session, rewardPath, feedback, sessionError, feedbackError, generating, onRetrySession, onGenerate,
  turns, transcriptError, transcriptLoading, onLoadTranscript,
}: RecapViewProps) {
  const transcriptRef = useRef<HTMLDetailsElement>(null)
  const [targetTurn, setTargetTurn] = useState<string>()
  const date = session?.started_at
  const award = session?.xp_earned ?? 0

  useEffect(() => {
    if (!targetTurn || !turns) return
    const frame = requestAnimationFrame(() => {
      const turn = document.getElementById('turn-' + targetTurn)
      turn?.scrollIntoView({ block: 'center', behavior: 'instant' })
      turn?.focus({ preventScroll: true })
      setTargetTurn(undefined)
    })
    return () => cancelAnimationFrame(frame)
  }, [targetTurn, turns])

  function openEvidence(turnId: string) {
    if (transcriptRef.current) transcriptRef.current.open = true
    setTargetTurn(turnId)
  }
  function evidence(turnId: string, label = 'View in transcript') {
    return <button type="button" className="recap-text-button mt-2.5 block text-left text-[.875rem]" onClick={() => openEvidence(turnId)}>{label}</button>
  }
  function note(title: string, item: CoachingItem, highlight = false) {
    return <section className={`${recapPanel} [&_p]:max-w-[65ch]`}>
      <h2>{title}</h2>
      <div className={noteComparison}>
        <Wording label="You Said" value={item.quote} tone="original" />
        {item.suggested_wording && <Wording label="Try Saying" value={item.suggested_wording} tone="practice" />}
        {!highlight && <Wording label="Feedback" value={item.explanation} tone="positive" />}
      </div>
      {highlight && <div className="mt-4 [&>span]:mb-2 [&>span]:block [&>span]:text-[1rem] [&>span]:font-semibold"><span>Why It Helps</span><p>{item.explanation}</p></div>}
      {evidence(item.turn_id)}
    </section>
  }
  return <div className={recapLayout}>
    <header className={recapHeader}>
      <Link to={session?.scenario_id ? `/scenarios/${session.scenario_id}` : '/dashboard'}>
        {session?.scenario_id ? 'Back to scenario' : 'Back to practice'}
      </Link>
      <h1>{scenarioTitle(session?.scenario_title ?? 'Your Session Review')}</h1>
      <div className="recap-meta flex flex-wrap gap-2 text-[.875rem]">
        {date && <time dateTime={date}>{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(date))}</time>}
        {feedback && <span>Scenario difficulty · {feedback.assessment_cefr_level}</span>}
        {award > 0 && rewardPath && <Link to={rewardPath} className="recap-text-button">+{award} XP</Link>}
      </div>
    </header>
    {sessionError && <div className={recapState} role="alert"><p>{sessionError}</p><Button onClick={onRetrySession}>Try again</Button></div>}
    {((!session && !sessionError) || generating) && <div className={`${recapState} grid min-h-[180px] place-content-center justify-items-center gap-3 text-center`} role="status">
      <span className="aspect-square w-8 rounded-full border-[3px] border-(--atlas-paper-edge) border-t-(--atlas-petrol) motion-safe:animate-[spin_800ms_linear_infinite]" aria-hidden="true" />
      <p>{generating ? 'Preparing your feedback…' : 'Loading your feedback…'}</p>
    </div>}
    {feedbackError && <div className={recapState} role="alert"><p>{feedbackError}</p><Button onClick={onGenerate}>Try again</Button></div>}
    {session && !feedback && !generating && !feedbackError && <div className={recapState}>
      <p>{session.status === 'abandoned' ? 'This session ended before the scenario was complete. Feedback is available after you complete a scenario.'
        : onGenerate ? 'This session has no saved feedback yet.'
        : session.status === 'active' ? 'End the session to get feedback.' : 'Feedback is unavailable for this session.'}</p>
      {onGenerate && <Button onClick={onGenerate}>Generate feedback</Button>}
    </div>}
    {feedback && <>
      <div className={`${recapPanel} grid grid-cols-[220px_minmax(0,1fr)] items-start gap-8 [@media(max-width:640px)]:grid-cols-1 [@media(max-width:640px)]:gap-5`}>
        <section className="py-6 text-center text-(--atlas-ink-soft) [@media(max-width:640px)]:p-5 [&>p:last-child]:mt-3 [&>p:last-child]:text-[.875rem]">
          <h2>Overall Score</h2>
          <div className="recap-score-ring relative mx-auto my-4 aspect-square w-[170px] max-w-full" style={{ '--score': feedback.overall_score ?? 0 } as CSSProperties}
            role="img" aria-label={feedback.overall_score === null ? 'Not scored. Insufficient evidence.' : `Overall score ${feedback.overall_score} out of 100`}>
            <svg viewBox="0 0 180 180" aria-hidden="true">
              <circle className="recap-ring-track" cx="90" cy="90" r="78" />
              {feedback.overall_score !== null && feedback.overall_score > 0 && <circle className="recap-ring-fill" cx="90" cy="90" r="78" pathLength="100" />}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-[.875rem]" aria-hidden="true">
              {feedback.overall_score === null ? <span>Not scored</span> : <>
                <strong className="text-[3rem] leading-[1.15] tabular-nums text-(--atlas-petrol)">{feedback.overall_score}</strong><span>out of 100</span>
              </>}
            </div>
          </div>
          {feedback.overall_score === null && <p>Not enough evidence for an overall score.</p>}
        </section>
        <section className="grid self-center" aria-label="Skill ratings">
          {Object.entries(dimensionLabels).map(([key, label]) => {
            const { rating } = feedback.dimensions[key as keyof typeof dimensionLabels]
            return <div className="grid grid-cols-[minmax(160px,1fr)_minmax(60px,180px)_90px] items-center gap-4 border-t border-(--atlas-paper-edge) py-4 text-[.95rem] first:border-t-0 [@media(max-width:640px)]:grid-cols-[minmax(0,1fr)_minmax(40px,80px)_75px] [@media(max-width:640px)]:gap-2" key={key}>
              <span>{label}</span>
              <span className="h-2 overflow-hidden rounded-sm bg-(--atlas-paper-edge)" aria-hidden="true">
                <span className="block h-full rounded-[inherit] bg-(--dash-orange-edge)" style={{ width: `${(rating ?? 0) * 25}%` }} />
              </span>
              <span className="text-right text-[.875rem] tabular-nums">{rating === null ? 'Not scored' : `${rating} / 4`}</span>
            </div>
          })}
        </section>
      </div>
      <ScoringRubric feedback={feedback} />
        <div className="grid gap-6">
          {feedback.strength && note('What Went Well', feedback.strength)}
          {feedback.next_step && note('Try Next Time', feedback.next_step, true)}
          {!feedback.strength && !feedback.next_step && <p>There is too little learner speech for specific coaching. Try a longer conversation next time.</p>}
        </div>

      {feedback.findings.length > 0 && <section className={recapPanel}>
        <h2>Language Suggestions</h2>
        {feedback.findings.map((finding, index) => <article className="border-t border-(--atlas-paper-edge) py-5 first-of-type:border-t-0 [&>h3]:mb-3" key={index}>
          <h3>{{ grammar: 'Grammar', natural_phrasing: 'Natural Phrasing', vocabulary: 'Vocabulary', situational_language: 'Situational Language' }[finding.category]}</h3>
          <div className={noteComparison}>
            <Wording label="You Said" value={finding.quote} tone="original" />
            <Wording label="Try Saying" value={finding.suggested_wording} tone="practice" />
          </div>
          <div className="mt-4 [&>span]:mb-2 [&>span]:block [&>span]:text-[1rem] [&>span]:font-semibold"><span>Why It Helps</span><p>{finding.explanation}</p></div>
          {evidence(finding.turn_id)}
        </article>)}
      </section>}
      {feedback.suggested_phrases.length > 0 && <section className={recapPanel}>
        <h2>Phrases to Try</h2>
        <div className="grid gap-6 [&>article+article]:border-t [&>article+article]:border-(--atlas-paper-edge) [&>article+article]:pt-6">{feedback.suggested_phrases.map((phrase, index) => <article key={index}>
          <div className={noteComparison}>
            <Wording label="Try Saying" value={phrase.spanish} tone="practice" />
            <Wording label="In Conversation" value={phrase.example} tone="original" />
          </div>
          <div className="mt-4 [&>span]:mb-2 [&>span]:block [&>span]:text-[1rem] [&>span]:font-semibold"><span>Meaning</span><p>{phrase.english}</p></div>
        </article>)}</div>
      </section>}
    </>}
    {session && <details className={`${recapPanel} recap-transcript`} ref={transcriptRef} onToggle={event => {
      if (event.currentTarget.open && !turns && !transcriptLoading && !transcriptError) onLoadTranscript?.()
    }}>
      <summary>Conversation Transcript {turns && <span>{turns.length} turns</span>}</summary>
      {transcriptLoading && <p role="status">Loading transcript…</p>}
      {transcriptError && <div role="alert"><p>{transcriptError}</p><Button onClick={onLoadTranscript}>Try again</Button></div>}
      {turns?.length === 0 && <p>No conversation was captured for this session.</p>}
      {turns?.map(turn => <article id={'turn-' + turn.id} key={turn.id} tabIndex={-1}>
        <h3>{turn.role === 'user' ? 'You' : session.partner_name ?? 'Conversation partner'}{turn.partial && ' (partial)'}</h3><p lang="es">{turn.content}</p>
      </article>)}
    </details>}
    <nav className={recapActions} aria-label="After your session">
      {session?.scenario_id && <Link className="dash-featured-action" to={`/scenarios/${session.scenario_id}/live`}>Practice again</Link>}
      <Link className={buttonVariants({ variant: 'outline', className: 'recap-secondary-action' })} to="/dashboard">Back to dashboard</Link>
    </nav>
  </div>
}

/** Render the production recap with local sample data and no provider requests. */
export function SessionRecapPreview() {
  const [state, setState] = useState('ready')
  const xpTotal = state === 'level-up' ? 100 : state === 'xp' ? 50 : undefined
  const transcript: Transcript = {
    partner_name: 'Waiter',
    xp_earned: xpTotal === undefined ? 0 : 45,
    xp_score_bonus: xpTotal === undefined ? null : 15,
    xp_total_after: xpTotal,
    status: 'completed', started_at: '2026-12-04T15:00:00Z', scenario_title: 'Order lunch at a café',
    turns: [
      { id: 'sample-1', role: 'assistant', content: '¡Buenos días! ¿Qué le apetece tomar?', partial: false },
      { id: 'sample-2', role: 'user', content: 'Yo quiero un café con leche, por favor.', partial: false },
      { id: 'sample-3', role: 'assistant', content: '¡Por supuesto! ¿Algo para comer?', partial: false },
      { id: 'sample-4', role: 'user', content: 'Un sándwich de pollo. ¿Lleva cebolla?', partial: false },
    ],
  }
  const rating = (value: number, reason: string) => ({ rating: state === 'insufficient' ? null : value, reason, evidence_turn_ids: ['sample-2'] })
  const feedback: SessionFeedback = {
    schema_version: '1.0', rubric_version: '1.1', session_id: 'preview',
    assessment_cefr_level: 'B1', generated_at: '2026-12-04T15:05:00Z',
    status: state === 'insufficient' ? 'insufficient_evidence' : 'ready',
    overall_score: state === 'insufficient' ? null : 89,
    dimensions: {
      staying_in_role: rating(4, 'You responded naturally as a customer throughout the exchange.'),
      clarity_and_interaction: rating(4, 'Your order was clear and your ingredient question fit the conversation.'),
      grammar: rating(3, 'Your sentence structure made your requests easy to understand.'),
      vocabulary_and_phrasing: rating(3, 'Your wording worked well. A shorter request can sound more natural.'),
      situational_language: rating(4, 'Your polite wording suited a friendly café exchange.'),
    },
    strength: { dimension: 'clarity_and_interaction', turn_id: 'sample-4', quote: '¿Lleva cebolla?', explanation: 'You asked a clear ingredient question, and the waiter could tell which dish you meant.' },
    next_step: { dimension: 'vocabulary_and_phrasing', turn_id: 'sample-2', quote: 'Yo quiero un café con leche, por favor.', suggested_wording: '¿Me pone un café con leche, por favor?', explanation: 'Try this common way of ordering in Spain. Your original request was understandable and polite.' },
    findings: [{ category: 'natural_phrasing', turn_id: 'sample-2', quote: 'Yo quiero un café con leche, por favor.', suggested_wording: 'Un café con leche, por favor.', explanation: 'You can leave out the opening words when placing a straightforward order.' }],
    suggested_phrases: [{ spanish: '¿Qué me recomienda?', english: 'What do you recommend?', example: '¿Qué me recomienda para comer?', source_turn_ids: ['sample-4'] }],
  }
  if (state === 'insufficient') {
    for (const dimension of Object.values(feedback.dimensions)) {
      dimension.reason = 'There is too little learner speech to assess this skill reliably.'
      dimension.evidence_turn_ids = []
    }
    feedback.strength = null
    feedback.next_step = null
    feedback.findings = []
    feedback.suggested_phrases = []
  }
  return <>
    <div className="mx-auto mb-6 flex max-w-[1000px] flex-wrap items-center gap-3">
      <label htmlFor="recap-preview-state">Preview state</label>
      <select className="rounded-lg border border-(--atlas-paper-edge) bg-(--atlas-paper-raised) p-2" id="recap-preview-state" value={state} onChange={event => setState(event.target.value)}>
        <option value="ready">Ready</option><option value="loading">Generating feedback</option>
        <option value="insufficient">Insufficient evidence</option><option value="error">Generation error</option>
        <option value="xp">XP earned</option><option value="level-up">Level up</option>
      </select>
    </div>
    {xpTotal !== undefined
      ? <XpRewardView key={xpTotal} session={transcript} feedbackPath="/sessions/preview" playXpReward />
      : <RecapView session={transcript} turns={transcript.turns} generating={state === 'loading'} feedback={state === 'loading' || state === 'error' ? undefined : feedback}
        feedbackError={state === 'error' ? 'Feedback could not be generated. Try again.' : ''} onGenerate={() => setState('ready')} />}
  </>
}
