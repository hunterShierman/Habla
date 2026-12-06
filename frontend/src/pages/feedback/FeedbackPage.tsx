import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { supabase, MOCK_MODE } from '@/lib/supabase'
import { MOCK_FEEDBACK } from '@/lib/mockData'
import { ButtonLink } from '@/components/ui/button-link'
import type { Feedback } from '@/types'
import './FeedbackPage.css'

const feedbackCard = 'fb-card overflow-hidden rounded-[20px] border border-primary/10 bg-white/72 backdrop-blur-[22px]'
const feedbackHeader = 'border-b border-primary/7 px-6 pt-5 pb-4'
const feedbackTitle = 'text-[15px] font-bold tracking-[-.2px] text-(--atlas-ink-soft)'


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
        <div className="relative overflow-hidden pt-2 pb-12">
          <div className="fb-orb1" />
          <div className="fb-orb2" />
          <div className="fb-content relative z-1 mx-auto flex max-w-[640px] flex-col gap-5">
            <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
              <div className="size-9 rounded-full border-[3px] border-(--atlas-petrol-light)/18 border-t-(--atlas-petrol-light) motion-safe:animate-[spin_800ms_linear_infinite]" />
              <p className="text-[17px] font-bold tracking-[-.3px] text-(--atlas-ink-soft)">Analyzing your conversation…</p>
              <p className="text-[13.5px] text-[color-mix(in_srgb,var(--atlas-ink-soft)_45%,transparent)]">This takes about 10 seconds</p>
            </div>
          </div>
        </div>
      </>
    )
  }

  if (!feedback) {
    return (
      <>
        <div className="relative overflow-hidden pt-2 pb-12">
          <div className="fb-orb1" />
          <div className="fb-orb2" />
          <div className="fb-content relative z-1 mx-auto flex max-w-[640px] flex-col gap-5">
            <div className="flex flex-col items-center gap-3 px-6 py-16 text-center">
              <p className="text-[17px] font-bold tracking-[-.3px] text-(--atlas-ink-soft)">Feedback not available yet.</p>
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
      <div className="relative overflow-hidden pt-2 pb-12">
        <div className="fb-orb1" />
        <div className="fb-orb2" />

        <div className="fb-content relative z-1 mx-auto flex max-w-[640px] flex-col gap-5">
          {/* Scores */}
          <div className={feedbackCard}>
            <div className={feedbackHeader}>
              <h2 className={feedbackTitle}>Session scores</h2>
            </div>
            <div className="px-6 py-5">
              <div className="flex flex-col gap-4">
                {scores.map((score) => (
                  <div key={score.label}>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-[13px] font-semibold text-(--atlas-petrol-dark)">{score.label}</span>
                      <span className="text-[13px] font-bold text-[color-mix(in_srgb,var(--atlas-ink-soft)_55%,transparent)]">{score.value}/100</span>
                    </div>
                    <div className="h-[7px] overflow-hidden rounded-full bg-(--atlas-petrol-light)/10">
                      <div className="h-full rounded-full bg-linear-to-r from-(--atlas-petrol) to-(--atlas-petrol-light) motion-safe:transition-[width] motion-safe:duration-800 motion-safe:ease-[cubic-bezier(.16,1,.3,1)]" style={{ width: `${score.value}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Corrections */}
          {feedback.corrections.length > 0 && (
            <div className={feedbackCard}>
              <div className={feedbackHeader}>
                <h2 className={feedbackTitle}>Corrections</h2>
              </div>
              <div className="px-6 py-5">
                <div className="flex flex-col gap-3">
                  {feedback.corrections.map((c, i) => (
                    <div key={i} className="rounded-[14px] border border-primary/10 bg-white/60 px-4 py-3.5">
                      <div className="mb-1.5 flex flex-wrap items-center gap-2">
                        <span className="inline-block rounded-full border border-[#fca5a5]/50 bg-[#fca5a5]/28 px-2.5 py-[3px] text-[12px] font-semibold text-[#7f1d1d]">{c.original}</span>
                        <span className="text-[12px] text-[color-mix(in_srgb,var(--atlas-ink-soft)_35%,transparent)]">→</span>
                        <span className="inline-block rounded-full border border-[#86efac]/50 bg-[#86efac]/28 px-2.5 py-[3px] text-[12px] font-semibold text-[#14532d]">{c.corrected}</span>
                      </div>
                      <p className="text-[12.5px] leading-[1.5] text-[color-mix(in_srgb,var(--atlas-ink-soft)_50%,transparent)]">{c.explanation}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* What went well */}
          {feedback.highlights.length > 0 && (
            <div className={feedbackCard}>
              <div className={feedbackHeader}>
                <h2 className={feedbackTitle}>What went well</h2>
              </div>
              <div className="px-6 py-5">
                <div className="flex flex-col gap-2">
                  {feedback.highlights.map((h, i) => (
                    <div key={i} className="flex items-start gap-2.5 text-[13.5px] leading-[1.5] text-(--atlas-petrol-dark)">
                      <span className="mt-px shrink-0 text-[14px] text-[#16a34a]">✓</span>
                      {h}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Phrases to learn */}
          {feedback.phrases_to_learn.length > 0 && (
            <div className={feedbackCard}>
              <div className={feedbackHeader}>
                <h2 className={feedbackTitle}>Phrases to practice</h2>
              </div>
              <div className="px-6 py-5">
                <div className="flex flex-col gap-2.5">
                  {feedback.phrases_to_learn.map((p, i) => (
                    <div key={i} className="rounded-[14px] border border-primary/10 bg-primary/5 px-4 py-3.5">
                      <p className="mb-[3px] text-[14px] font-semibold text-(--atlas-ink-soft)">{p.spanish}</p>
                      <p className="mb-1 text-[12.5px] text-[color-mix(in_srgb,var(--atlas-ink-soft)_50%,transparent)]">{p.english}</p>
                      <p className="text-[12px] text-[color-mix(in_srgb,var(--atlas-ink-soft)_40%,transparent)] italic">"{p.example}"</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <ButtonLink to="/dashboard" className="fb-back-btn block h-auto w-full cursor-pointer rounded-full border-0 px-7 py-[13px] text-center text-[15px] font-semibold text-white no-underline">Back to dashboard</ButtonLink>
        </div>
      </div>
    </>
  )
}
