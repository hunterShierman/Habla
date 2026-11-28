import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase, MOCK_MODE } from '@/lib/supabase'
import { MOCK_FEEDBACK } from '@/lib/mockData'
import { ButtonLink } from '@/components/ui/button-link'
import type { Feedback } from '@/types'
import './FeedbackPage.css'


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

  if (loading) {
    return (
      <>
        <div className="fb-wrap">
          <div className="fb-orb1" />
          <div className="fb-orb2" />
          <div className="fb-content">
            <div className="fb-state">
              <div className="fb-spinner" />
              <p className="fb-state-title">Analyzing your conversation…</p>
              <p className="fb-state-sub">This takes about 10 seconds</p>
            </div>
          </div>
        </div>
      </>
    )
  }

  if (!feedback) {
    return (
      <>
        <div className="fb-wrap">
          <div className="fb-orb1" />
          <div className="fb-orb2" />
          <div className="fb-content">
            <div className="fb-state">
              <p className="fb-state-title">Feedback not available yet.</p>
              <ButtonLink to="/dashboard" variant="outline">Back to dashboard</ButtonLink>
            </div>
          </div>
        </div>
      </>
    )
  }

  const scores = [
    { label: 'Grammar', value: feedback.grammar_score },
    { label: 'Fluency', value: feedback.fluency_score },
    { label: 'Vocabulary', value: feedback.vocabulary_score },
  ]

  return (
    <>
      <div className="fb-wrap">
        <div className="fb-orb1" />
        <div className="fb-orb2" />

        <div className="fb-content">
          {/* Scores */}
          <div className="fb-card">
            <div className="fb-card-header">
              <h2 className="fb-card-title">Session scores</h2>
            </div>
            <div className="fb-card-body">
              <div className="fb-score-row">
                {scores.map((score) => (
                  <div key={score.label} className="fb-score-item">
                    <div className="fb-score-meta">
                      <span className="fb-score-label">{score.label}</span>
                      <span className="fb-score-value">{score.value}/100</span>
                    </div>
                    <div className="fb-progress-track">
                      <div className="fb-progress-fill" style={{ width: `${score.value}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Corrections */}
          {feedback.corrections.length > 0 && (
            <div className="fb-card">
              <div className="fb-card-header">
                <h2 className="fb-card-title">Corrections</h2>
              </div>
              <div className="fb-card-body">
                <div className="fb-corrections">
                  {feedback.corrections.map((c, i) => (
                    <div key={i} className="fb-correction-item">
                      <div className="fb-correction-badges">
                        <span className="fb-badge-wrong">{c.original}</span>
                        <span className="fb-correction-arrow">→</span>
                        <span className="fb-badge-right">{c.corrected}</span>
                      </div>
                      <p className="fb-correction-explanation">{c.explanation}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* What went well */}
          {feedback.highlights.length > 0 && (
            <div className="fb-card">
              <div className="fb-card-header">
                <h2 className="fb-card-title">What went well</h2>
              </div>
              <div className="fb-card-body">
                <div className="fb-highlights">
                  {feedback.highlights.map((h, i) => (
                    <div key={i} className="fb-highlight-item">
                      <span className="fb-highlight-check">✓</span>
                      {h}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Phrases to learn */}
          {feedback.phrases_to_learn.length > 0 && (
            <div className="fb-card">
              <div className="fb-card-header">
                <h2 className="fb-card-title">Phrases to practice</h2>
              </div>
              <div className="fb-card-body">
                <div className="fb-phrases">
                  {feedback.phrases_to_learn.map((p, i) => (
                    <div key={i} className="fb-phrase-item">
                      <p className="fb-phrase-es">{p.spanish}</p>
                      <p className="fb-phrase-en">{p.english}</p>
                      <p className="fb-phrase-example">"{p.example}"</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <ButtonLink to="/dashboard" className="fb-back-btn">Back to dashboard</ButtonLink>
        </div>
      </div>
    </>
  )
}
