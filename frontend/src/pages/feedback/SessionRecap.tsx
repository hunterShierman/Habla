import { useEffect, useRef, useState } from 'react'
import type { CSSProperties } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button, buttonVariants } from '@/components/ui/button'
import { CAFE_SCENARIO_ID, liveRequest } from '@/lib/liveSessions'
import { dimensionLabels, FeedbackRequestError, requestFeedback } from '@/lib/feedback'
import type { CoachingItem, SessionFeedback } from '@/lib/feedback'
import './SessionRecap.css'
import { ScoringRubric } from './ScoringRubric'

interface Transcript {
  status: string
  started_at?: string
  scenario_title?: string | null
  turns: { id: string; role: 'user' | 'assistant'; content: string; partial: boolean }[]
}

export function SessionRecap() {
  const { sessionId } = useParams()
  const [transcript, setTranscript] = useState<Transcript>()
  const [feedback, setFeedback] = useState<SessionFeedback>()
  const [sessionError, setSessionError] = useState('')
  const [feedbackError, setFeedbackError] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    let poll: ReturnType<typeof setTimeout> | undefined
    const started = Date.now()
    setTranscript(undefined)
    setFeedback(undefined)
    setSessionError('')
    setFeedbackError('')
    if (!sessionId) return () => controller.abort()

    async function loadFeedback() {
      try {
        let result: SessionFeedback
        try {
          result = await requestFeedback(sessionId!, 'GET', controller.signal)
        } catch (error) {
          if (!(error instanceof FeedbackRequestError) || error.status !== 404) throw error
          result = await requestFeedback(sessionId!, 'POST', controller.signal)
        }
        if (!controller.signal.aborted) setFeedback(result)
      } catch (error) {
        if (controller.signal.aborted) return
        if (error instanceof FeedbackRequestError && error.status === 409 && Date.now() - started < 120_000) {
          poll = setTimeout(() => void loadFeedback(), error.retryAfter * 1000)
          return
        }
        setFeedbackError(error instanceof Error ? error.message : 'Could not load feedback. Try again.')
      }
    }

    liveRequest<Transcript>(`/${sessionId}`, { signal: controller.signal })
      .then(result => {
        if (controller.signal.aborted) return
        setTranscript(result)
        if (result.status === 'active') {
          setFeedbackError('End this session to get feedback.')
          return
        }
        void loadFeedback()
      })
      .catch(() => {
        if (!controller.signal.aborted) setSessionError('Could not load this session. Try again.')
      })
    return () => { controller.abort(); clearTimeout(poll) }
  }, [sessionId, attempt])

  return <RecapView transcript={transcript} feedback={feedback} sessionError={sessionError}
    feedbackError={feedbackError} onRetry={() => setAttempt(value => value + 1)} />
}

interface RecapViewProps {
  transcript?: Transcript
  feedback?: SessionFeedback
  sessionError?: string
  feedbackError?: string
  onRetry: () => void
}

