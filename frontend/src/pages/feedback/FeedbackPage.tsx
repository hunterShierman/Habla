import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase, MOCK_MODE } from '@/lib/supabase'
import { MOCK_FEEDBACK } from '@/lib/mockData'
import { ButtonLink } from '@/components/ui/button-link'
import type { Feedback } from '@/types'
import './FeedbackPage.css'

const feedbackLayout = 'demo-feedback mx-auto grid max-w-[880px] gap-6'

/**
 * Loads feedback for the route's conversation and renders its scores and coaching notes.
 *
 * @remarks Accepts no props; reads the conversation ID from the route.
 * @returns A loading state, unavailable message, or feedback summary.
 */
export function FeedbackPage() {
  const { conversationId } = useParams<{ conversationId: string }>()
  const [feedback, setFeedback] = useState<Feedback | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!conversationId) return

    if (MOCK_MODE) {
      const t = setTimeout(() => {
        setFeedback(MOCK_FEEDBACK)
        setLoading(false)
      }, 1500)
      return () => clearTimeout(t)
    }

    const poll = setInterval(async () => {
      const { data } = await supabase
        .from('feedback')
        .select('*')
        .eq('conversation_id', conversationId)
        .single()
      if (data) {
        setFeedback(data as Feedback)
        setLoading(false)
        clearInterval(poll)
      }
    }, 2000)
    setTimeout(() => { clearInterval(poll); setLoading(false) }, 30000)
    return () => clearInterval(poll)
  }, [conversationId])

  if (loading || !feedback) {
    return (
      <div className={feedbackLayout}>
        <h1 className="dash-greeting">Session Feedback</h1>
        <div className="dash-panel grid justify-items-center gap-3 py-12 text-center" role="status">
          {loading ? (
            <>
              <span className="size-8 rounded-full border-[3px] border-(--dash-chip) border-t-(--dash-orange) motion-safe:animate-spin" aria-hidden="true" />
              <p>Analyzing your conversation…</p>
            </>
          ) : (
            <>
              <p>Feedback is unavailable for this session.</p>
              <ButtonLink to="/dashboard" variant="outline">Back to dashboard</ButtonLink>
            </>
          )}
        </div>
      </div>
    )
  }

  const scores = [
    { label: 'Grammar', value: feedback.grammar_score },
    { label: 'Fluency', value: feedback.fluency_score },
    { label: 'Vocabulary', value: feedback.vocabulary_score },
  ]

  return (
    <div className={feedbackLayout}>
      <h1 className="dash-greeting">Session Feedback</h1>

      <section className="dash-panel demo-feedback-panel" aria-labelledby="demo-feedback-scores">
        <h2 id="demo-feedback-scores" className="dash-section-heading">Session Scores</h2>
        <ul className="grid gap-4">
          {scores.map(score => (
            <li key={score.label}>
              <div className="mb-2 flex justify-between gap-3 text-sm font-semibold">
                <span>{score.label}</span>
                <span className="tabular-nums text-(--dash-muted)">{score.value} / 100</span>
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-(--dash-chip)" aria-hidden="true">
                <div className="h-full rounded-full bg-(--dash-orange)" style={{ width: `${score.value}%` }} />
              </div>
            </li>
          ))}
        </ul>
      </section>

      {feedback.corrections.length > 0 && (
        <section className="dash-panel demo-feedback-panel" aria-labelledby="demo-feedback-corrections">
          <h2 id="demo-feedback-corrections" className="dash-section-heading">Corrections</h2>
          <ul className="grid gap-3">
            {feedback.corrections.map((correction, index) => (
              <li key={index} className="demo-feedback-example">
                <div className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                  <span className="rounded-lg bg-[#fff0eb] px-3 py-1 text-[#8d2c1e]" lang="es">{correction.original}</span>
                  <span aria-hidden="true">→</span>
                  <span className="rounded-lg bg-[#e4f3ec] px-3 py-1 text-[#245745]" lang="es">{correction.corrected}</span>
                </div>
                <p className="mt-2 text-sm text-(--dash-muted)">{correction.explanation}</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      {feedback.highlights.length > 0 && (
        <section className="dash-panel demo-feedback-panel" aria-labelledby="demo-feedback-highlights">
          <h2 id="demo-feedback-highlights" className="dash-section-heading">What Went Well</h2>
          <ul className="grid list-disc gap-2 pl-5 text-sm marker:text-[#245745]">
            {feedback.highlights.map((highlight, index) => <li key={index}>{highlight}</li>)}
          </ul>
        </section>
      )}

      {feedback.phrases_to_learn.length > 0 && (
        <section className="dash-panel demo-feedback-panel" aria-labelledby="demo-feedback-phrases">
          <h2 id="demo-feedback-phrases" className="dash-section-heading">Phrases to Practice</h2>
          <ul className="grid gap-3">
            {feedback.phrases_to_learn.map((phrase, index) => (
              <li key={index} className="demo-feedback-example">
                <p className="font-semibold" lang="es">{phrase.spanish}</p>
                <p className="text-sm text-(--dash-muted)">{phrase.english}</p>
                <p className="mt-1 text-sm italic text-(--dash-muted)" lang="es">“{phrase.example}”</p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ButtonLink to="/dashboard" className="dash-featured-action h-auto min-h-11">Back to dashboard</ButtonLink>
    </div>
  )
}
