import { supabase } from '@/lib/supabase'

export const CAFE_SCENARIO_ID = '4e29a1fd-b295-4a96-a742-7f871ba103f8'
export const CAFE_DURATION_SECONDS = 300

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
  const { data } = await supabase.auth.getSession()
  if (!data.session) throw new Error('Sign in again to continue.')
  const base = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '')
  const response = await fetch(`${base}/api/live-sessions${path}`, {
    signal: AbortSignal.timeout(12_000),
    ...options,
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