function RecapView({ transcript, feedback, sessionError, feedbackError, onRetry }: RecapViewProps) {
  const transcriptRef = useRef<HTMLDetailsElement>(null)
  const date = transcript?.started_at
  function openEvidence(turnId: string) {
    if (transcriptRef.current) transcriptRef.current.open = true
    requestAnimationFrame(() => {
      const turn = document.getElementById(`turn-${turnId}`)
      turn?.scrollIntoView({ block: 'center', behavior: 'instant' })
      turn?.focus({ preventScroll: true })
    })
  }
  function evidence(turnId: string, label = 'View in transcript') {
    return <button type="button" className="recap-text-button" onClick={() => openEvidence(turnId)}>{label}</button>
  }
  function note(title: string, item: CoachingItem, highlight = false) {
    return <section className={`recap-note${highlight ? ' recap-note-next' : ''}`}>
      <h2>{title}</h2>
      <p>{item.explanation}</p>
      <div className="recap-wording"><span>You Said</span><p lang="es">{item.quote}</p></div>
      {item.suggested_wording && <div className="recap-wording recap-wording-example"><span>Try Saying</span><p lang="es">{item.suggested_wording}</p></div>}
      {evidence(item.turn_id)}
    </section>
  }
  return <div className="session-recap">
    <header className="recap-header">
      <Link to={`/scenarios/${CAFE_SCENARIO_ID}`}>Back to scenario</Link>
      <h1>{transcript?.scenario_title ?? 'Your Session Review'}</h1>
      <div className="recap-meta">
        {date && <time dateTime={date}>{new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(date))}</time>}
        {feedback && <span>Assessed at {feedback.assessment_cefr_level}</span>}
      </div>
      {transcript?.status === 'abandoned' && <p>The session ended early. Your feedback covers the conversation captured.</p>}
    </header>
    {sessionError && <div className="recap-state" role="alert"><p>{sessionError}</p><Button onClick={onRetry}>Try again</Button></div>}
    {!transcript && !sessionError && <p className="recap-state" role="status">Loading your session…</p>}
    {transcript && !feedback && !feedbackError && <p className="recap-state" role="status">Preparing your feedback… You can review your transcript below.</p>}
    {feedbackError && <div className="recap-state" role="alert"><p>{feedbackError}</p><Button onClick={onRetry}>Try again</Button></div>}
    {feedback && <>
      <div className="recap-overview">
        <section className="recap-score-summary">
          <h2>Overall Score</h2>
          <div className="recap-score-ring" style={{ '--score': feedback.overall_score ?? 0 } as CSSProperties}
            role="img" aria-label={feedback.overall_score === null ? 'Not scored. Insufficient evidence.' : `Overall score ${feedback.overall_score} out of 100`}>
            <svg viewBox="0 0 180 180" aria-hidden="true">
              <circle className="recap-ring-track" cx="90" cy="90" r="78" />
              {feedback.overall_score !== null && feedback.overall_score > 0 && <circle className="recap-ring-fill" cx="90" cy="90" r="78" pathLength="100" />}
            </svg>
            <div className="recap-ring-label" aria-hidden="true">
              {feedback.overall_score === null ? <span>Not scored</span> : <>
                <strong>{feedback.overall_score}</strong><span>out of 100</span>
              </>}
            </div>
          </div>
          {feedback.overall_score === null && <p>Not enough evidence for an overall score.</p>}
        </section>
        <section className="recap-skill-summary" aria-label="Skill ratings">
          {Object.entries(dimensionLabels).map(([key, label]) => {
            const { rating } = feedback.dimensions[key as keyof typeof dimensionLabels]
            return <div className="recap-skill-row" key={key}>
              <span>{label}</span>
              <span className="recap-summary-bar" aria-hidden="true">
                <span style={{ width: `${(rating ?? 0) * 25}%` }} />
              </span>
              <span>{rating === null ? 'Not scored' : `${rating} / 4`}</span>
            </div>
          })}
        </section>
      </div>
      <ScoringRubric feedback={feedback} />
        <div className="recap-takeaways">
          {feedback.strength && note('What Went Well', feedback.strength)}
          {feedback.next_step && note('Try Next Time', feedback.next_step, true)}
          {!feedback.strength && !feedback.next_step && <p>There is too little learner speech for specific coaching. Try a longer conversation next time.</p>}
        </div>

      <section className="recap-section recap-skills">
        <h2>Your Skills</h2>
        <p className="recap-section-intro">Open a rating to see the explanation and evidence.</p>
        <div className="recap-dimensions">
          {Object.entries(dimensionLabels).map(([key, label]) => {
            const dimension = feedback.dimensions[key as keyof typeof dimensionLabels]
            return <details key={key}>
              <summary><span>{label}</span><span className="recap-rating">
                <span className="recap-scale" aria-hidden="true">{[1, 2, 3, 4].map(step => <i key={step} className={dimension.rating !== null && step <= dimension.rating ? 'filled' : ''} />)}</span>
                <span>{dimension.rating === null ? 'Not enough evidence' : `${dimension.rating} / 4`}</span>
              </span></summary>
              <div className="recap-rating-detail"><p>{dimension.reason}</p>
                {dimension.evidence_turn_ids.map(id => <div className="recap-evidence" key={id}>
                  <blockquote lang="es">{transcript?.turns.find(turn => turn.id === id)?.content}</blockquote>
                  {evidence(id)}
                </div>)}
              </div>
            </details>
          })}
        </div>
      </section>
      {feedback.findings.length > 0 && <section className="recap-section">
        <h2>Language Suggestions</h2>
        {feedback.findings.map((finding, index) => <article className="recap-suggestion" key={index}>
          <h3>{{ grammar: 'Grammar', natural_phrasing: 'Natural Phrasing', vocabulary: 'Vocabulary', situational_language: 'Situational Language' }[finding.category]}</h3>
          <div className="recap-comparison">
            <div className="recap-wording"><span>You Said</span><p lang="es">{finding.quote}</p></div>
            <div className="recap-wording recap-wording-example"><span>Try Saying</span><p lang="es">{finding.suggested_wording}</p></div>
          </div>
          <p>{finding.explanation}</p>{evidence(finding.turn_id)}
        </article>)}
      </section>}
      {feedback.suggested_phrases.length > 0 && <section className="recap-section">
        <h2>Phrases to Try</h2>
        <div className="recap-phrases">{feedback.suggested_phrases.map((phrase, index) => <article key={index}>
          <h3 lang="es">{phrase.spanish}</h3><p>{phrase.english}</p>
          <div className="recap-wording"><span>In Conversation</span><p lang="es">{phrase.example}</p></div>
        </article>)}</div>
      </section>}
    </>}
    {transcript && <details className="recap-section recap-transcript" ref={transcriptRef}>
      <summary>Conversation Transcript <span>{transcript.turns.length} turns</span></summary>
      {transcript.turns.length === 0 && <p>No conversation was captured for this session.</p>}
      {transcript.turns.map(turn => <article id={`turn-${turn.id}`} key={turn.id} tabIndex={-1}>
        <h3>{turn.role === 'user' ? 'You' : 'Waiter'}{turn.partial && ' (partial)'}</h3><p lang="es">{turn.content}</p>
      </article>)}
    </details>}
    <nav className="recap-actions" aria-label="After your session">
      <Link className={buttonVariants()} to={`/scenarios/${CAFE_SCENARIO_ID}/live`}>Practice again</Link>
      <Link className={buttonVariants({ variant: 'outline' })} to="/dashboard">Back to dashboard</Link>
    </nav>
  </div>
}

/** Render the production recap with local sample data and no provider requests. */
export function SessionRecapPreview() {
  const [state, setState] = useState('ready')
  const transcript: Transcript = {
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
    <div className="recap-preview-controls">
      <label htmlFor="recap-preview-state">Preview state</label>
      <select id="recap-preview-state" value={state} onChange={event => setState(event.target.value)}>
        <option value="ready">Ready</option><option value="loading">Generating feedback</option>
        <option value="insufficient">Insufficient evidence</option><option value="error">Generation error</option>
      </select>
    </div>
    <RecapView transcript={transcript} feedback={state === 'loading' || state === 'error' ? undefined : feedback}
      feedbackError={state === 'error' ? 'Feedback could not be generated. Try again.' : ''} onRetry={() => setState('ready')} />
  </>
}
