import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Button, buttonVariants } from '@/components/ui/button'
import { CAFE_SCENARIO_ID, liveRequest } from '@/lib/liveSessions'
import { dimensionLabels, FeedbackRequestError, requestFeedback } from '@/lib/feedback'
import type { CoachingItem, SessionFeedback } from '@/lib/feedback'
import './SessionRecap.css'

interface Transcript {
  status: string
  turns: { id: string; role: 'user' | 'assistant'; content: string; partial: boolean }[]
}

function CoachingNote({ title, item }: { title: string; item: CoachingItem }) {
  return <section className="recap-section">
    <h2>{title}</h2>
    <blockquote lang="es">{item.quote}</blockquote>
    <p>{item.explanation}</p>
    {item.suggested_wording && <p><span>Try saying</span> <q lang="es">{item.suggested_wording}</q></p>}
    <a href={`#turn-${item.turn_id}`}>View in transcript</a>
  </section>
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

  return <div className="session-recap">
    <header>
      <h1>Your session review</h1>
      {transcript?.status === 'abandoned' && <p>The session ended early. Your feedback covers the conversation captured.</p>}
      {feedback && <p>Assessed at {feedback.assessment_cefr_level}</p>}
    </header>
    {sessionError && <div role="alert"><p>{sessionError}</p><Button onClick={() => setAttempt(value => value + 1)}>Try again</Button></div>}
    {!transcript && !sessionError && <p role="status">Loading your session…</p>}
    {transcript && !feedback && !feedbackError && <p role="status">Preparing your feedback…</p>}
    {feedbackError && <div role="alert"><p>{feedbackError}</p><Button onClick={() => setAttempt(value => value + 1)}>Try again</Button></div>}
    {feedback && <>
      <section className="recap-section">
        <h2>Overall score</h2>
        {feedback.overall_score === null
          ? <p>There isn’t enough evidence for an overall score. You can still review the supported feedback below.</p>
          : <p className="recap-score">{feedback.overall_score}<span> / 100</span></p>}
        <div className="recap-dimensions">
          {Object.entries(dimensionLabels).map(([key, label]) => {
            const dimension = feedback.dimensions[key as keyof typeof dimensionLabels]
            return <div key={key}>
              <h3>{label}<span>{dimension.rating === null ? 'Not enough evidence' : `${dimension.rating} / 4`}</span></h3>
              <p>{dimension.reason}</p>
              {dimension.evidence_turn_ids.length > 0 && <div className="recap-evidence">
                {dimension.evidence_turn_ids.map((id, index) => <a key={id} href={`#turn-${id}`}>Evidence {index + 1}</a>)}
              </div>}
            </div>
          })}
        </div>
      </section>
      {feedback.strength && <CoachingNote title="What went well" item={feedback.strength} />}
      {feedback.next_step && <CoachingNote title="Try next time" item={feedback.next_step} />}
      {feedback.findings.length > 0 && <section className="recap-section">
        <h2>Language suggestions</h2>
        {feedback.findings.map((finding, index) => <article key={index}>
          <h3>{{ grammar: 'Grammar', natural_phrasing: 'Natural phrasing', vocabulary: 'Vocabulary', situational_language: 'Situational language' }[finding.category]}</h3>
          <blockquote lang="es">{finding.quote}</blockquote>
          <p><span>Example</span> <q lang="es">{finding.suggested_wording}</q></p>
          <p>{finding.explanation}</p>
          <a href={`#turn-${finding.turn_id}`}>View in transcript</a>
        </article>)}
      </section>}
      {feedback.suggested_phrases.length > 0 && <section className="recap-section">
        <h2>Phrases to try</h2>
        {feedback.suggested_phrases.map((phrase, index) => <article key={index}>
          <h3 lang="es">{phrase.spanish}</h3><p>{phrase.english}</p>
          <p lang="es">{phrase.example}</p>
        </article>)}
      </section>}
    </>}
    {transcript && <section className="recap-section">
      <h2>Transcript</h2>
      {transcript.turns.length === 0 && <p>No conversation was captured for this session.</p>}
      {transcript.turns.map(turn => <article id={`turn-${turn.id}`} key={turn.id} tabIndex={-1}>
        <h3>{turn.role === 'user' ? 'You' : 'Waiter'}{turn.partial && ' (partial)'}</h3>
        <p lang="es">{turn.content}</p>
      </article>)}
    </section>}
    <nav className="recap-actions" aria-label="After your session">
      <Link className={buttonVariants()} to={`/scenarios/${CAFE_SCENARIO_ID}`}>Practice again</Link>
      <Link className={buttonVariants({ variant: 'outline' })} to="/dashboard">Back to dashboard</Link>
    </nav>
  </div>
}
