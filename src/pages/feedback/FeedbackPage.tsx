import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase, MOCK_MODE } from '@/lib/supabase'
import { MOCK_FEEDBACK } from '@/lib/mockData'
import { ButtonLink } from '@/components/ui/button-link'
import type { Feedback } from '@/types'

const STYLES = `
  @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700&display=swap');

  .fb-wrap {
    position: relative;
    overflow: hidden;
    padding: 8px 0 48px;
    font-family: 'DM Sans', sans-serif;
  }

  .fb-orb1 {
    position: absolute;
    width: 540px; height: 540px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(157,78,221,.12) 0%, rgba(90,24,154,.05) 50%, transparent 70%);
    top: -160px; right: -180px;
    pointer-events: none;
    animation: fbOrbPulse 6s ease-in-out infinite;
  }
  .fb-orb2 {
    position: absolute;
    width: 300px; height: 300px;
    border-radius: 50%;
    background: radial-gradient(circle, rgba(199,125,255,.09) 0%, transparent 70%);
    bottom: 60px; left: -80px;
    pointer-events: none;
    animation: fbOrbPulse 9s ease-in-out infinite reverse;
  }

  @keyframes fbOrbPulse {
    0%, 100% { opacity: 1; transform: scale(1); }
    50%       { opacity: .6; transform: scale(1.07); }
  }

  .fb-content {
    position: relative;
    z-index: 1;
    max-width: 640px;
    margin: 0 auto;
    display: flex;
    flex-direction: column;
    gap: 20px;
    animation: fbFadeUp .8s cubic-bezier(.16,1,.3,1) both;
  }

  @keyframes fbFadeUp {
    from { opacity: 0; transform: translateY(24px); }
    to   { opacity: 1; transform: translateY(0); }
  }

  /* Loading / empty states */
  .fb-state {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 12px;
    padding: 64px 24px;
    text-align: center;
  }
  .fb-state-title {
    font-size: 17px;
    font-weight: 700;
    color: #240046;
    margin: 0;
    letter-spacing: -.3px;
  }
  .fb-state-sub {
    font-size: 13.5px;
    color: rgba(58,15,100,.45);
    margin: 0;
  }
  .fb-spinner {
    width: 36px; height: 36px;
    border: 3px solid rgba(157,78,221,.18);
    border-top-color: #9d4edd;
    border-radius: 50%;
    animation: fbSpin .8s linear infinite;
  }
  @keyframes fbSpin {
    to { transform: rotate(360deg); }
  }

  /* Glass card base */
  .fb-card {
    background: rgba(255,255,255,0.72);
    backdrop-filter: blur(22px);
    -webkit-backdrop-filter: blur(22px);
    border: 1px solid rgba(123,44,191,.1);
    border-radius: 20px;
    box-shadow: 0 2px 24px rgba(90,24,154,.06);
    overflow: hidden;
  }
  .fb-card-header {
    padding: 20px 24px 16px;
    border-bottom: 1px solid rgba(123,44,191,.07);
  }
  .fb-card-title {
    font-size: 15px;
    font-weight: 700;
    color: #240046;
    letter-spacing: -.2px;
    margin: 0;
  }
  .fb-card-body {
    padding: 20px 24px;
  }

  /* XP award */
  .fb-xp-card {
    background: linear-gradient(135deg, rgba(90,24,154,.08) 0%, rgba(157,78,221,.06) 100%);
    border: 1px solid rgba(157,78,221,.18);
    border-radius: 20px;
    padding: 32px 24px;
    text-align: center;
    box-shadow: 0 2px 24px rgba(90,24,154,.07);
  }
  .fb-xp-num {
    font-size: 48px;
    font-weight: 700;
    letter-spacing: -2px;
    line-height: 1;
    background: linear-gradient(135deg, #5a189a 0%, #7b2cbf 45%, #9d4edd 100%);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
  .fb-xp-label {
    font-size: 13px;
    color: rgba(58,15,100,.45);
    margin-top: 6px;
    font-weight: 500;
  }

  /* Score bars */
  .fb-score-row {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .fb-score-item {}
  .fb-score-meta {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 8px;
  }
  .fb-score-label {
    font-size: 13px;
    font-weight: 600;
    color: #3c096c;
  }
  .fb-score-value {
    font-size: 13px;
    font-weight: 700;
    color: rgba(58,15,100,.55);
  }
  .fb-progress-track {
    height: 7px;
    background: rgba(157,78,221,.1);
    border-radius: 99px;
    overflow: hidden;
  }
  .fb-progress-fill {
    height: 100%;
    background: linear-gradient(90deg, #7b2cbf, #9d4edd);
    border-radius: 99px;
    transition: width .8s cubic-bezier(.16,1,.3,1);
  }

  /* Corrections */
  .fb-corrections {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .fb-correction-item {
    background: rgba(255,255,255,0.6);
    border: 1px solid rgba(123,44,191,.1);
    border-radius: 14px;
    padding: 14px 16px;
  }
  .fb-correction-badges {
    display: flex;
    align-items: center;
    gap: 8px;
    flex-wrap: wrap;
    margin-bottom: 6px;
  }
  .fb-badge-wrong {
    display: inline-block;
    padding: 3px 10px;
    border-radius: 99px;
    font-size: 12px;
    font-weight: 600;
    background: rgba(252,165,165,.28);
    color: #7f1d1d;
    border: 1px solid rgba(252,165,165,.5);
    font-family: 'DM Sans', sans-serif;
  }
  .fb-badge-right {
    display: inline-block;
    padding: 3px 10px;
    border-radius: 99px;
    font-size: 12px;
    font-weight: 600;
    background: rgba(134,239,172,.28);
    color: #14532d;
    border: 1px solid rgba(134,239,172,.5);
    font-family: 'DM Sans', sans-serif;
  }
  .fb-correction-arrow {
    font-size: 12px;
    color: rgba(58,15,100,.35);
  }
  .fb-correction-explanation {
    font-size: 12.5px;
    color: rgba(58,15,100,.5);
    margin: 0;
    line-height: 1.5;
  }

  /* Highlights */
  .fb-highlights {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .fb-highlight-item {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    font-size: 13.5px;
    color: #3c096c;
    line-height: 1.5;
  }
  .fb-highlight-check {
    font-size: 14px;
    color: #16a34a;
    flex-shrink: 0;
    margin-top: 1px;
  }

  /* Phrases */
  .fb-phrases {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .fb-phrase-item {
    background: rgba(123,44,191,.05);
    border: 1px solid rgba(123,44,191,.1);
    border-radius: 14px;
    padding: 14px 16px;
  }
  .fb-phrase-es {
    font-size: 14px;
    font-weight: 600;
    color: #240046;
    margin: 0 0 3px;
  }
  .fb-phrase-en {
    font-size: 12.5px;
    color: rgba(58,15,100,.5);
    margin: 0 0 4px;
  }
  .fb-phrase-example {
    font-size: 12px;
    color: rgba(58,15,100,.4);
    font-style: italic;
    margin: 0;
  }

  /* Back button */
  .fb-back-btn {
    display: block;
    width: 100%;
    padding: 13px 28px;
    background: linear-gradient(135deg, #7b2cbf, #9d4edd);
    color: #fff !important;
    border: none;
    border-radius: 50px;
    font-family: 'DM Sans', sans-serif;
    font-weight: 600;
    font-size: 15px;
    cursor: pointer;
    text-align: center;
    text-decoration: none;
    transition: transform .18s, box-shadow .18s;
    box-shadow: 0 4px 24px rgba(157,78,221,.32);
  }
  .fb-back-btn:hover {
    transform: translateY(-2px);
    box-shadow: 0 8px 36px rgba(157,78,221,.46);
  }
`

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
        <style>{STYLES}</style>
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
        <style>{STYLES}</style>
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
      <style>{STYLES}</style>
      <div className="fb-wrap">
        <div className="fb-orb1" />
        <div className="fb-orb2" />

        <div className="fb-content">
          {/* XP award */}
          <div className="fb-xp-card">
            <div className="fb-xp-num">+{feedback.xp_awarded} XP</div>
            <div className="fb-xp-label">Earned this session</div>
          </div>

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
