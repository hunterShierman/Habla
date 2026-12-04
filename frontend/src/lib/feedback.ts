import { supabase } from '@/lib/supabase'

export const dimensionLabels = {
  staying_in_role: 'Staying in role',
  clarity_and_interaction: 'Clarity and interaction',
  grammar: 'Grammar',
  vocabulary_and_phrasing: 'Vocabulary and phrasing',
  situational_language: 'Situational language',
} as const

type Dimension = keyof typeof dimensionLabels
export interface CoachingItem {
  dimension: Dimension
  turn_id: string
  quote: string
  explanation: string
  suggested_wording?: string
}

export interface SessionFeedback {
  schema_version: '1.0'
  rubric_version: '1.1'
  session_id: string
  assessment_cefr_level: string
  generated_at: string
  status: 'ready' | 'insufficient_evidence'
  overall_score: number | null
  dimensions: Record<Dimension, { rating: number | null; reason: string; evidence_turn_ids: string[] }>
  strength: CoachingItem | null
  next_step: CoachingItem | null
  findings: {
    category: 'grammar' | 'natural_phrasing' | 'vocabulary' | 'situational_language'
    turn_id: string
    quote: string
    suggested_wording: string
    explanation: string
  }[]
  suggested_phrases: { spanish: string; english: string; example: string; source_turn_ids: string[] }[]
}

export class FeedbackRequestError extends Error {
  status: number
  retryAfter: number

  constructor(message: string, status: number, retryAfter: number) {
    super(message)
    this.status = status
    this.retryAfter = retryAfter
  }
}

export async function requestFeedback(sessionId: string, method: 'GET' | 'POST', signal: AbortSignal) {
  const { data } = await supabase.auth.getSession()
  if (!data.session) throw new Error('Sign in again to view feedback.')
  const base = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
  const response = await fetch(`${base}/api/sessions/${encodeURIComponent(sessionId)}/feedback`, {
    method, signal: AbortSignal.any([signal, AbortSignal.timeout(90_000)]),
    headers: { Authorization: `Bearer ${data.session.access_token}` },
  })
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    const retry = Number(response.headers.get('Retry-After'))
    throw new FeedbackRequestError(
      typeof body?.detail === 'string' ? body.detail : 'Could not load feedback. Try again.',
      response.status, Number.isFinite(retry) && retry > 0 ? Math.min(retry, 30) : 3,
    )
  }
  return response.json() as Promise<SessionFeedback>
}
