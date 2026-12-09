import type { SessionFeedback } from '@/lib/feedback'
import type { LiveScenario, LiveSession, LiveTurn } from '@/lib/liveSessions'
import type { Profile, Session } from '@/types'
import { useAuthStore } from '@/store/authStore'
import type { WeeklyPracticeSummary } from '@/lib/weeklyPractice'

export const GUEST_MODE = import.meta.env.VITE_HABLA_GUEST_MODE === 'true'
const storageKey = 'habla.guest'
const api = (import.meta.env.VITE_API_URL ?? '').replace(/\/$/, '') + '/api/guest'

interface GuestSession extends Session {
  scenario_title: string
  partner_name: string
  receipt: string
  turns: LiveTurn[]
  feedback: SessionFeedback | null
  xp_earned: number
  xp_total_after?: number
  xp_score_bonus?: number
  ready?: boolean
}

interface GuestState {
  profile?: Profile
  sessions: GuestSession[]
}

function read(): GuestState {
  const value = sessionStorage.getItem(storageKey)
  return value ? JSON.parse(value) as GuestState : { sessions: [] }
}

function write(state: GuestState) {
  sessionStorage.setItem(storageKey, JSON.stringify(state))
}

export function guestProfile(fallback: Profile) {
  const state = read()
  const interrupted = state.sessions.filter(session => !session.ended_at)
  if (interrupted.length) {
    const endedAt = new Date().toISOString()
    for (const session of interrupted) {
      session.status = 'abandoned'
      session.ended_at = endedAt
    }
    write(state)
  }
  return state.profile ?? fallback
}

export function saveGuestProfile(profile: Profile) {
  write({ ...read(), profile })
}

export function guestHistory() {
  return read().sessions
}

export function guestRemaining() {
  return Math.max(0, 2 - guestHistory().length)
}

function syncGuestXp(state: GuestState, session: GuestSession) {
  const { profile, setProfile } = useAuthStore.getState()
  if (!profile) return
  const total_xp = state.sessions.reduce((total, item) => total + (item.xp_earned ?? 0), 0)
  session.xp_total_after = total_xp
  state.profile = { ...profile, total_xp }
  setProfile(state.profile)
}

export function guestWeeklyPractice(goalMinutes: number): WeeklyPracticeSummary {
  const now = new Date()
  const dayMs = 86_400_000
  const toDay = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  const today = toDay(now)
  const monday = today - ((new Date(today).getUTCDay() + 6) % 7) * dayMs
  const dateText = (day: number) => new Date(day).toISOString().slice(0, 10)
  const totals = new Map<number, { scenario_count: number; practice_seconds: number }>()
  const streakDays = new Set<number>()
  for (const session of guestHistory()) {
    if (session.status !== 'completed' || !session.scenario_id || !session.ended_at) continue
    const day = toDay(new Date(session.ended_at))
    const total = totals.get(day) ?? { scenario_count: 0, practice_seconds: 0 }
    total.scenario_count++
    total.practice_seconds += session.duration_seconds ?? 0
    totals.set(day, total)
    if (session.xp_earned > 0) streakDays.add(day)
  }
  const week = (start: number) => Array.from({ length: 7 }, (_, offset) => {
    const day = start + offset * dayMs
    return { date: dateText(day), ...(totals.get(day) ?? { scenario_count: 0, practice_seconds: 0 }) }
  })
  const streak = (end: number) => {
    let count = 0
    while (streakDays.has(end - count * dayMs)) count++
    return count
  }
  const days = week(monday)
  return {
    today: dateText(today), time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    goal_seconds: goalMinutes * 60, days,
    this_week_seconds: days.reduce((total, day) => total + day.practice_seconds, 0),
    last_week_seconds: week(monday - 7 * dayMs).reduce((total, day) => total + day.practice_seconds, 0),
    current_streak: streak(streakDays.has(today) ? today : today - dayMs),
    best_streak: Math.max(0, ...Array.from(streakDays, streak)),
  }
}

async function guestFetch(path: string, options: RequestInit, timeout: number) {
  const deadline = AbortSignal.timeout(timeout)
  return fetch(api + path, {
    ...options,
    headers: { 'Content-Type': 'application/json' },
    signal: options.signal ? AbortSignal.any([options.signal, deadline]) : deadline,
  })
}

let scenarios: LiveScenario[] | undefined
let starting = false

