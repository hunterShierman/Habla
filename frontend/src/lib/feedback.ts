import { supabase } from '@/lib/supabase'
import { GUEST_MODE, guestFeedback, guestRecap } from '@/lib/guest'

export const dimensionLabels = {
  staying_in_role: 'Staying in Role',
  clarity_and_interaction: 'Clarity and Interaction',
  grammar: 'Grammar',
  vocabulary_and_phrasing: 'Vocabulary and Phrasing',
  situational_language: 'Situational Language',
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

export interface RecapSession {
  status: string
  started_at?: string
  scenario_id?: string | null
  partner_name?: string | null
  scenario_title?: string | null
  xp_earned?: number
  xp_total_after?: number | null
  xp_score_bonus?: number | null
}

interface SavedRecap extends RecapSession {
  xp_earned: number
  feedback: SessionFeedback | null
  can_generate_feedback: boolean
}

export async function requestRecap(sessionId: string, signal: AbortSignal): Promise<SavedRecap> {
  if (GUEST_MODE) return guestRecap(sessionId)
  return sessionRequest<SavedRecap>(sessionId, 'recap', 'GET', signal, 12_000)
}

export function requestFeedback(sessionId: string, signal: AbortSignal) {
  if (GUEST_MODE) return guestFeedback(sessionId)
  return sessionRequest<SessionFeedback>(sessionId, 'feedback', 'POST', signal, 90_000)
}

async function sessionRequest<T>(sessionId: string, endpoint: string, method: 'GET' | 'POST', signal: AbortSignal, timeout: number) {
  const { data } = await supabase.auth.getSession()
  if (!data.session) throw new Error('Sign in again to view feedback.')
  const base = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
  const response = await fetch(`${base}/api/sessions/${encodeURIComponent(sessionId)}/${endpoint}`, {
    method, signal: AbortSignal.any([signal, AbortSignal.timeout(timeout)]),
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
  return response.json() as Promise<T>
}
