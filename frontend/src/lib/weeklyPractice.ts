import { supabase } from '@/lib/supabase'

export interface WeeklyPracticeSummary {
  today: string
  time_zone: string
  goal_seconds: number
  days: { date: string; scenario_count: number; practice_seconds: number }[]
  this_week_seconds: number
  last_week_seconds: number
  current_streak: number
  best_streak: number
}

export async function requestWeeklyPractice(needsTimeZone: boolean, signal: AbortSignal): Promise<WeeklyPracticeSummary> {
  const { data } = await supabase.auth.getSession()
  if (!data.session) throw new Error('Sign in again to view your practice.')

  const url = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '') + '/api/practice'
  const headers = { Authorization: `Bearer ${data.session.access_token}` }
  if (needsTimeZone) {
    const { timeZone } = Intl.DateTimeFormat().resolvedOptions()
    const response = await fetch(url + '/time-zone', {
      method: 'PATCH',
      headers: { ...headers, 'Content-Type': 'application/json' },
      body: JSON.stringify({ time_zone: timeZone || 'UTC' }),
      signal: AbortSignal.any([signal, AbortSignal.timeout(12_000)]),
    })
    if (!response.ok) throw new Error('Could not set your practice time zone.')
  }

  const response = await fetch(url + '/weekly', {
    headers,
    signal: AbortSignal.any([signal, AbortSignal.timeout(12_000)]),
  })
  if (!response.ok) throw new Error('Could not load your weekly practice.')
  return response.json()
}