export async function guestLiveRequest(path: string, options: RequestInit): Promise<unknown> {
  if (path === '/scenarios') {
    if (scenarios) return scenarios
    const response = await guestFetch(path, options, 12_000)
    if (!response.ok) throw new Error('Could not load the scenarios. Try again.')
    scenarios = await response.json() as LiveScenario[]
    return scenarios
  }
  if (path === '' && options.method === 'POST') {
    if (starting) throw new Error('A conversation is already starting.')
    if (!guestRemaining()) throw new Error('You’ve used both guest conversations.')
    const { scenario_id } = JSON.parse(String(options.body)) as { scenario_id: string }
    const scenario = scenarios?.find(item => item.id === scenario_id)
    if (!scenario) throw new Error('This scenario is unavailable.')
    starting = true
    try {
      const response = await guestFetch('/sessions', options, 12_000)
      const body = await response.json()
      if (!response.ok) throw new Error(typeof body.detail === 'string' ? body.detail : 'Could not start your conversation. Try again.')
      const session = body as LiveSession & { receipt: string }
      const state = read()
      state.sessions.unshift({
        id: session.id, user_id: 'guest', scenario_id, status: 'active',
        started_at: new Date().toISOString(), ended_at: null, duration_seconds: null,
        scenario_title: scenario.title, partner_name: scenario.partner_name,
        receipt: session.receipt, turns: [], feedback: null, xp_earned: 0,
      })
      write(state)
      return session
    } finally {
      starting = false
    }
  }

  const [, id, action] = path.split('/')
  const state = read()
  const session = state.sessions.find(item => item.id === id)
  if (!session) throw new Error('This conversation is unavailable in this tab.')
  if (action === 'ready') {
    if (session.ended_at) throw new Error('This conversation has ended.')
    session.ready = true
    write(state)
    return
  }
  if (action === 'turns') {
    const turn = JSON.parse(String(options.body)) as LiveTurn
    const index = session.turns.findIndex(item => item.id === turn.id)
    if (index < 0) session.turns.push(turn)
    else session.turns[index] = turn
    write(state)
    return
  }
  if (options.method === 'PATCH') {
    const { status, duration_seconds } = JSON.parse(String(options.body)) as Pick<Session, 'status' | 'duration_seconds'>
    if (!session.ended_at) {
      Object.assign(session, { status, duration_seconds, ended_at: new Date().toISOString() })
      if (status === 'completed' && session.ready && session.turns.filter(turn => turn.role === 'user' && !turn.partial && turn.content.trim()).length >= 2) {
        session.xp_earned = 30
        session.xp_score_bonus = 0
        syncGuestXp(state, session)
      }
      write(state)
    }
    return
  }
  return { ...session, turns: [...session.turns].sort((a, b) => a.sequence - b.sequence) }
}

export function guestRecap(sessionId: string) {
  const session = guestHistory().find(item => item.id === sessionId)
  if (!session) throw new Error('This conversation is unavailable in this tab.')
  return {
    status: session.status, started_at: session.started_at, scenario_id: session.scenario_id,
    scenario_title: session.scenario_title, partner_name: session.partner_name,
    feedback: session.feedback, can_generate_feedback: session.status === 'completed',
    xp_earned: session.xp_earned, xp_total_after: session.xp_total_after, xp_score_bonus: session.xp_score_bonus,
  }
}

const pendingFeedback = new Map<string, Promise<SessionFeedback>>()

export async function guestFeedback(sessionId: string) {
  const session = guestHistory().find(item => item.id === sessionId)
  if (!session || session.status !== 'completed') throw new Error('Complete the conversation to get feedback.')
  if (session.feedback) return session.feedback
  const pending = pendingFeedback.get(sessionId)
  if (pending) return pending

  const request = (async () => {
    const turns = session.turns.filter(turn => !turn.partial)
    const response = await guestFetch('/sessions/' + sessionId + '/feedback', {
      method: 'POST', body: JSON.stringify({ receipt: session.receipt, turns }),
    }, 90_000)
    const body = await response.json()
    if (!response.ok) throw new Error(typeof body.detail === 'string' ? body.detail : 'Could not load feedback. Try again.')
    const result = body as SessionFeedback
    const state = read()
    const current = state.sessions.find(item => item.id === sessionId)
    if (current) {
      current.feedback = result
      if (current.xp_earned === 30) {
        const score = result.overall_score ?? 0
        const bonus = score >= 90 ? 20 : score >= 80 ? 15 : score >= 70 ? 10 : score >= 50 ? 5 : 0
        current.xp_score_bonus = bonus
        current.xp_earned += bonus
        syncGuestXp(state, current)
      }
      write(state)
    }
    return result
  })()
  pendingFeedback.set(sessionId, request)
  try {
    return await request
  } finally {
    pendingFeedback.delete(sessionId)
  }
}
