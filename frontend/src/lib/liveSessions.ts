import { supabase } from '@/lib/supabase'
import { GUEST_MODE, guestLiveRequest } from '@/lib/guest'

export interface LiveScenario {
  id: string
  title: string
  description: string
  introduction: string
  role_description: string
  city: string
  cefr_level: string
  duration_seconds: number
  estimated_minutes: string
  featured: boolean
  background: string
  card_image: string
  category: string
  partner_name: string
}

export function scenarioAsset(path: string) {
  return import.meta.env.BASE_URL + path.split('/').map(encodeURIComponent).join('/')
}

export function listLiveScenarios(signal: AbortSignal) {
  return liveRequest<LiveScenario[]>('/scenarios', { signal })
}

export interface LiveTurn {
  id: string
  sequence: number
  role: 'user' | 'assistant'
  content: string
  partial: boolean
}

export interface LiveSession {
  id: string
  token: string
  model: string
  duration_seconds: number
}

export async function liveRequest<T = void>(
  path = '',
  options: RequestInit = {},
): Promise<T> {
  if (GUEST_MODE) return await guestLiveRequest(path, options) as T
  const { data } = await supabase.auth.getSession()
  if (!data.session) throw new Error('Sign in again to continue.')
  const base = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
  const timeout = AbortSignal.timeout(12_000)
  const response = await fetch(`${base}/api/live-sessions${path}`, {
    ...options,
    signal: options.signal ? AbortSignal.any([options.signal, timeout]) : timeout,
    headers: {
      Authorization: `Bearer ${data.session.access_token}`,
      'Content-Type': 'application/json',
    },
  })
  if (!response.ok) {
    const body = await response.json().catch(() => null)
    throw new Error(typeof body?.detail === 'string' ? body.detail : 'Could not reach Habla. Try again.')
  }
  return response.status === 204 ? undefined as T : response.json()
}
